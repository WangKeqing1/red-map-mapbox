<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Map } from 'mapbox-gl'
import { useMapbox } from '@/composables/useMapbox'
import { useGeolocation } from '@/composables/useGeolocation'
import {
  buildMapStyle,
  DEFAULT_BASE_LAYER,
  groupBaseLayersForUI,
  resolveBaseLayer,
  supportsAnnotationToggle,
} from '@/constants/base-layers'
import type { BaseLayerSelection } from '@/types/base-layer'
import { applyAnnotationVisibility } from '@/utils/base-layer-style'
import { DEFAULT_CENTER, DEFAULT_ZOOM } from '@/config/mapbox'

const containerRef = ref<HTMLElement | null>(null)
const activeSheet = ref<'layer' | 'filter' | null>(null)
const activeSelection = ref<BaseLayerSelection>({ ...DEFAULT_BASE_LAYER })
const showAnnotation = ref(true)

const layerGroups = groupBaseLayersForUI()
const activeLayerTab = ref(layerGroups[0]?.group ?? '')
const canToggleAnnotation = computed(() => supportsAnnotationToggle(activeSelection.value))

const currentLayerGroup = computed(() =>
  layerGroups.find((item) => item.group === activeLayerTab.value) ?? layerGroups[0],
)

const mapStyle = computed(() => buildMapStyle(activeSelection.value, showAnnotation.value))
const activeBaseLayer = computed(() => resolveBaseLayer(activeSelection.value, showAnnotation.value))

const { map } = useMapbox(
  containerRef,
  {
    center: DEFAULT_CENTER,
    zoom: DEFAULT_ZOOM,
    style: mapStyle.value,
  },
  mapStyle,
)

const { locating, error: locateError, locate } = useGeolocation()
const locateMessage = ref('')

function syncAnnotationVisibility(instance: Map) {
  const layer = activeBaseLayer.value
  if (!layer) return

  if (supportsAnnotationToggle(activeSelection.value)) return

  applyAnnotationVisibility(instance, showAnnotation.value, layer)
}

watch(map, (instance) => {
  if (!instance) return

  instance.on('load', () => syncAnnotationVisibility(instance))
  instance.on('style.load', () => syncAnnotationVisibility(instance))
})

watch(showAnnotation, () => {
  if (!map.value || !activeBaseLayer.value) return

  if (supportsAnnotationToggle(activeSelection.value)) return

  applyAnnotationVisibility(map.value, showAnnotation.value, activeBaseLayer.value)
})

function openSheet(type: 'layer' | 'filter') {
  if (type === 'layer') {
    activeLayerTab.value = activeSelection.value.group
  }
  activeSheet.value = activeSheet.value === type ? null : type
}

async function handleLocate() {
  locateMessage.value = ''
  try {
    const position = await locate()
    const { longitude, latitude } = position.coords
    map.value?.flyTo({
      center: [longitude, latitude],
      zoom: 14,
      essential: true,
    })
  } catch {
    locateMessage.value = locateError.value
  }
}

function selectLayer(group: string, name: string) {
  activeSelection.value = { group, name }

  const supportsToggle = supportsAnnotationToggle({ group, name })
  if (!supportsToggle && !resolveBaseLayer({ group, name }, showAnnotation.value)?.tags.includes('有注记')) {
    showAnnotation.value = false
  }

  activeSheet.value = null
}

function toggleAnnotation() {
  showAnnotation.value = !showAnnotation.value
}

function isActiveLayer(group: string, name: string) {
  return activeSelection.value.group === group && activeSelection.value.name === name
}

const brokenThumbs = ref<Set<string>>(new Set())

function handleThumbError(name: string) {
  brokenThumbs.value.add(name)
}

function showThumb(item: { name: string; thumbnail: string | null }) {
  return item.thumbnail && !brokenThumbs.value.has(item.name)
}
</script>

<template>
  <div class="mobile-map">
    <div ref="containerRef" class="mobile-map__canvas" />

    <div class="mobile-map__tools">
      <button type="button" class="mobile-map__tool" :disabled="locating" @click="handleLocate">
        <i class="icon-map icon-map-zuobiaodingwei" />
        <span>{{ locating ? '定位中' : '定位' }}</span>
      </button>
      <button type="button" class="mobile-map__tool" @click="openSheet('layer')">
        <i class="icon-map icon-map-Union-4" />
        <span>图层</span>
      </button>
      <button type="button" class="mobile-map__tool" @click="openSheet('filter')">
        <i class="icon-map icon-map-androidgengduo" />
        <span>筛选</span>
      </button>
    </div>

    <p v-if="locateMessage" class="mobile-map__toast">{{ locateMessage }}</p>

    <div v-if="activeSheet" class="mobile-map__sheet">
      <div class="mobile-map__sheet-mask" @click="activeSheet = null" />

      <section v-if="activeSheet === 'layer'" class="mobile-map__panel mobile-map__panel--layer">
        <div class="mobile-map__panel-handle" />
        <header class="mobile-map__panel-header">
          <h3>底图切换</h3>
          <button type="button" aria-label="关闭" @click="activeSheet = null">
            <i class="icon-map icon-map-guanbi" />
          </button>
        </header>

        <div class="mobile-map__tabs">
          <button
            v-for="group in layerGroups"
            :key="group.group"
            type="button"
            class="mobile-map__tab"
            :class="{ 'is-active': activeLayerTab === group.group }"
            @click="activeLayerTab = group.group"
          >
            {{ group.group }}
          </button>
        </div>

        <div v-if="currentLayerGroup" class="mobile-map__layer-grid">
          <button
            v-for="item in currentLayerGroup.items"
            :key="`${currentLayerGroup.group}-${item.name}`"
            type="button"
            class="mobile-map__layer-card"
            :class="{ 'is-active': isActiveLayer(currentLayerGroup.group, item.name) }"
            @click="selectLayer(currentLayerGroup.group, item.name)"
          >
            <div class="mobile-map__layer-thumb">
              <img
                v-if="showThumb(item)"
                :src="item.thumbnail!"
                :alt="item.name"
                loading="lazy"
                @error="handleThumbError(item.name)"
              />
              <div v-else class="mobile-map__layer-placeholder">
                <i class="icon-map icon-map-Union-4" />
              </div>
              <span v-if="isActiveLayer(currentLayerGroup.group, item.name)" class="mobile-map__layer-badge">
                当前
              </span>
            </div>
            <span class="mobile-map__layer-name">{{ item.name }}</span>
          </button>
        </div>
      </section>

      <section v-else class="mobile-map__panel">
        <header class="mobile-map__panel-header">
          <h3>地图筛选</h3>
          <button type="button" aria-label="关闭" @click="activeSheet = null">
            <i class="icon-map icon-map-guanbi" />
          </button>
        </header>
        <label class="mobile-map__checkbox" :class="{ 'is-disabled': !canToggleAnnotation }">
          <span>显示注记</span>
          <input
            type="checkbox"
            :checked="showAnnotation"
            :disabled="!canToggleAnnotation"
            @change="toggleAnnotation"
          />
        </label>
        <p v-if="!canToggleAnnotation" class="mobile-map__hint">当前底图不支持注记切换</p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.mobile-map {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 100dvh;
  overflow: hidden;
  background: #f3f1ea;
}

.mobile-map__canvas {
  position: absolute;
  inset: 0;
}

.mobile-map__canvas :deep(.mapboxgl-ctrl-logo),
.mobile-map__canvas :deep(.mapboxgl-ctrl-attrib),
.mobile-map__canvas :deep(.mapboxgl-ctrl-bottom-left),
.mobile-map__canvas :deep(.mapboxgl-ctrl-bottom-right),
.mobile-map__canvas :deep(.mapboxgl-ctrl-top-right) {
  display: none;
}

.mobile-map__tools {
  position: absolute;
  top: 50%;
  right: 12px;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 10px;
  transform: translateY(-50%);
}

.mobile-map__tool {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  width: 52px;
  height: 52px;
  border: none;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.1);
  color: #555;
  font-size: 11px;
  cursor: pointer;
}

.mobile-map__tool:disabled {
  opacity: 0.65;
  cursor: wait;
}

.mobile-map__tool .icon-map {
  font-size: 20px;
  color: #666;
}

.mobile-map__toast {
  position: absolute;
  left: 50%;
  bottom: 24px;
  z-index: 3;
  max-width: calc(100% - 32px);
  margin: 0;
  padding: 10px 14px;
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.72);
  color: #fff;
  font-size: 12px;
  transform: translateX(-50%);
}

.mobile-map__sheet {
  position: absolute;
  inset: 0;
  z-index: 10;
}

.mobile-map__sheet-mask {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.35);
}

.mobile-map__panel {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  max-height: 78vh;
  padding: 10px 16px calc(16px + env(safe-area-inset-bottom));
  border-radius: 18px 18px 0 0;
  background: #fff;
}

.mobile-map__panel--layer {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.mobile-map__panel-handle {
  width: 36px;
  height: 4px;
  margin: 0 auto 10px;
  border-radius: 999px;
  background: #e0e0e0;
}

.mobile-map__panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  flex-shrink: 0;
}

.mobile-map__tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 14px;
  overflow-x: auto;
  flex-shrink: 0;
  scrollbar-width: none;
}

.mobile-map__tabs::-webkit-scrollbar {
  display: none;
}

.mobile-map__tab {
  flex-shrink: 0;
  height: 34px;
  padding: 0 14px;
  border: none;
  border-radius: 17px;
  background: #f3f4f6;
  color: #666;
  font-size: 13px;
  cursor: pointer;
}

.mobile-map__tab.is-active {
  background: rgba(198, 40, 40, 0.1);
  color: #c62828;
  font-weight: 600;
}

.mobile-map__layer-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px 10px;
  overflow-y: auto;
  padding-bottom: 4px;
}

.mobile-map__layer-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
  text-align: left;
}

.mobile-map__layer-thumb {
  position: relative;
  aspect-ratio: 1.2;
  overflow: hidden;
  border-radius: 12px;
  border: 2px solid transparent;
  background: #f5f6f8;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.mobile-map__layer-card.is-active .mobile-map__layer-thumb {
  border-color: #c62828;
  box-shadow: 0 0 0 2px rgba(198, 40, 40, 0.12);
}

.mobile-map__layer-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.mobile-map__layer-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  color: #bbb;
}

.mobile-map__layer-placeholder .icon-map {
  font-size: 28px;
}

.mobile-map__layer-badge {
  position: absolute;
  top: 6px;
  right: 6px;
  padding: 2px 6px;
  border-radius: 8px;
  background: #c62828;
  color: #fff;
  font-size: 10px;
  line-height: 1.4;
}

.mobile-map__layer-name {
  font-size: 12px;
  color: #444;
  line-height: 1.3;
  text-align: center;
}

.mobile-map__layer-card.is-active .mobile-map__layer-name {
  color: #c62828;
  font-weight: 600;
}

.mobile-map__panel-header h3 {
  margin: 0;
  font-size: 16px;
  color: #222;
}

.mobile-map__panel-header button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 50%;
  background: #f2f3f5;
  cursor: pointer;
}

.mobile-map__group {
  margin-bottom: 16px;
}

.mobile-map__group-title {
  margin: 0 0 8px;
  font-size: 13px;
  color: #999;
  font-weight: 500;
}

.mobile-map__option,
.mobile-map__checkbox {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-height: 46px;
  margin-bottom: 8px;
  padding: 0 14px;
  border: 1px solid #eee;
  border-radius: 12px;
  background: #fff;
  font-size: 14px;
  color: #444;
  cursor: pointer;
}

.mobile-map__option.is-active {
  border-color: #ef9a9a;
  background: rgba(198, 40, 40, 0.06);
  color: #c62828;
}

.mobile-map__checkbox.is-disabled {
  opacity: 0.55;
}

.mobile-map__checkbox input {
  accent-color: #c62828;
}

.mobile-map__hint {
  margin: 0;
  font-size: 12px;
  color: #999;
}
</style>
