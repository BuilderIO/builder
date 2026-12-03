import { registerCommercePlugin, BuilderRequest, CommerceAPIOperations } from '@builder.io/plugin-tools'
import appState from '@builder.io/app-context'
import pkg from '../package.json'
import { getResource, searchResources, getResourceByHandle, transformResource, buildProxyUrl, CommerceLayerResourceType } from './service'
import { getDataConfig } from './data-plugin'

registerCommercePlugin(
{
  name: 'CommerceLayer',
  id: pkg.name,
  settings: [
    {
      name: 'clientId',
      type: 'string',
      required: true,
      helperText: 'Your Commerce Layer application Client ID'
    },
    {
      name: 'clientSecret',
      type: 'password',
      required: false,
      helperText: 'Your Commerce Layer Client Secret (required for integration tokens to access all markets)'
    },
    {
      name: 'scope',
      type: 'string',
      required: true,
      helperText: 'Commerce Layer scope (e.g., "market:all" for integrations, "market:id:YOUR_MARKET_ID" for sales channels)'
    }
  ],
  ctaText: 'Connect your Commerce Layer store',
},
  async (): Promise<CommerceAPIOperations> => {
    const withErrorSnackBar = async <T>(run: () => Promise<T>): Promise<T> => {
      try {
        return await run()
      } catch (error) {
        console.error(error)
        appState.snackBar.show(`Error connecting to Commerce Layer, check console for details`, 15000)
        throw error
      }
    }

    const createResourceService = (type: CommerceLayerResourceType) => ({
      findById: (id: string) =>
        withErrorSnackBar(async () => transformResource(await getResource(type, id), type)),
      findByHandle: (handle: string) =>
        withErrorSnackBar(async () => transformResource(await getResourceByHandle(type, handle), type)),
      search: (search: string) =>
        withErrorSnackBar(async () =>
          (await searchResources(type, search)).map(res => transformResource(res, type))
        ),
      getRequestObject(id: string, resource?: any): BuilderRequest {
        return {
          '@type': '@builder.io/core:Request',
          request: {
            url: buildProxyUrl({ resource: type, id }),
            method: 'GET'
          },
          options: {
            [type]: id,
            resourceType: type,
            resourceId: id,
            ...(resource?.handle && { code: resource.handle }),
            pluginId: pkg.name
          }
        }
      }
    })

    const service = {
      product: createResourceService('product'),
      bundle: createResourceService('bundle')
    }

    // Register the data plugin for "Connect Data" functionality
    appState.registerDataPlugin(getDataConfig(service as any))

    return service
  }
)
