<script setup>
import ActionButton from '../../components/common/ActionButton.vue'

import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/authStore'
import { httpMode } from '../../constants/persistence'
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const form = reactive({
  name: '',
  email: typeof route.query.email === 'string' ? route.query.email : '',
  token: typeof route.query.token === 'string' ? route.query.token : '',
  password: '',
  password_confirmation: '',
  remember: false,
})
const visible = ref(false)
const message = ref('')
const mode = computed(() => route.meta.mode)
const titles = {
  login: 'Welcome back.',
  register: 'Meet your personal assistant.',
  forgot: 'Forgot password?',
  reset: httpMode ? 'Reset your password.' : 'Simulate a password reset.',
}
watch(mode, () => {
  form.password = ''
  form.password_confirmation = ''
  message.value = ''
  auth.error = ''
})
async function submit() {
  if (auth.loading) return
  message.value = ''
  try {
    if (mode.value === 'forgot') {
      await auth.run('requestReset', form.email)
      message.value = httpMode
        ? 'If this address has an account, a password reset link has been requested.'
        : 'No email was sent. A demo reset is available in this tab for 10 minutes.'
    } else if (mode.value === 'reset') {
      await auth.run('resetPassword', form)
      form.password = ''
      form.password_confirmation = ''
      form.token = ''
      if (httpMode) await router.replace('/reset-password')
      message.value = httpMode
        ? 'Password changed. Sign in with your new password.'
        : 'Simulation complete. No password was saved or changed. You can return to sign in.'
    } else {
      await auth.run(mode.value === 'register' ? 'register' : 'login', form)
      form.password = ''
      form.password_confirmation = ''
      if (httpMode && typeof route.query.verification === 'string') {
        await router.push({
          path: '/verify-email',
          query: { verification_url: route.query.verification },
        })
        return
      }
      await router.push(
        auth.user.role === 'admin'
          ? '/admin/dashboard'
          : auth.user.onboarding_completed
            ? '/dashboard'
            : '/onboarding',
      )
    }
  } catch {
    /* Store exposes the actionable provider error to the form. */
  }
}
function demo(email) {
  form.email = email
  form.password = 'DemoOnly123!'
}
</script>
<template>
  <h1>{{ titles[mode] }}</h1>
  <form class="auth-form" @submit.prevent="submit">
    <label v-if="mode === 'register'"
      >Display name<input v-model="form.name" required maxlength="100" autocomplete="nickname"
    /></label>
    <label
      >Email<input v-model="form.email" type="email" required maxlength="254" autocomplete="email"
    /></label>
    <template v-if="mode !== 'forgot'">
      <label
        >{{ httpMode ? 'Password' : 'Demonstration password'
        }}<input
          v-model="form.password"
          :type="visible ? 'text' : 'password'"
          required
          :minlength="httpMode ? (mode === 'login' ? 1 : 12) : 8"
          maxlength="128"
          :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
      /></label>
      <ActionButton
        type="button"
        class="text-link"
        :aria-pressed="visible"
        @click="visible = !visible"
      >
        {{ visible ? 'Hide password' : 'Show password' }}
      </ActionButton>
      <label v-if="mode === 'register' || mode === 'reset'"
        >{{ httpMode ? 'Confirm password' : 'Confirm demonstration password'
        }}<input
          v-model="form.password_confirmation"
          :type="visible ? 'text' : 'password'"
          required
          :minlength="httpMode ? (mode === 'login' ? 1 : 12) : 8"
          maxlength="128"
          :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
      /></label>
    </template>
    <label v-if="mode === 'login'" class="checkbox-label"
      ><input v-model="form.remember" type="checkbox" />{{
        httpMode ? 'Remember me' : 'Remember this demo identity'
      }}</label
    >
    <p v-if="auth.error" role="alert" class="form-error">{{ auth.error }}</p>
    <p v-if="message" role="status">{{ message }}</p>
    <ActionButton :loading="auth.loading" class="primary-button" :disabled="auth.loading">
      {{
        auth.loading
          ? 'Please wait…'
          : mode === 'login'
            ? httpMode
              ? 'Sign in'
              : 'Sign in to demo'
            : mode === 'register'
              ? httpMode
                ? 'Create account'
                : 'Create demo account'
              : mode === 'forgot'
                ? httpMode
                  ? 'Request reset link'
                  : 'Prepare demo reset'
                : httpMode
                  ? 'Reset password'
                  : 'Complete simulation'
      }}
    </ActionButton>
    <RouterLink v-if="!httpMode && mode === 'forgot' && message" to="/reset-password"
      >Continue to demo reset</RouterLink
    >
  </form>
  <div v-if="!httpMode && mode === 'login'" class="demo-accounts">
    <p>Try a demonstration identity:</p>
    <ActionButton @click="demo('user@butlr.test')">Ordinary user</ActionButton>
    <ActionButton @click="demo('admin@butlr.test')">Administrator</ActionButton>
  </div>
  <nav class="auth-links">
    <RouterLink to="/login">Sign in</RouterLink><RouterLink to="/register">Register</RouterLink
    ><RouterLink to="/forgot-password">Forgot password</RouterLink>
  </nav>
</template>
