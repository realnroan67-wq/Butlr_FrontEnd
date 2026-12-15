<script setup>
import MarketingIcon from './MarketingIcon.vue'
defineProps({ feature: { type: Object, required: true } })
</script>
<template>
  <article class="marketing-feature">
    <span class="marketing-icon"><MarketingIcon :name="feature.icon" /></span>
    <h3>{{ feature.title }}</h3>
    <p>{{ feature.text }}</p>
  </article>
</template>
