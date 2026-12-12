<template>
  <nav class="quick-actions" aria-label="Quick actions">
    <RouterLink to="/tasks?new=1"
      ><v-icon icon="mdi-checkbox-marked-circle-outline" /><span
        >New task<small>Capture a responsibility</small></span
      ><v-icon icon="mdi-arrow-top-right" size="17" /></RouterLink
    ><RouterLink to="/onboarding"
      ><v-icon icon="mdi-account-edit-outline" /><span
        >Make it yours<small>Edit your profile and assistant</small></span
      ><v-icon icon="mdi-arrow-top-right" size="17"
    /></RouterLink>
  </nav>
</template>
