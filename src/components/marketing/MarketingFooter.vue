<script setup>
import BrandLogo from '../layout/BrandLogo.vue'
</script>
<template>
  <footer class="marketing-footer">
    <div>
      <BrandLogo class="marketing-brand" />
      <p>Your responsibilities, thoughtfully arranged.</p>
    </div>
    <nav aria-label="Footer navigation">
      <RouterLink to="/#features">Features</RouterLink><RouterLink to="/roadmap">Roadmap</RouterLink
      ><RouterLink to="/login">Sign in</RouterLink
      ><RouterLink to="/register">Registration</RouterLink
      ><RouterLink to="/privacy">Privacy policy <small>(pending)</small></RouterLink
      ><RouterLink to="/terms">Terms of service <small>(pending)</small></RouterLink
      ><span>Feedback channel <small>(pending)</small></span>
    </nav>
    <div class="marketing-footer-bottom">
      <span>© {{ new Date().getFullYear() }} BUTLR. Consider it done.</span
      ><span>Early access · Growing thoughtfully.</span>
    </div>
  </footer>
</template>
