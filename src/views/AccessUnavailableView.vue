<script setup>
import { computed } from 'vue'
import { useAuthStore } from '../stores/authStore'
const auth = useAuthStore(),
  home = computed(() => (auth.user?.role === 'admin' ? '/admin/dashboard' : '/dashboard'))
</script>
<template>
  <main class="not-found" tabindex="-1">
    <p class="eyebrow">ACCESS CONTROL</p>
    <h1>Access unavailable</h1>
    <p>This area is unavailable for your account role.</p>
    <v-btn :to="home" color="primary">Return to your dashboard</v-btn>
  </main>
</template>
