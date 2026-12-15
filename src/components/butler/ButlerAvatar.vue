<script setup>
import { computed, ref, watch } from 'vue'
import { assistantPreset } from '../../constants/assistantPresets'
const props = defineProps({
  name: { type: String, default: 'Sebastian' },
  preset: { type: String, default: 'sebastian' },
  src: { type: String, default: null },
  hero: Boolean,
  optimized: Boolean,
})
const failed = ref(0)
watch(
  () => props.preset,
  () => {
    failed.value = 0
  },
)
// SECURITY: Legacy src is intentionally ignored. Only the preset registry can select an asset.
const source = computed(() =>
  failed.value > 1
    ? '/images/butler.svg'
    : failed.value
      ? '/images/butler-marketing.webp'
      : assistantPreset(props.preset).image,
)
</script>
<template>
  <img
    class="butler-avatar"
    :src="source"
    :alt="`${name}, your personal assistant`"
    width="512"
    height="768"
    @error="failed = Math.min(failed + 1, 2)"
  />
</template>
