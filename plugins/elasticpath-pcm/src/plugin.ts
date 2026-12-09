import { registerCommercePlugin } from '@builder.io/commerce-plugin-tools';
import appState from '@builder.io/app-context';
import pkg from '../package.json';

registerCommercePlugin(
  {
    name: 'ElasticpathPCM',
    id: pkg.name,
    settings: [
      {
        name: 'clientId',
        type: 'string',
        required: true,
        helperText: 'Get your Client ID from Elasticpath Commerce Manager',
      },
      {
        name: 'clientSecret',
        type: 'password',
        required: true,
        helperText: 'Get your Client Secret from Elasticpath Commerce Manager',
      },
      {
        name: 'apiUrl',
        type: 'string',
        required: true,
        helperText: 'API url to be used, https://api.moltin.com is default',
      },
    ],
    ctaText: `Connect your Elasticpath PCM store`,
  },
  async settings => {
    // The client secret and token stay on the server: by-id reads go through the public plugin
    // proxy and handle and search lookups through its authenticated POST route.
    const proxyUrl = `${appState.config.apiRoot()}/api/v1/plugin-proxy?pluginId=${encodeURIComponent(
      pkg.name
    )}&apiKey=${appState.user.apiKey}`;
    const byIdUrl = (resource: 'product' | 'heirarchy', id: string) =>
      `${proxyUrl}&resource=${resource}&id=${encodeURIComponent(id)}`;
    const readJson = async (res: Response) => {
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        appState.snackBar.show(`Error loading from Elasticpath, check console for details`, 15000);
        throw new Error(data?.message || `Elasticpath request failed (${res.status})`);
      }
      return data;
    };
    const getById = (resource: 'product' | 'heirarchy', id: string) =>
      fetch(byIdUrl(resource, id)).then(readJson);
    const lookup = (
      resource: 'product' | 'heirarchy',
      query: { handle: string } | { search?: string }
    ) =>
      fetch(proxyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...appState.user.authHeaders },
        body: JSON.stringify({ resource, ...query }),
      }).then(readJson);

    const transformPCMProduct = (resource: any) => {
      return {
        id: resource.id,
        title: resource.attributes.name,
        handle: resource.attributes.slug,
        ...(resource.attributes?.extensions?.['products(extension)'] && {
          image: {
            src: resource.attributes.extensions['products(extension)'].image_1,
          },
        }),
      };
    };

    return {
      heirarchy: {
        async findById(id: string) {
          const heirarchy = await getById('heirarchy', id);
          return transformPCMProduct(heirarchy.data);
        },
        async findByHandle(handle: string) {
          const response = await lookup('heirarchy', { handle });
          return response.data[0] && transformPCMProduct(response.data[0]);
        },
        async search(search: string) {
          const response = await lookup('heirarchy', { search: search || undefined });
          return response.data.map(transformPCMProduct);
        },

        getRequestObject(id: string) {
          return {
            '@type': '@builder.io/core:Request',
            request: {
              url: byIdUrl('heirarchy', id),
              method: 'GET',
            },
            options: {
              heirarchy: id,
              pluginId: pkg.name,
            },
          };
        },
      },
      product: {
        async findById(id: string) {
          const product = await getById('product', id);
          return transformPCMProduct(product.data);
        },
        async findByHandle(handle: string) {
          const response = await lookup('product', { handle });
          return response.data[0] && transformPCMProduct(response.data[0]);
        },
        async search(search: string) {
          const response = await lookup('product', { search: search || undefined });
          return response.data.map(transformPCMProduct);
        },

        getRequestObject(id: string) {
          return {
            '@type': '@builder.io/core:Request',
            request: {
              url: byIdUrl('product', id),
              method: 'GET',
            },
            options: {
              product: id,
              pluginId: pkg.name,
            },
          };
        },
      },
    };
  }
);
