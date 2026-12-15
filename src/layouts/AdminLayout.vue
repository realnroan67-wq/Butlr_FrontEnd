<script setup>
import ActionButton from '../components/common/ActionButton.vue'

import BrandLogo from '../components/layout/BrandLogo.vue'
import { useAuthStore } from '../stores/authStore'
import { useRouter } from 'vue-router'
const auth = useAuthStore()
const router = useRouter()
async function logout() {
  try {
    await auth.run('logout')
    await router.push('/login')
  } catch {
    /* Visible error below. */
  }
}
</script>
<template>
  <a href="#admin-content" class="skip-link">Skip to main content</a>
  <header class="app-header admin-header">
    <BrandLogo to="/admin/dashboard" tagline="Administration" />
    <nav aria-label="Administrator navigation">
      <RouterLink to="/admin/dashboard">Overview</RouterLink
      ><RouterLink to="/admin/users">Accounts</RouterLink
      ><RouterLink to="/admin/profile">Your profile</RouterLink
      ><ActionButton :disabled="auth.loading" @click="logout">Sign out</ActionButton>
    </nav>
  </header>
  <main id="admin-content" class="admin-main" tabindex="-1">
    <p class="demo-notice">Administration · Private user resources are unavailable.</p>
    <p v-if="auth.error" role="alert">{{ auth.error }}</p>
    <RouterView />
  </main>
</template>
