import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { onMounted, onUnmounted, shallowRef, watch, type Ref } from 'vue'
import type { Map, MapboxOptions, StyleSpecification } from 'mapbox-gl'
import { MAPBOX_ACCESS_TOKEN } from '@/config/mapbox'

export type MapStyleValue = string | StyleSpecification

export function useMapbox(
  containerRef: Ref<HTMLElement | null>,
  options: Partial<MapboxOptions> = {},
  styleRef?: Ref<MapStyleValue | undefined>,
) {
  const map = shallowRef<Map | null>(null)
  let resizeObserver: ResizeObserver | null = null

  onMounted(() => {
    if (!containerRef.value || !MAPBOX_ACCESS_TOKEN) return

    mapboxgl.accessToken = MAPBOX_ACCESS_TOKEN

    map.value = new mapboxgl.Map({
      container: containerRef.value,
      attributionControl: false,
      ...options,
    })

    resizeObserver = new ResizeObserver(() => {
      map.value?.resize()
    })
    resizeObserver.observe(containerRef.value)

    window.addEventListener('resize', handleResize)
    window.addEventListener('orientationchange', handleResize)
  })

  function handleResize() {
    map.value?.resize()
  }

  if (styleRef) {
    watch(styleRef, (style) => {
      if (map.value && style) {
        map.value.setStyle(style)
      }
    })
  }

  onUnmounted(() => {
    window.removeEventListener('resize', handleResize)
    window.removeEventListener('orientationchange', handleResize)
    resizeObserver?.disconnect()
    resizeObserver = null
    map.value?.remove()
    map.value = null
  })

  return { map }
}

export { mapboxgl }
