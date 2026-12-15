<script setup>
import ActionButton from '../../components/common/ActionButton.vue'

import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/authStore'
const auth = useAuthStore(),
  route = useRoute(),
  router = useRouter()
const message = ref(''),
  busy = ref(false)
async function resend() {
  if (busy.value || auth.loading) return
  busy.value = true
  try {
    await auth.run('requestVerification')
    message.value = 'Verification link requested. Check your inbox and spam folder.'
  } catch {
    /* Provider error shown below. */
  } finally {
    busy.value = false
  }
}
async function refresh() {
  if (auth.loading) return
  try {
    await auth.run('currentUser')
  } catch {
    /* Provider error shown below. */
  }
}
onMounted(async () => {
  const path = route.query.verification_url
  if (typeof path !== 'string') return
  busy.value = true
  try {
    if (!/^\/email\/verify\/\d+\/[a-f0-9]{40}\?/.test(path) || path.includes('\\'))
      throw new Error('Invalid verification link.')
    await auth.run('verifyEmail', path)
    await refresh()
    message.value = 'Email verified.'
  } catch (error) {
    message.value = error.message
  } finally {
    busy.value = false
    await router.replace('/verify-email')
  }
})
</script>
<template>
  <div class="auth-status-content">
    <h1>{{ auth.user?.email_verified_at ? 'Email verified.' : 'Verify your email.' }}</h1>
    <p>Your email must be verified before opening your workspace.</p>
    <p v-if="message" role="status">{{ message }}</p>
    <p v-if="auth.error" role="alert" class="form-error">{{ auth.error }}</p>
    <RouterLink
      v-if="auth.user?.email_verified_at"
      :to="
        auth.user.role === 'admin'
          ? '/admin/dashboard'
          : auth.user.onboarding_completed
            ? '/dashboard'
            : '/onboarding'
      "
      class="primary-button"
      >Continue</RouterLink
    >
    <template v-else
      ><ActionButton :loading="busy" class="primary-button" :disabled="busy" @click="resend">
        Resend verification link</ActionButton
      ><ActionButton :disabled="busy" @click="refresh">Check verification</ActionButton></template
    >
    <ActionButton @click="auth.run('logout').then(() => router.replace('/login'))"
      >Sign out</ActionButton
    >
  </div>
</template>
