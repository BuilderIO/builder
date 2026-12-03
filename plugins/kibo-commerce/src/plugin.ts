import { registerCommercePlugin } from '@builder.io/commerce-plugin-tools';
import appState from '@builder.io/app-context';
import pkg from '../package.json';
import { KiboClient } from '../utils/kibo-client';

registerCommercePlugin(
  {
    id: pkg.name,
    name: 'KiboCommerce',
    settings: [
      {
        name: 'apiHost',
        type: 'string',
        required: true,
      },
      {
        name: 'authHost',
        type: 'string',
        required: true,
      },
      {
        name: 'sharedSecret',
        type: 'password',
        required: true,
      },
      {
        name: 'clientId',
        type: 'string',
        required: true,
      },
    ],
    ctaText: `Connect your KiboCommerce store`,
  },
  () => {
    const kiboClient = new KiboClient({
      lookupUrl: `${appState.config.apiRoot()}/api/v1/plugin-proxy?pluginId=${encodeURIComponent(
        pkg.name
      )}&apiKey=${appState.user.apiKey}`,
      getAuthHeaders: () => appState.user.authHeaders,
      onError: () =>
        appState.snackBar.show(`Error loading from KiboCommerce, check console for details`, 15000),
    });
    const PAGE_SIZE = 16;

    const transformProduct = (resource: any) => ({
      ...resource,
      id: resource?.productCode,
      title: resource?.content?.productName,
      handle: resource?.productCode,
      image: {
        src: resource?.content?.productImages[0]?.imageUrl,
      },
    });

    const transformCategory = (resource: any) => ({
      ...resource,
      id: resource?.categoryCode,
      title: resource?.content?.name,
      handle: resource?.content?.slug,
      image: {
        src: resource?.content?.categoryImages[0]?.imageUrl,
      },
    });

    const service = {
      product: {
        async findById(productCode: string) {
          const products = await kiboClient.getItemsByProductCode([productCode]);
          return transformProduct(products[0]);
        },
        async search(searchTerm: string) {
          const searchOptions = {
            query: searchTerm ? `${searchTerm}` : '',
            startIndex: 0,
            pageSize: PAGE_SIZE,
          };
          const products = await kiboClient.performProductSearch(searchOptions);
          return products.items?.map(transformProduct);
        },
        getRequestObject(productCode: string) {
          return productCode;
        },
      },
      category: {
        async findById(categoryCode: string) {
          const categories = await kiboClient.getItemsByCategoryCode([categoryCode]);
          return transformCategory(categories[0]);
        },
        async search(searchTerm: string) {
          const searchOptions = {
            filter: searchTerm
              ? `content.name cont ${searchTerm} or categoryCode eq ${searchTerm}`
              : '',
          };

          const categories = await kiboClient.performCategorySearch(searchOptions);
          return categories.items?.map(transformCategory);
        },
        async findByHandle(handle: string) {
          const searchOptions = {
            filter: `content.slug eq ${handle}`,
          };
          const categories = await kiboClient.performCategorySearch(searchOptions);
          const category = categories?.items?.[0];
          return category && transformCategory(category);
        },

        getRequestObject(categoryCode: string) {
          return categoryCode;
        },
      },
    };

    return service;
  }
);
