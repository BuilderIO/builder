import { registerCommercePlugin } from '@builder.io/commerce-plugin-tools';
import pkg from '../package.json';
import appState from '@builder.io/app-context';
import { getDataConfig } from './data-plugin';

registerCommercePlugin(
  {
    name: 'BigCommerce',
    id: pkg.name,
    settings: [
      {
        name: 'storeHash',
        type: 'string',
        required: true,
      },
      {
        name: 'accessToken',
        type: 'password',
        required: true,
      },
    ],
    ctaText: `Connect your BigCommerce store`,
  },
  settings => {
    const basicCache = new Map();

    // The access token stays on the server: every read goes through the public plugin proxy,
    // which adds it and uses the saved store hash.
    const proxyUrl = `${appState.config.apiRoot()}/api/v1/plugin-proxy?pluginId=${encodeURIComponent(
      pkg.name
    )}&apiKey=${appState.user.apiKey}`;
    const proxyRequest = (resource: 'product' | 'category', params: Record<string, string>) =>
      `${proxyUrl}&resource=${resource}&${new URLSearchParams(params).toString()}`;
    const readJson = async (res: Response) => {
      const data = await res.json();
      if (!res.ok) {
        appState.snackBar.show(`Error loading from BigCommerce, check console for details`, 15000);
        throw new Error(data?.message || `BigCommerce request failed (${res.status})`);
      }
      return data;
    };

    const transformResource = (resource: any) => ({
      ...resource,
      id: resource.id,
      title: resource.name,
      handle: resource.customUrl?.url,
      image: {
        src: resource.primary_image?.url_thumbnail || resource.image_url,
      },
    });

    const service = {
      product: {
        async findById(id: string) {
          const key = `${id}productById`;
          // https://api.bigcommerce.com/stores/${storeHash}/v3/catalog/products/${product_id}
          const product =
            basicCache.get(key) ||
            (await fetch(proxyRequest('product', { id }))
              .then(readJson)
              .then(res => res.data)
              .then(transformResource));
          basicCache.set(key, product);
          return product;
        },

        async search(search: string) {
          const response: any = await fetch(
            proxyRequest('product', { limit: '100', ...(search && { query: search }) })
          ).then(readJson);
          return response.data.map(transformResource);
        },

        getRequestObject(id: string) {
          return {
            '@type': '@builder.io/core:Request',
            request: {
              url: proxyRequest('product', { id }),
              method: 'GET',
            },
            options: {
              product: id,
            },
          };
        },
      },
      category: {
        async findById(id: string) {
          const key = `${id}categoryById`;
          const category =
            basicCache.get(key) ||
            (await fetch(proxyRequest('category', { id }))
              .then(readJson)
              .then(res => res.data)
              .then(transformResource));
          basicCache.set(key, category);
          return category;
        },

        async search(search: string) {
          const response: any = await fetch(
            proxyRequest('category', { limit: '100', ...(search && { query: search }) })
          ).then(readJson);
          return response.data.map(transformResource);
        },

        getRequestObject(id: string) {
          return {
            '@type': '@builder.io/core:Request',
            request: {
              url: proxyRequest('category', { id }),
              method: 'GET',
            },
            options: {
              category: id,
            },
          };
        },
      },
    };
    appState.registerDataPlugin(getDataConfig(service, proxyRequest));

    return service;
  }
);
