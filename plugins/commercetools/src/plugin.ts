import { registerCommercePlugin, BuilderRequest, CommerceAPIOperations } from '@builder.io/plugin-tools';
import { Resource } from '@builder.io/plugin-tools/dist/types/interfaces/resource';
import pkg from '../package.json';
import { createRequestBuilder } from '@commercetools/api-request-builder';
import appState from '@builder.io/app-context';

registerCommercePlugin(
  {
    name: 'Commercetools',
    id: pkg.name,
    settings: [
      {
        name: 'projectKey',
        type: 'string',
        required: true,
      },
      {
        name: 'clientId',
        type: 'string',
        required: true,
      },
      {
        name: 'secret',
        type: 'password',
        required: true,
      },
      {
        name: 'scopes',
        type: 'string',
      },
      {
        name: 'apiUrl',
        type: 'string',
        required: true,
      },
      {
        name: 'authUrl',
        type: 'string',
        required: true,
      },
      {
        name: 'locale',
        type: 'string',
      },
    ],
    ctaText: `Connect your Commercetools API`,
  },
  async (settings: any): Promise<CommerceAPIOperations> => {
    const projectKey = settings.get('projectKey');
    const apiUrl = new URL(settings.get('apiUrl')).origin;
    const locale = settings.get('locale') || 'en-US';
    // The client secret stays on the server: by-id reads go through the public plugin proxy and
    // handle and search lookups through its authenticated POST route.
    const proxyUrl = `${appState.config.apiRoot()}/api/v1/plugin-proxy?pluginId=${encodeURIComponent(
      pkg.name
    )}&apiKey=${appState.user.apiKey}`;
    const readJson = async (res: Response) => {
      const data = await res.json();
      if (!res.ok) {
        appState.snackBar.show(
          `Error loading from Commercetools, check console for details`,
          15000
        );
        throw new Error(data?.message || `Commercetools request failed (${res.status})`);
      }
      return data;
    };
    const getById = (path: string) =>
      fetch(
        `${proxyUrl}&request=${encodeURIComponent(
          JSON.stringify({ url: `${apiUrl}${path}`, method: 'GET' })
        )}`
      ).then(readJson);
    const lookup = (resource: 'products' | 'categories', where?: string) =>
      fetch(proxyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...appState.user.authHeaders },
        body: JSON.stringify({ resource, where }),
      }).then(readJson);

    const transform = (resource: any) => ({
      ...resource,
      title:
        typeof resource.name === 'string'
          ? resource.name
          : resource.name?.[locale] || resource.masterData?.current.name[locale],
      handle:
        typeof resource.slug === 'string'
          ? resource.slug
          : resource.slug?.[locale] || resource.masterData?.current.slug[locale],
    });

    const service = {
      product: {
        async findById(id: string): Promise<Resource> {
          const requestBuilder = createRequestBuilder({ projectKey });
          const product = await getById(requestBuilder.products.byId(id).build());
          return transform(product);
        },

        async findByHandle(handle: string): Promise<Resource> {
          const product = await lookup(
            'products',
            `masterData(current(slug(${locale}="${handle}")))`
          ).then(res => res.results[0]);
          return product && transform(product);
        },
        async search(search: string): Promise<Resource[]> {
          const where = search
            ? `masterData(current(slug(${locale}="${search}") or name(${locale}="${search}")))`
            : undefined;
          const results = await lookup('products', where).then(res =>
            res.results.map((product: any) => transform(product))
          );
          return results;
        },
        getRequestObject(id: string): BuilderRequest {
          const requestBuilder = createRequestBuilder({ projectKey });
          return {
            '@type': '@builder.io/core:Request' as const,
            request: {
              url: `${appState.config.apiRoot()}/api/v1/plugin-proxy?pluginId=${pkg.name}&apiKey=${appState.user.apiKey}&request=${encodeURIComponent(JSON.stringify({
                url: `${apiUrl}${requestBuilder.products.byId(id).build()}`,
                method: 'GET',
              }))}`,
              method: 'GET',
            },
            options: {
              product: id,
              pluginId: pkg.name,
            },
          };
        },
      },
      category: {
        async findById(id: string): Promise<Resource> {
          const requestBuilder = createRequestBuilder({ projectKey });
          const category = await getById(requestBuilder.categories.byId(id).build());
          return transform(category);
        },

        async findByHandle(handle: string): Promise<Resource> {
          const category = await lookup('categories', `slug(${locale}="${handle}")`).then(
            res => res.results[0]
          );
          return category && transform(category);
        },
        async search(search: string): Promise<Resource[]> {
          const where = search
            ? `slug(${locale}="${search}") or name(${locale}="${search}")`
            : undefined;
          const results = await lookup('categories', where).then(res =>
            res.results.map((category: any) => transform(category))
          );
          return results;
        },
        getRequestObject(id: string): BuilderRequest {
          const requestBuilder = createRequestBuilder({ projectKey });
          return {
            '@type': '@builder.io/core:Request' as const,
            request: {
              url: `${appState.config.apiRoot()}/api/v1/plugin-proxy?pluginId=${pkg.name}&apiKey=${appState.user.apiKey}&request=${encodeURIComponent(JSON.stringify({
                url: `${apiUrl}${requestBuilder.categories.byId(id).build()}`,
                method: 'GET',
              }))}`,
              method: 'GET',
            },
            options: {
              category: id,
              pluginId: pkg.name,
            },
          };
        },
      },
    };
    return service;
  }
);
