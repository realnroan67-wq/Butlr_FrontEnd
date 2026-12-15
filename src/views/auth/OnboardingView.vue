<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/authStore'
import ButlerAvatar from '../../components/butler/ButlerAvatar.vue'
import AvatarPicker from '../../components/butler/AvatarPicker.vue'
const auth = useAuthStore()
const router = useRouter()
const name = ref(auth.user?.name || '')
const assistant = ref(auth.user?.assistant_name || 'Butler')
const avatar = ref(auth.user?.avatar_reference || null)
const imageBusy = ref(false)
async function finish(skip = false) {
  try {
    await auth.run('updateProfile', {
      name: name.value,
      assistant_name: skip ? 'Butler' : assistant.value,
      avatar_reference: skip ? null : avatar.value,
    })
    await router.push('/dashboard')
  } catch {
    /* Form displays store error; failed saves remain retryable. */
  }
}
</script>
<template>
  <h1>Make it yours.</h1>
  <p>A name, a face, and a little less to think about.</p>
  <ButlerAvatar hero optimized :name="assistant" :src="avatar" />
  <form class="auth-form" @submit.prevent="finish()">
    <label>Your display name<input v-model="name" required maxlength="100" /></label>
    <label>Assistant name (optional)<input v-model="assistant" maxlength="60" /></label>
    <AvatarPicker v-model="avatar" :disabled="auth.loading" @busy="imageBusy = $event" />
    <p v-if="auth.error" role="alert" class="form-error">{{ auth.error }}</p>
    <button class="primary-button" :disabled="auth.loading || imageBusy">
      {{ auth.loading ? 'Saving…' : 'Enter my workspace' }}
    </button>
    <button type="button" :disabled="auth.loading || imageBusy" @click="finish(true)">
      Skip optional personalization
    </button>
  </form>
</template>
