<script setup>
import BrandLogo from '../components/layout/BrandLogo.vue'
import { computed } from 'vue'
import { useAuthStore } from '../stores/authStore'
const auth = useAuthStore(),
  home = computed(() => (auth.user?.role === 'admin' ? '/admin/dashboard' : '/dashboard'))
</script>
<template>
  <main class="not-found surface" tabindex="-1">
    <BrandLogo />
    <p class="eyebrow">ACCESS CONTROL</p>
    <h1>Access unavailable</h1>
    <p>This area is unavailable for your account role.</p>
    <RouterLink :to="home" class="primary-button">Return to your dashboard</RouterLink>
  </main>
</template>
