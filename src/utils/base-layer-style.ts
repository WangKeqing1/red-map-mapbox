import type { Map, StyleSpecification } from 'mapbox-gl'
import type { BaseLayer, BaseLayerOption } from '@/types/base-layer'
import { TIANDITU_ACCESS_TOKEN } from '@/config/mapbox'

function normalizeTileUrl(url: string) {
  return url.replace(/\{X\}/g, '{x}').replace(/\{Y\}/g, '{y}').replace(/\{L\}/g, '{z}')
}

function appendTiandituToken(url: string) {
  if (!url.includes('tianditu.gov.cn') || !TIANDITU_ACCESS_TOKEN) return url
  const tokenQuery = `tk=${TIANDITU_ACCESS_TOKEN}`
  return url.includes('?') ? `${url}&${tokenQuery}` : `${url}?${tokenQuery}`
}

function buildTileUrls(option: BaseLayerOption) {
  const template = appendTiandituToken(normalizeTileUrl(option.url))

  if (option.subdomains.length > 0) {
    return option.subdomains.map((subdomain) => template.replace(/\{s\}/g, subdomain))
  }

  return [template.replace(/\{s\}/g, '0')]
}

function isAnnotationLayer(option: BaseLayerOption) {
  const url = option.url.toLowerCase()
  return (
    url.includes('cva_w') ||
    url.includes('cia_w') ||
    url.includes('cta_w') ||
    url.includes('style=8')
  )
}

export function buildStyleFromBaseLayer(layer: BaseLayer): StyleSpecification | string {
  const firstOption = layer.layerOptions[0]
  if (!firstOption) {
    throw new Error(`底图「${layer.name}」缺少 layerOptions 配置`)
  }

  if (firstOption.serverType === 'vectorLayer') {
    return firstOption.url
  }

  const sources: StyleSpecification['sources'] = {}
  const layers: StyleSpecification['layers'] = []

  layer.layerOptions.forEach((option, index) => {
    if (option.serverType !== 'tileLayer') return

    const sourceId = `base-source-${index}`
    sources[sourceId] = {
      type: 'raster',
      tiles: buildTileUrls(option),
      tileSize: 256,
    }

    layers.push({
      id: `base-layer-${index}`,
      type: 'raster',
      source: sourceId,
      paint: {
        'raster-opacity': layer.opacity ?? 1,
      },
    })
  })

  return {
    version: 8,
    sources,
    layers,
  }
}

export function applyAnnotationVisibility(map: Map, visible: boolean, layer: BaseLayer) {
  if (!map.isStyleLoaded()) return

  const tileOptions = layer.layerOptions.filter((option) => option.serverType === 'tileLayer')
  tileOptions.forEach((option, index) => {
    if (index === 0 || !isAnnotationLayer(option)) return
    const layerId = `base-layer-${index}`
    if (!map.getLayer(layerId)) return
    map.setLayoutProperty(layerId, 'visibility', visible ? 'visible' : 'none')
  })
}