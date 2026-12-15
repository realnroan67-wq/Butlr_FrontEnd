<script setup>
import BrandLogo from '../components/layout/BrandLogo.vue'
</script>
<template>
  <main class="not-found surface">
    <BrandLogo />
    <p class="eyebrow">404</p>
    <h1>This page wandered off.</h1>
    <p>Let’s get you back to your workspace.</p>
    <RouterLink to="/dashboard" class="primary-button">Return to dashboard</RouterLink>
  </main>
</template>
