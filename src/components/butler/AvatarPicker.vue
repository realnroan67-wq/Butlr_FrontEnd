<script setup>
import ActionButton from '../common/ActionButton.vue'

import { onUnmounted, ref } from 'vue'
import { readAvatarFile } from '../../services/avatarService'
defineProps({
  modelValue: { type: String, default: null },
  disabled: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue', 'busy'])
const error = ref(''),
  busy = ref(false)
let active = true
onUnmounted(() => {
  active = false
})
function original() {
  error.value = ''
  emit('update:modelValue', null)
}
async function select(event) {
  const file = event.target.files[0]
  error.value = ''
  if (!file) return
  busy.value = true
  emit('busy', true)
  try {
    const value = await readAvatarFile(file)
    if (active) emit('update:modelValue', value)
  } catch (err) {
    if (active) error.value = err.message
  } finally {
    if (active) {
      busy.value = false
      emit('busy', false)
      event.target.value = ''
    }
  }
}
</script>
<template>
  <div class="avatar-picker">
    <label
      >Assistant image (optional)<input
        type="file"
        accept="image/png,image/jpeg,image/webp"
        :disabled="disabled || busy"
        aria-describedby="avatar-help"
        @change="select"
    /></label>
    <p id="avatar-help" class="widget-note">
      JPEG, PNG or WebP · Up to 1 MiB · Maximum 4096 × 4096 pixels. Saved with your profile.
    </p>
    <ActionButton type="button" :disabled="disabled || busy" @click="original">
      Use original avatar
    </ActionButton>
    <p v-if="busy" role="status">Checking image…</p>
    <p v-if="error" role="alert" class="form-error">{{ error }}</p>
  </div>
</template>
