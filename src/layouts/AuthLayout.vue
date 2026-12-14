<script setup>
import { httpMode } from '../constants/persistence'
import ButlerAvatar from '../components/butler/ButlerAvatar.vue'
const isDevelopment = import.meta.env.DEV
</script>
<template>
  <a class="skip-link" href="#auth-content">Skip to form</a>
  <main class="auth-shell">
    <section class="auth-welcome">
      <RouterLink to="/login" class="brand">BUTLR</RouterLink><ButlerAvatar />
      <h2>A little less on your mind.</h2>
      <p>Your personal assistant, at your pace.</p>
    </section>
    <section id="auth-content" class="surface auth-panel" tabindex="-1">
      <p v-if="httpMode" class="demo-notice">
        Use an email address you can access for verification and password recovery.
        <span v-if="isDevelopment"
          >Development environment: email delivery depends on the configured mail provider.</span
        >
      </p>
      <p v-else class="demo-notice">
        Development only · Mock authentication. Use fictional information. No passwords are saved;
        any password of 8+ characters works for an existing demo account.
      </p>
      <RouterView />
    </section>
  </main>
</template>
