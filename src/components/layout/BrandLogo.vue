<script setup>
defineProps({
  to: { type: String, default: '/' },
  tagline: { type: String, default: 'Consider it done.' },
})
const mark = '/images/butlr-mark.svg'
</script>
<template>
  <RouterLink class="brand-logo" :to="to" aria-label="BUTLR home">
    <img :src="mark" width="44" height="40" alt="" />
    <span
      >BUTLR<small>{{ tagline }}</small></span
    >
  </RouterLink>
</template>
