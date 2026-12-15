<script setup>
import { computed, ref, watch } from 'vue'
import { backgroundPreset, overlayLevels } from '../../constants/backgroundPresets'
import { preferenceSnapshot } from '../../services/personalizationService'
const props = defineProps({ preferences: { type: Object, default: () => ({}) }, viewport: Boolean })
const preferences = computed(() => preferenceSnapshot(props.preferences))
const background = computed(() => backgroundPreset(preferences.value.dashboard_background))
const loaded = ref(false),
  failed = ref(false)
watch(
  () => background.value.id,
  () => {
    loaded.value = false
    failed.value = false
  },
  { flush: 'sync' },
)
// GUARDRAIL: Image load/failure belongs to this keyed selection; late events cannot activate another scene.
function ready(event) {
  if (event.target.dataset.background === background.value.id) loaded.value = true
}
function fail(event) {
  if (event.target.dataset.background === background.value.id) {
    failed.value = true
    loaded.value = false
  }
}
const style = computed(() => ({
  '--environment-overlay': overlayLevels[preferences.value.contrast_overlay],
  backgroundImage:
    loaded.value && !failed.value && background.value.image
      ? `url("${background.value.image}")`
      : 'none',
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  backgroundAttachment: props.viewport ? 'fixed' : 'scroll',
}))
</script>
<template>
  <div
    class="environment-root"
    :class="{
      'environment-viewport': viewport,
      'environment-active': !!background.image && loaded && !failed,
      'environment-solid': preferences.reduced_transparency,
      'environment-dark': preferences.theme === 'dark',
      'environment-light': preferences.theme === 'light',
    }"
    :style="style"
  >
    <img
      v-if="background.image && !failed"
      :key="background.id"
      :src="background.image"
      :data-background="background.id"
      class="environment-wallpaper"
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      @load="ready($event)"
      @error="fail($event)"
    />
    <div class="environment-overlay" aria-hidden="true" />
    <div class="environment-content"><slot /></div>
    <p v-if="failed" class="environment-fallback" role="status">
      Environment unavailable. Classic appearance is shown.
    </p>
  </div>
</template>
