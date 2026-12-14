<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import AppStartup from './components/layout/AppStartup.vue'
import { useSessionMonitor } from './composables/useSessionMonitor'
import { useAppearance } from './composables/useAppearance'
useSessionMonitor()
useAppearance()
const ready = ref(false)
const startupError = ref('')
useRouter()
  .isReady()
  .then(() => {
    ready.value = true
  })
  .catch(() => {
    startupError.value = 'We could not open your workspace. Check your connection and reload.'
  })
</script>
<template>
  <v-app><RouterView v-if="ready" /><AppStartup v-else :error="startupError" /></v-app>
</template>
