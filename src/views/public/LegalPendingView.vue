<script setup>
defineProps({ kind: { type: String, required: true } })
</script>
<template>
  <article class="marketing-container marketing-document marketing-legal">
    <span class="marketing-eyebrow">PUBLICATION PENDING</span>
    <h1>{{ kind === 'privacy' ? 'Privacy policy' : 'Terms of service' }}</h1>
    <p class="marketing-lead">This document is not yet published.</p>
    <p>
      BUTLR is in early development and testing. The
      {{ kind === 'privacy' ? 'privacy policy' : 'terms of service' }} requires the project owner’s
      review and approval before publication. This page is a status notice, not a legal policy or
      agreement.
    </p>
    <p>
      We have not published a feedback contact yet. That channel will be added once it has been
      approved.
    </p>
    <RouterLink class="marketing-text-link" to="/">← Return to BUTLR</RouterLink>
  </article>
</template>
