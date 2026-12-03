import { CommerceAPIOperations, registerCommercePlugin } from '@builder.io/commerce-plugin-tools';
import pkg from '../package.json';
import appState from '@builder.io/app-context';

registerCommercePlugin(
  {
    name: 'VirtoCommerce',
    id: pkg.name,
    settings: [
      {
        name: 'virtoCommerceUrl',
        type: 'string',
        required: true,
      },
      {
        name: 'storeId',
        type: 'string',
        required: true,
      },
      {
        name: 'login',
        type: 'string',
        required: false,
      },
      {
        name: 'password',
        type: 'password',
        required: false,
      },
      {
        name: 'locale',
        type: 'string',
        required: false,
      },
    ],
    ctaText: `Connect your Virto Commerce Store`,
  },
  settings => {
    const basicCache = new Map();

    const locale = settings.get('locale');

    // The login, password and token stay on the server: by-id reads go through the public plugin
    // proxy and searches through its authenticated POST route. The server runs the GraphQL call.
    const proxyUrl = `${appState.config.apiRoot()}/api/v1/plugin-proxy?pluginId=${encodeURIComponent(
      pkg.name
    )}&apiKey=${appState.user.apiKey}`;
    const byIdUrl = (resource: 'product' | 'category', id: string) =>
      `${proxyUrl}&resource=${resource}&id=${encodeURIComponent(id)}`;
    const readJson = async (res: Response) => {
      const data = await res.json();
      if (!res.ok) {
        appState.snackBar.show(`Error loading from Virto Commerce, check console for details`, 15000);
        throw new Error(data?.message || `Virto Commerce request failed (${res.status})`);
      }
      return data;
    };
    const getById = (resource: 'product' | 'category', id: string) =>
      fetch(byIdUrl(resource, id)).then(readJson);
    const search = (resource: 'product' | 'category', term: string) =>
      fetch(proxyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...appState.user.authHeaders },
        body: JSON.stringify({ resource, search: term }),
      }).then(readJson);

    const transformResource = (resource: any) => ({
      ...resource,
      id: resource.id,
      title: resource.name,
      handle: resource.customUrl?.url,
      image: {
        src: resource.imgSrc,
      },
    });

    const service: CommerceAPIOperations = {
      product: {
        async findById(id: string) {
          const key = `${id}productById`;
          const product: any =
            basicCache.get(key) || (await getById('product', id).then(x => transformResource(x.data.product)));
          basicCache.set(key, product);
          return product;
        },

        async search(term: string) {
          const response: any = await search('product', term).then(x => x.data.products.items);
          return response.map(transformResource);
        },

        // https://github.com/BuilderIO/builder/blob/master/plugins/shopify/src/interfaces/builder-request.ts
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
      category: {
        async findById(id: string) {
          const key = `${id}categoryById`;
          const category =
            basicCache.get(key) ||
            (await getById('category', id)
              .then(x => x.data.category)
              .then(transformResource));
          basicCache.set(key, category);
          return category;
        },

        async search(term: string) {
          const response: any = await search('category', term).then(x => x.data.categories.items);
          return response.map(transformResource);
        },

        getRequestObject(id: string) {
          return {
            '@type': '@builder.io/core:Request',
            request: {
              url: byIdUrl('category', id),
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
