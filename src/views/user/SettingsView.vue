<script setup>
import ActionButton from '../../components/common/ActionButton.vue'

import { ref, watch } from 'vue'
import { useAuthStore } from '../../stores/authStore'
import { useTaskStore } from '../../stores/taskStore'
import PersonalizationEditor from '../../components/butler/PersonalizationEditor.vue'
import AssistantPrivacy from '../../components/assistant/AssistantPrivacy.vue'
import { useConversationStore } from '../../stores/conversationStore'
import { preferenceSnapshot } from '../../services/personalizationService'
import ModalDialog from '../../components/common/ModalDialog.vue'
const auth = useAuthStore(),
  chat = useConversationStore(),
  confirmHistory = ref(false),
  tasks = useTaskStore(),
  name = ref(auth.user?.name || ''),
  preferences = ref(preferenceSnapshot(auth.user || {})),
  saving = ref(false),
  notice = ref(''),
  error = ref(''),
  confirmReset = ref(false)
watch(
  () => auth.user?.id,
  () => {
    if (auth.user) cancel()
  },
)
const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
function cancel() {
  name.value = auth.user.name
  preferences.value = preferenceSnapshot(auth.user)
  error.value = ''
  notice.value = ''
}
function openReset() {
  error.value = ''
  confirmReset.value = true
}
async function save() {
  if (saving.value) return
  notice.value = ''
  error.value = ''
  saving.value = true
  try {
    await auth.run('updateProfile', {
      name: name.value,
      ...preferences.value,
    })
    notice.value = 'Your preferences are saved.'
  } catch (err) {
    error.value = err.message
  } finally {
    saving.value = false
  }
}
async function backup() {
  error.value = ''
  try {
    const raw = await tasks.exportData(),
      url = URL.createObjectURL(new Blob([raw], { type: 'application/json' })),
      link = document.createElement('a')
    link.href = url
    link.download = 'butlr-task-backup.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    notice.value = 'Task backup exported. Keep it private.'
  } catch (err) {
    error.value = err.message
  }
}
async function reset() {
  saving.value = true
  error.value = ''
  try {
    await tasks.reset()
    if (tasks.error) throw new Error(tasks.error)
    confirmReset.value = false
    notice.value = 'Task workspace reset. Profile, appearance and other accounts were preserved.'
  } catch (err) {
    error.value = err.message
  } finally {
    saving.value = false
  }
}
</script>
<template>
  <div class="page-heading">
    <div>
      <p class="eyebrow">YOUR WORKSPACE, YOUR WAY</p>
      <h1>Settings</h1>
    </div>
  </div>
  <p v-if="notice" role="status" class="task-notice">{{ notice }}</p>
  <p v-if="error && !confirmReset" role="alert" class="form-error">{{ error }}</p>
  <div class="settings-grid personalization-settings">
    <section class="surface">
      <h2>Profile and personal assistant</h2>
      <form class="task-form" @submit.prevent="save">
        <fieldset :disabled="saving">
          <label>Display name<input v-model="name" required maxlength="100" /></label>
          <p class="widget-note">{{ auth.user?.email }} · Email is read-only here.</p>
          <PersonalizationEditor v-model="preferences" />
          <AssistantPrivacy v-model="preferences" />
          <ActionButton type="button" @click="confirmHistory = true"
            >Delete all conversation history</ActionButton
          >
          <p class="widget-note">
            Timezone: {{ timezone }} (from your browser). Deadlines use this timezone throughout the
            app.
          </p>
          <ActionButton :loading="saving" class="primary-button" :disabled="saving">
            {{ saving ? 'Saving…' : 'Save preferences' }}
          </ActionButton>
          <ActionButton type="button" @click="cancel">Cancel changes</ActionButton>
        </fieldset>
      </form>
    </section>
    <section class="surface settings-data">
      <h2>Workspace data</h2>
      <p>
        Export a task backup before resetting. Reset clears only your tasks, categories and
        notification read history, then restores starter categories.
      </p>
      <p class="widget-note">
        Your account, assistant selections, appearance and administrator audit history are
        preserved. No other account is changed.
      </p>
      <ActionButton :disabled="saving" @click="backup">Export task backup</ActionButton
      ><ActionButton :disabled="saving" @click="openReset">Reset task workspace</ActionButton>
      <hr />
      <h2>About this preview</h2>
      <p class="widget-note">
        AI assistance is optional and subject to provider availability and your preferences.
        Deterministic briefings remain available; notifications appear while BUTLR is open.
      </p>
    </section>
  </div>
  <ModalDialog
    v-if="confirmHistory"
    title="Delete all conversation history?"
    :busy="chat.busy"
    @close="confirmHistory = false"
    ><p>
      This permanently deletes your stored conversations here. Provider copies and database backups
      may remain.
    </p>
    <p v-if="chat.error" role="alert">{{ chat.error }}</p>
    <ActionButton :disabled="chat.busy" @click="confirmHistory = false">Keep history</ActionButton
    ><ActionButton
      :loading="chat.busy"
      @click="
        async () => {
          await chat.remove(true)
          if (!chat.error) confirmHistory = false
        }
      "
      >Delete my history</ActionButton
    ></ModalDialog
  >
  <ModalDialog
    v-if="confirmReset"
    title="Reset your task workspace?"
    :busy="saving"
    @close="confirmReset = false"
    ><p>
      This removes your tasks, custom categories and notification read history from your workspace.
      Export a backup first. Your profile and other accounts are preserved.
    </p>
    <p v-if="error" role="alert" class="form-error">{{ error }}</p>
    <div class="dialog-actions">
      <ActionButton autofocus :disabled="saving" @click="confirmReset = false"
        >Keep workspace</ActionButton
      ><ActionButton :loading="saving" class="primary-button" :disabled="saving" @click="reset">
        Reset my task workspace
      </ActionButton>
    </div></ModalDialog
  >
</template>
