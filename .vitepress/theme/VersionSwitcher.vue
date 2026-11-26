<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useData } from 'vitepress'
import { NEXT_VERSION, currentVersion, loadManifest, versionBase, type VersionsManifest } from './versions'

defineProps<{ screen?: boolean }>()

const { site } = useData()
const manifest = ref<VersionsManifest | null>(null)

onMounted(async () => {
  manifest.value = await loadManifest()
})

const options = computed(() => {
  const all = [...(manifest.value?.versions ?? [])]
  if (manifest.value?.next || currentVersion === NEXT_VERSION) all.unshift(NEXT_VERSION)
  // An unsupported line dropped from the manifest still has to show what the reader is on.
  if (!all.includes(currentVersion)) all.push(currentVersion)
  return all.map((v) => ({
    value: v,
    label:
      v === manifest.value?.latest ? `${v} (latest)` : v === NEXT_VERSION ? `${v} (unreleased)` : v,
  }))
})

// Each version is a separate build, so switching is a full page load; keep the reader on
// the same page when it exists in the target version, else land on that version's home.
async function switchTo(version: string) {
  if (version === currentVersion) return
  const base = versionBase(version, manifest.value?.latest)
  const page = location.pathname.slice(site.value.base.length)
  const target = `${base}${page}`
  try {
    const res = await fetch(target, { method: 'HEAD' })
    location.href = res.ok ? `${target}${location.hash}` : base
  } catch {
    location.href = base
  }
}
</script>

<template>
  <div class="version-switcher" :class="{ screen }">
    <label>
      <span class="visually-hidden">Documentation version</span>
      <select :value="currentVersion" @change="switchTo(($event.target as HTMLSelectElement).value)">
        <option v-for="o in options" :key="o.value" :value="o.value">{{ o.label }}</option>
      </select>
    </label>
  </div>
</template>

<style scoped>
.version-switcher {
  display: flex;
  align-items: center;
  margin-left: 12px;
}
.version-switcher.screen {
  margin: 24px 0 0;
}
select {
  appearance: none;
  padding: 4px 28px 4px 10px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg)
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%23888' stroke-width='1.5'/%3E%3C/svg%3E")
    no-repeat right 10px center;
  color: var(--vp-c-text-1);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}
select:hover {
  border-color: var(--vp-c-brand-2);
}
.screen select {
  width: 100%;
  padding-block: 8px;
  font-size: 14px;
}
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
</style>
