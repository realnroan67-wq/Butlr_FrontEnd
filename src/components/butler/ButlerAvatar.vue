<script setup>
import { computed, ref, watch } from 'vue'
import { validateAvatarReference } from '../../services/avatarService'
const props = defineProps({
  name: { type: String, default: 'Butler' },
  src: { type: String, default: null },
  hero: { type: Boolean, default: false },
  optimized: { type: Boolean, default: false },
})
const failed = ref(false)
watch(
  () => props.src,
  () => {
    failed.value = false
  },
)
const fallbackAvatar = '/images/butler.svg'
// SECURITY: Uploaded avatars are local raster data only; never load a remote URL
// from editable demo metadata. The trusted bundled SVG remains the fallback.
const source = computed(() => {
  if (failed.value) return fallbackAvatar
  const original = props.hero
    ? props.optimized
      ? '/images/butler-marketing.webp'
      : '/images/butler-hero-v2.png'
    : fallbackAvatar
  if (!props.src) return original
  try {
    return validateAvatarReference(props.src)
  } catch {
    return original
  }
})
</script>

<template>
  <!-- ARCHITECTURE: Bundled illustration and SVG fallback stay independent of dashboard content. -->
  <img
    class="butler-avatar"
    :src="source"
    :alt="`${name}, your personal assistant`"
    width="150"
    height="170"
    @error="failed = true"
  />
</template>
