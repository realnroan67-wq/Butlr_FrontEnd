<script setup>
import ActionButton from './ActionButton.vue'

import { onMounted, onUnmounted, ref } from 'vue'
defineProps({ title: { type: String, required: true }, busy: { type: Boolean, default: false } })
const emit = defineEmits(['close'])
const dialog = ref(null)
let previousFocus
function keepFocus(event) {
  if (event.key !== 'Tab' || event.ctrlKey || event.metaKey || event.altKey) return
  const elements = [
    ...dialog.value.querySelectorAll(
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ].filter((el) => el.getClientRects().length)
  const first = elements[0],
    last = elements.at(-1),
    active = document.activeElement
  if (!first) {
    event.preventDefault()
    dialog.value.focus()
    return
  }
  if (
    active === dialog.value ||
    !dialog.value.contains(active) ||
    (event.shiftKey ? active === first : active === last)
  ) {
    event.preventDefault()
    ;(event.shiftKey ? last : first).focus()
  }
}
onMounted(() => {
  previousFocus = document.activeElement
  dialog.value.showModal()
})
onUnmounted(() => {
  if (previousFocus?.isConnected) previousFocus.focus()
  else document.querySelector('main')?.focus()
})
</script>
<template>
  <dialog
    ref="dialog"
    class="task-dialog"
    aria-labelledby="dialog-title"
    tabindex="-1"
    @keydown="keepFocus"
    @cancel.prevent="!busy && emit('close')"
  >
    <header class="dialog-heading">
      <h2 id="dialog-title">{{ title }}</h2>
      <ActionButton type="button" :disabled="busy" aria-label="Close dialog" @click="emit('close')">
        ×
      </ActionButton>
    </header>
    <slot />
  </dialog>
</template>
