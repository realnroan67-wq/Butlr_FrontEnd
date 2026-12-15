<script setup>
import ActionButton from '../common/ActionButton.vue'

import BrandLogo from '../layout/BrandLogo.vue'
import { nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
const open = ref(false)
const menuToggle = ref(null)
async function closeMenu() {
  open.value = false
  await nextTick()
  menuToggle.value?.focus()
}
const route = useRoute()
watch(
  () => route.fullPath,
  () => {
    open.value = false
  },
)
</script>
<template>
  <a class="marketing-skip" href="#main-content">Skip to content</a>
  <header class="marketing-header" @keydown.esc="closeMenu">
    <BrandLogo class="marketing-brand" />
    <ActionButton
      ref="menuToggle"
      class="marketing-menu-toggle"
      :aria-expanded="open"
      aria-controls="marketing-navigation"
      @click="open = !open"
    >
      {{ open ? 'Close menu' : 'Menu' }}<span aria-hidden="true">{{ open ? '−' : '+' }}</span>
    </ActionButton>
    <nav id="marketing-navigation" :class="{ 'is-open': open }" aria-label="Product navigation">
      <RouterLink to="/#features">Features</RouterLink
      ><RouterLink to="/#how-it-works">How it works</RouterLink
      ><RouterLink to="/roadmap">Roadmap</RouterLink>
      <RouterLink class="marketing-sign-in" to="/login">Sign in</RouterLink
      ><RouterLink class="marketing-button marketing-button-small" to="/register"
        >Get started <span aria-hidden="true">↗</span></RouterLink
      >
    </nav>
  </header>
</template>
