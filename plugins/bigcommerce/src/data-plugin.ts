import { APIOperations, ResourceType } from '@builder.io/data-plugin-tools';
import { CommerceAPIOperations } from '@builder.io/commerce-plugin-tools';
type BigCommerceResourceType = 'product' | 'category';

type ProxyRequest = (resource: BigCommerceResourceType, params: Record<string, string>) => string;

const RESOURCE_TYPES: {
  name: string;
  id: BigCommerceResourceType;
  description: string;
}[] = [
  {
    name: 'Product',
    id: 'product',
    description: 'All of your BigCommerce products.',
  },
  {
    name: 'Category',
    id: 'category',
    description: 'All of your BigCommerce categories.',
  },
];

interface DataPluginConfig extends APIOperations {
  name: string;
  icon: string;
}

export const getDataConfig = (
  service: CommerceAPIOperations,
  proxyRequest: ProxyRequest
): DataPluginConfig => {
  return {
    name: 'BigCommerce',
    icon: 'https://iili.io/JnTyc4s.png', //bigcommerce logo png, should be replaced with a png hosted by builder
    getResourceTypes: async () =>
      RESOURCE_TYPES.map(
        (model): ResourceType => ({
          ...model,
          inputs: () => [
            {
              friendlyName: 'limit',
              name: 'limit',
              type: 'number',
              defaultValue: 10,
              max: 250, // Reflecting BigCommerce's API limit
              min: 1,
            },
            {
              friendlyName: 'Search',
              name: 'query',
              type: 'string',
            },
          ],

          toUrl: ({ entry, query, limit }) =>
            proxyRequest(model.id, {
              ...(entry && { id: String(entry) }),
              ...(query && { query: String(query) }),
              ...(limit && model.id !== 'category' && { limit: String(limit) }),
            }),
          canPickEntries: true,
        })
      ),
    getEntriesByResourceType: async (resourceTypeId, options = {}) => {
      // Fetch entries from BigCommerce using the provided service
      const entry = options.resourceEntryId;
      if (entry) {
        const entryObj = await service[resourceTypeId].findById(entry);

        return [
          {
            id: String(entryObj.id),
            name: entryObj.name || entryObj.title,
          },
        ];
      }

      const response = await service[resourceTypeId].search(options.searchText || '');
      return response.map(result => ({
        id: String(result.id),
        name: result.title,
      }));
    },
  };
};

const transformResource = function (resource: any) {};

function filterOutUndefinedProperties(obj) {
  const filteredEntries = Object.entries(obj).filter(([key, value]) => value !== undefined);
  return Object.fromEntries(filteredEntries);
}
