<script setup>
import { useSessionMonitor } from './composables/useSessionMonitor'
import { useAppearance } from './composables/useAppearance'
useSessionMonitor()
useAppearance()
</script>
<template>
  <v-app><RouterView /></v-app>
</template>
