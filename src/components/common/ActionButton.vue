<script setup>
import { ref, useAttrs } from 'vue'
defineOptions({ inheritAttrs: false })
const props = defineProps({ loading: Boolean, disabled: Boolean })
const element = ref(null)
defineExpose({ focus: () => element.value?.focus() })
const attrs = useAttrs(),
  pending = ref(false)
async function activate(event) {
  if (
    pending.value ||
    props.loading ||
    props.disabled ||
    event.currentTarget.matches(':disabled')
  ) {
    event.preventDefault()
    return
  }
  const handlers = [attrs.onClick].flat().filter(Boolean)
  if (!handlers.length) return
  pending.value = true
  try {
    await Promise.all(handlers.map((handler) => handler(event)))
  } finally {
    pending.value = false
  }
}
</script>
<template>
  <button
    ref="element"
    v-bind="Object.fromEntries(Object.entries(attrs).filter(([key]) => key !== 'onClick'))"
    :disabled="disabled || loading || pending"
    :aria-busy="loading || pending ? 'true' : undefined"
    @click="activate"
  >
    <span v-if="loading || pending" class="action-spinner" aria-hidden="true" /><slot />
  </button>
</template>
