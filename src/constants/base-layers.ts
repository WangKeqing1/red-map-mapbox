import baseLayersData from '../../baseLayers.json'
import type { BaseLayer, BaseLayerSelection } from '@/types/base-layer'
import { buildStyleFromBaseLayer } from '@/utils/base-layer-style'
import type { StyleSpecification } from 'mapbox-gl'

export const BASE_LAYERS = baseLayersData as BaseLayer[]

export const DEFAULT_BASE_LAYER: BaseLayerSelection = {
  group: '全国地图',
  name: '天地图矢量',
}

export interface BaseLayerUIItem {
  name: string
  thumbnail: string | null
}

export interface BaseLayerUIGroup {
  group: string
  items: BaseLayerUIItem[]
}

/** 根据 baseLayers.json 中的 name + tags 推导剪影图路径 */
export function getBaseLayerThumbnail(name: string, layers: BaseLayer[] = BASE_LAYERS) {
  const related = layers.filter((layer) => layer.name === name)
  const iconUrl = related.find((layer) => layer.iconUrl)?.iconUrl
  if (iconUrl) return iconUrl

  const tags = related.flatMap((layer) => layer.tags)
  for (const tag of ['有注记', '无注记'] as const) {
    if (tags.includes(tag)) {
      return `/baseImg/${encodeURIComponent(`${name}${tag}.png`)}`
    }
  }

  return null
}

export function groupBaseLayersForUI(layers: BaseLayer[] = BASE_LAYERS): BaseLayerUIGroup[] {
  const groupMap = new Map<string, string[]>()

  for (const layer of layers) {
    const names = groupMap.get(layer.group) ?? []
    if (!names.includes(layer.name)) {
      names.push(layer.name)
    }
    groupMap.set(layer.group, names)
  }

  return Array.from(groupMap.entries()).map(([group, names]) => ({
    group,
    items: names.map((name) => ({
      name,
      thumbnail: getBaseLayerThumbnail(name),
    })),
  }))
}

export function resolveBaseLayer(
  selection: BaseLayerSelection,
  withAnnotation: boolean,
  layers: BaseLayer[] = BASE_LAYERS,
) {
  const preferredTag = withAnnotation ? '有注记' : '无注记'

  return (
    layers.find(
      (layer) =>
        layer.group === selection.group &&
        layer.name === selection.name &&
        layer.tags.includes(preferredTag),
    ) ??
    layers.find(
      (layer) => layer.group === selection.group && layer.name === selection.name,
    )
  )
}

export function buildMapStyle(
  selection: BaseLayerSelection,
  withAnnotation: boolean,
): StyleSpecification | string {
  const layer = resolveBaseLayer(selection, withAnnotation)
  if (!layer) {
    throw new Error(`未找到底图配置：${selection.group} / ${selection.name}`)
  }
  return buildStyleFromBaseLayer(layer)
}

export function supportsAnnotationToggle(selection: BaseLayerSelection) {
  const layers = BASE_LAYERS.filter(
    (layer) => layer.group === selection.group && layer.name === selection.name,
  )
  return (
    layers.some((layer) => layer.tags.includes('有注记')) &&
    layers.some((layer) => layer.tags.includes('无注记'))
  )
}
