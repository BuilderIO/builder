import appState from '@builder.io/app-context'
import pkg from '../package.json'

type CommerceLayerResource = {
  id: string
  type: string
  attributes: {
    code: string
    name: string
    description: string
    image_url: string
    price?: number
  }
}

export type CommerceLayerResourceType = 'product' | 'bundle'

export type ProxyParams = {
  resource: CommerceLayerResourceType
  id?: string
  code?: string
  query?: string
  limit?: number
}

/**
 * Builder's plugin proxy fetches the Commerce Layer token on the server, so neither the client
 * secret nor a bearer token reaches the browser or gets saved into content.
 */
export const buildProxyUrl = (params: ProxyParams): string => {
  const search = new URLSearchParams({ apiKey: appState.user.apiKey, pluginId: pkg.name })
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      search.set(key, String(value))
    }
  })
  return `${appState.config.apiRoot()}/api/v1/plugin-proxy?${search}`
}

const read = async (params: ProxyParams): Promise<any> => {
  const response = await fetch(buildProxyUrl(params))
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(data?.message || `Commerce Layer request failed (${response.status})`)
  }
  return data
}

export const getResource = async (type: CommerceLayerResourceType, id: string): Promise<CommerceLayerResource> => {
  const data = await read({ resource: type, id })
  return data.data
}

export const searchResources = async (type: CommerceLayerResourceType, search: string): Promise<CommerceLayerResource[]> => {
  const data = await read({ resource: type, query: search, limit: 25 })
  return data.data || []
}

export const getResourceByHandle = async (type: CommerceLayerResourceType, handle: string): Promise<CommerceLayerResource> => {
  const data = await read({ resource: type, code: handle })
  if (!data.data?.[0]) {
    throw new Error(`${type} not found with handle: ${handle}`)
  }
  return data.data[0]
}

export const transformResource = (resource: CommerceLayerResource, type: CommerceLayerResourceType) => ({
  id: resource.id,
  type,
  title: resource.attributes.name,
  handle: resource.attributes.code,
  price: resource.attributes.price,
  image: resource.attributes.image_url
    ? {
        src: resource.attributes.image_url
      }
    : undefined
})
