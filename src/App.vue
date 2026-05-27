<script setup lang="ts">
import MobileMap from '@/components/mobile-map/mobile-map.vue'
import { MAPBOX_ACCESS_TOKEN } from '@/config/mapbox'

const hasToken = Boolean(MAPBOX_ACCESS_TOKEN)
</script>

<template>
  <main class="app">
    <MobileMap v-if="hasToken" />
    <div v-else class="token-hint">
      <h1>Mapbox 未配置</h1>
      <p>请复制 <code>.env.example</code> 为 <code>.env</code>，并填入 Access Token。</p>
    </div>
  </main>
</template>

<style>
html,
body,
#app {
  margin: 0;
  width: 100%;
  height: 100%;
}

body {
  overflow: hidden;
}
</style>

<style scoped>
.app {
  width: 100%;
  height: 100%;
  min-height: 100dvh;
  overflow: hidden;
}

.token-hint {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 2rem;
  text-align: center;
  color: #333;
  background: #f5f7fa;
}

.token-hint h1 {
  margin: 0 0 1rem;
  font-size: 1.5rem;
}
</style>
