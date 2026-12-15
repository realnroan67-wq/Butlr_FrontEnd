<script setup>
import ActionButton from '../../components/common/ActionButton.vue'

import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { httpMode } from '../../constants/persistence'
import { useAuthStore } from '../../stores/authStore'
import PersonalizationEditor from '../../components/butler/PersonalizationEditor.vue'
import { preferenceSnapshot } from '../../services/personalizationService'
const auth = useAuthStore(),
  router = useRouter(),
  step = ref(1)
const preferences = ref(preferenceSnapshot(auth.user || {}))
watch(
  () => auth.user?.id,
  () => {
    step.value = 1
    preferences.value = preferenceSnapshot(auth.user || {})
  },
)
async function finish(skip = false) {
  if (auth.loading) return
  try {
    await auth.run('updateProfile', {
      name: auth.user.name,
      ...(skip ? {} : preferences.value),
      onboarding_completed: true,
    })
    await router.push(!httpMode || auth.user.email_verified_at ? '/dashboard' : '/verify-email')
  } catch {
    /* Store renders provider error; drafts remain available for retry. */
  }
}
</script>
<template>
  <h1>Make it yours.</h1>
  <p>Optional personalization · Step {{ step }} of 4</p>
  <form class="auth-form personalization-onboarding" @submit.prevent="step < 4 ? step++ : finish()">
    <fieldset :disabled="auth.loading">
      <PersonalizationEditor v-model="preferences" :step="step" />
      <p v-if="step === 4">Welcome to BUTLR. You can change every selection later in Settings.</p>
      <p v-if="auth.error" role="alert" class="form-error">{{ auth.error }}</p>
      <div class="dialog-actions">
        <ActionButton v-if="step > 1" type="button" @click="step--">Back</ActionButton
        ><ActionButton :loading="auth.loading" class="primary-button">
          {{ auth.loading ? 'Saving…' : step < 4 ? 'Continue' : 'Enter my workspace' }}
        </ActionButton>
      </div>
      <ActionButton type="button" class="text-link" @click="finish(true)">
        Skip optional personalization
      </ActionButton>
    </fieldset>
  </form>
</template>
