<script setup>
import BrandLogo from '../components/layout/BrandLogo.vue'
import { useRoute } from 'vue-router'
import { httpMode } from '../constants/persistence'
import ButlerAvatar from '../components/butler/ButlerAvatar.vue'
const route = useRoute()
const isDevelopment = import.meta.env.DEV
</script>
<template>
  <a class="skip-link" href="#auth-content">Skip to form</a>
  <main class="auth-shell" :class="{ 'auth-personalization': route.path === '/onboarding' }">
    <section class="auth-welcome">
      <BrandLogo />
      <div class="auth-portrait"><ButlerAvatar hero optimized /></div>
      <p class="eyebrow">AT YOUR SERVICE. AT YOUR PACE.</p>
      <h2>A little less on<br />your mind.</h2>
      <p>Your responsibilities, thoughtfully arranged.<br />Make room for what matters.</p>
    </section>
    <section id="auth-content" class="surface auth-panel" tabindex="-1">
      <p v-if="httpMode && (isDevelopment || route.meta.mode !== 'login')" class="demo-notice">
        Use an email address you can access for verification and password recovery.
        <span v-if="isDevelopment"
          >Development environment: email delivery depends on the configured mail provider.</span
        >
      </p>
      <p v-else-if="!httpMode" class="demo-notice">
        Development only · Mock authentication. Use fictional information. No passwords are saved;
        any password of 8+ characters works for an existing demo account.
      </p>
      <RouterView />
      <RouterLink to="/" class="auth-home-link">← Back to BUTLR</RouterLink>
    </section>
  </main>
</template>
