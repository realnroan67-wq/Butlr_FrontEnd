<script setup>
import { ref } from 'vue'
import { useAuthStore } from '../../stores/authStore'
const auth = useAuthStore(),
  name = ref(auth.user?.name || ''),
  notice = ref('')
async function save() {
  notice.value = ''
  try {
    await auth.run('updateAccountProfile', { name: name.value })
    notice.value = 'Display name saved.'
  } catch {
    /* Store displays errors. */
  }
}
</script>
<template>
  <h1>Your administrator profile</h1>
  <p class="widget-note">Account email and administrative role are read-only here.</p>
  <p>{{ auth.user?.email }}</p>
  <form class="task-form surface admin-profile" @submit.prevent="save">
    <fieldset :disabled="auth.loading">
      <label>Display name<input v-model="name" required maxlength="100" /></label>
      <p v-if="auth.error" role="alert" class="form-error">{{ auth.error }}</p>
      <p v-if="notice" role="status">{{ notice }}</p>
      <button class="primary-button">Save profile</button>
    </fieldset>
  </form>
</template>
