export interface BaseLayerOption {
  url: string
  subdomains: string[]
  serverType: 'tileLayer' | 'vectorLayer'
  source?: string
}

export interface BaseLayer {
  name: string
  group: string
  opacity: number
  checked: boolean
  tags: string[]
  iconUrl: string
  layerOptions: BaseLayerOption[]
}

export interface BaseLayerSelection {
  group: string
  name: string
}
