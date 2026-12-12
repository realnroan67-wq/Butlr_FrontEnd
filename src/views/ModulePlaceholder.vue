<script setup>
defineProps({
  eyebrow: { type: String, default: 'PLANNED MODULE' },
  backTo: { type: String, default: '/dashboard' },
  title: { type: String, required: true },
  description: { type: String, required: true },
})
</script>
<template>
  <section class="surface module-placeholder">
    <p class="eyebrow">{{ eyebrow }}</p>
    <h1>{{ title }}</h1>
    <p>{{ description }}</p>
    <v-btn :to="backTo" color="primary" variant="tonal">Back to dashboard</v-btn>
  </section>
</template>
