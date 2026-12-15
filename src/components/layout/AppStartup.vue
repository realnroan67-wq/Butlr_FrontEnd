<script setup>
import ActionButton from '../common/ActionButton.vue'

defineProps({ error: { type: String, default: '' } })
function reload() {
  window.location.reload()
}
</script>
<template>
  <main class="app-startup" role="status" aria-live="polite">
    <strong>BUTLR</strong>
    <h1>{{ error ? 'Connection interrupted' : 'Opening your workspace…' }}</h1>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-else>Connecting securely. The server may take a moment to wake up.</p>
    <ActionButton v-if="error" class="primary-button" @click="reload">Reload</ActionButton>
  </main>
</template>
<style scoped>
.app-startup {
  min-height: 100dvh;
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 1rem;
  padding: 2rem;
  text-align: center;
}
.app-startup strong {
  color: var(--color-primary, #7463b7);
  letter-spacing: 0.12em;
}
.app-startup h1 {
  font-size: clamp(1.4rem, 4vw, 2rem);
}
</style>
