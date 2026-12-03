import { APIOperations, ResourceType, CommerceAPIOperations, BuilderRequest } from '@builder.io/plugin-tools';
import pkg from '../package.json';
import { CommerceLayerResourceType, buildProxyUrl } from './service';

// Saved bindings point at Builder's plugin proxy, which adds the credential on the server.
const buildCommerceLayerUrl = ({
  resource,
  resourceId,
  query,
  limit,
}: {
  resource: CommerceLayerResourceType;
  resourceId?: string;
  query?: string;
  limit?: number;
}): BuilderRequest => ({
  '@type': '@builder.io/core:Request',
  request: {
    url: resourceId
      ? buildProxyUrl({ resource, id: resourceId })
      : buildProxyUrl({ resource, query, limit: limit || 25 }),
    method: 'GET',
  },
  options: {
    resource,
    resourceId,
    pluginId: pkg.name,
  },
});

const RESOURCE_TYPES: {
  name: string;
  id: CommerceLayerResourceType;
  description: string;
}[] = [
  {
    name: 'Product',
    id: 'product',
    description: 'All of your Commerce Layer products (SKUs).',
  },
  {
    name: 'Bundle',
    id: 'bundle',
    description: 'All of your Commerce Layer bundles.',
  },
];

interface DataPluginConfig extends APIOperations {
  name: string;
  icon: string;
}

export const getDataConfig = (service: CommerceAPIOperations): DataPluginConfig => {
  return {
    name: 'CommerceLayer',
    icon: 'https://cdn.builder.io/api/v1/image/assets%2FYJIGb4i01jvw0SRdL5Bt%2F9893958430eb4c59af7ab616ba868941',
    getResourceTypes: async () =>
      RESOURCE_TYPES.map(
        (model): ResourceType => ({
          ...model,
          inputs: () => [
            {
              friendlyName: 'Limit',
              name: 'limit',
              type: 'number',
              defaultValue: 25,
              max: 100,
              min: 1,
            },
            { 
              friendlyName: 'Search', 
              name: 'query', 
              type: 'string',
              helperText: model.id === 'product' 
                ? 'Search by product name or SKU code'
                : 'Search by bundle name or code'
            },
          ],
          toUrl: ({ entry, query, limit }) =>
            buildCommerceLayerUrl({
              query,
              limit,
              resource: model.id,
              resourceId: entry,
            }) as any,
          canPickEntries: true,
        })
      ),
    getEntriesByResourceType: async (resourceTypeId, options = {}) => {
      const entry = options.resourceEntryId;

      if (entry) {
        const entryObj = await service[resourceTypeId].findById(entry);
        return [
          {
            id: String(entryObj.id),
            name: entryObj.title,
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
