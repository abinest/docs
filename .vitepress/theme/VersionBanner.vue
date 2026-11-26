<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { NEXT_VERSION, currentVersion, loadManifest, siteRoot } from './versions'

const latest = ref<string>()
const el = ref<HTMLElement>()

// The default theme's fixed nav and sidebar only make room for layout-top content
// through --vp-layout-top-height; the banner wraps on narrow screens, so track its height.
const observer =
  typeof ResizeObserver === 'undefined'
    ? undefined
    : new ResizeObserver(([entry]) => setTopHeight(entry.target.getBoundingClientRect().height))

function setTopHeight(px: number) {
  document.documentElement.style.setProperty('--vp-layout-top-height', `${px}px`)
}

watch(el, (node, prev) => {
  if (prev) observer?.unobserve(prev)
  if (node) observer?.observe(node)
  else setTopHeight(0)
})

onMounted(async () => {
  latest.value = (await loadManifest())?.latest
})

onBeforeUnmount(() => {
  observer?.disconnect()
  setTopHeight(0)
})
</script>

<template>
  <div v-if="latest && currentVersion !== latest" ref="el" class="version-banner" role="note">
    <template v-if="currentVersion === NEXT_VERSION">
      You are reading docs for the next, unreleased version of abinest. Some of it may not apply to
      {{ latest }}.
    </template>
    <template v-else>
      You are reading docs for abinest {{ currentVersion }}, which is not the latest release.
    </template>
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
