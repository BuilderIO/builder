import { registerCommercePlugin } from '@builder.io/commerce-plugin-tools';
import { Resource } from '@builder.io/commerce-plugin-tools/dist/types/interfaces/resource';
import pkg from '../package.json';
import appState from '@builder.io/app-context';

registerCommercePlugin(
  {
    name: 'Vtex',
    id: pkg.name,
    settings: [
      {
        name: 'accountName',
        type: 'string',
        helperText: `Get your accountname from your account details in Vtex admin dasbhoard, on (/admin/license-manager/#/account-details) `,
        required: true,
      },
      {
        name: 'secretKey',
        friendlyName: 'Application Secret',
        helperText: `Get your application secret from "{{account name}}.myvtex.com/admin/mykeys" and copy the application secret, or generate a new one if you don't have keys configured `,
        type: 'password',
        required: true,
      },
      {
        name: 'accessKey',
        friendlyName: 'Application Key',
        helperText: `Get your application key from "{{account name}}.myvtex.com/admin/mykeys" and copy the application key, or generate a new one if you don't have keys configured `,
        type: 'string',
        required: true,
      },
    ],
    ctaText: `Connect your Vtex store`,
  },
  settings => {
    const basicCache = new Map();

    // The application key and secret stay on the server: by-id reads go through the public
    // plugin proxy and handle and search lookups through its authenticated POST route.
    const proxyUrl = `${appState.config.apiRoot()}/api/v1/plugin-proxy?pluginId=${encodeURIComponent(
      pkg.name
    )}&apiKey=${appState.user.apiKey}`;
    const byIdUrl = (resource: 'product' | 'category', id: string) =>
      `${proxyUrl}&resource=${resource}&id=${encodeURIComponent(id)}`;

    const readJson = async (res: Response) => {
      if (!res.ok) {
        const errorData = await res.json().catch(() => null);
        appState.snackBar.show(`Error loading from Vtex, check console for details`, 15000);
        throw new Error(errorData?.message || `Vtex request failed (${res.status})`);
      }
      return res.json();
    };
    const getById = (resource: 'product' | 'category', id: string) =>
      fetch(byIdUrl(resource, id)).then(readJson);
    const lookup = (
      resource: 'product' | 'category',
      query: { handle: string } | { search: string }
    ) =>
      fetch(proxyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...appState.user.authHeaders },
        body: JSON.stringify({ resource, ...query }),
      }).then(readJson);

    const transformProduct = (product: any) => ({
      ...product,
      id: product.Id || product.id || product.productId || product.items?.[0]?.productId,
      title: product.name || product.Name || product.productName,
      handle:
        product.linkText || product.items?.[0]?.linkText || product.href?.split('/').reverse()[1],
      ...(product.images && {
        image: {
          src: product.images[0]?.imageUrl,
        },
      }),
      ...(product.thumbUrl && {
        image: {
          src: product.thumbUrl,
        },
      }),
    });

    const service = {
      product: {
        async findById(id: string) {
          const key = `${id}productById`;
          // https://{accountName}.{environment}.com.br/api/catalog/pvt/product/productId
          const product =
            basicCache.get(key) ||
            (await getById('product', id).then(transformProduct));
          basicCache.set(key, product);
          return product;
        },

        async findByHandle(handle: string) {
          const response = await lookup('product', { handle });
          const product = response.map(transformProduct)[0];
          return product;
        },
        async search(search: string) {
          if (!search) return [];
          const response: any = await lookup('product', { search });
          return response.itemsReturned.map(transformProduct) as Resource[];
        },

        getRequestObject(id: string) {
          return {
            '@type': '@builder.io/core:Request' as const,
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
          // https://{accountName}.{environment}.com.br/api/catalog/pvt/category/categoryId
          const category =
            basicCache.get(key) ||
            (await getById('category', id).then(transformProduct));
          basicCache.set(key, category);
          return category;
        },

        async findByHandle(handle: string) {
          const response = await lookup('category', { handle });
          const category = response.map(transformProduct)[0];
          return category;
        },
        async search(search: string) {
          if (!search) return [];
          const response: any = await lookup('category', { search });

          // TODO: figure out how to search without this hack
          const categories = await Promise.all(
            response.itemsReturned.map(async (item: any) => {
              const product = await service.product.findById(item.items[0].productId);
              return await service.category.findById(product.CategoryId);
            })
          );

          return categories as Resource[];
        },

        getRequestObject(id: string) {
          return {
            '@type': '@builder.io/core:Request' as const,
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
