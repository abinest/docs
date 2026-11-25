<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { currentVersion, loadManifest, siteRoot } from './versions'

const latest = ref<string>()

onMounted(async () => {
  latest.value = (await loadManifest())?.latest
})
</script>

<template>
  <div v-if="latest && currentVersion !== latest" class="version-banner" role="note">
    You are reading docs for abinest {{ currentVersion }}, which is not the latest release.
    <a :href="siteRoot">Go to {{ latest }} docs</a>
  </div>
</template>

<style scoped>
.version-banner {
  position: relative;
  z-index: var(--vp-z-index-layout-top);
  padding: 8px 16px;
  background: var(--vp-c-warning-soft);
  color: var(--vp-c-text-1);
  font-size: 14px;
  text-align: center;
}
.version-banner a {
  margin-left: 8px;
  color: var(--vp-c-brand-1);
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
}
</style>
