<script setup>
import MarketingHeader from '../components/marketing/MarketingHeader.vue'
import MarketingFooter from '../components/marketing/MarketingFooter.vue'
</script>
<template>
  <div class="marketing-site">
    <MarketingHeader />
    <main id="main-content" tabindex="-1"><RouterView /></main>
    <MarketingFooter />
  </div>
</template>
