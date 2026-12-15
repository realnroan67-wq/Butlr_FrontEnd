<script setup>
import { ref } from 'vue'
import { useAuthStore } from '../../stores/authStore'
import { useTaskStore } from '../../stores/taskStore'
import ButlerAvatar from '../../components/butler/ButlerAvatar.vue'
import AvatarPicker from '../../components/butler/AvatarPicker.vue'
import ModalDialog from '../../components/common/ModalDialog.vue'
const auth = useAuthStore(),
  tasks = useTaskStore(),
  name = ref(auth.user?.name || ''),
  assistant = ref(auth.user?.assistant_name || 'Butler'),
  avatar = ref(auth.user?.avatar_reference || null),
  theme = ref(auth.user?.theme || 'light'),
  imageBusy = ref(false),
  saving = ref(false),
  notice = ref(''),
  error = ref(''),
  confirmReset = ref(false)
const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
function openReset() {
  error.value = ''
  confirmReset.value = true
}
async function save() {
  notice.value = ''
  error.value = ''
  saving.value = true
  try {
    await auth.run('updateProfile', {
      name: name.value,
      assistant_name: assistant.value,
      avatar_reference: avatar.value,
      theme: theme.value,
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
  <div class="settings-grid">
    <section class="surface">
      <h2>Profile and personal assistant</h2>
      <ButlerAvatar hero optimized :name="assistant" :src="avatar" />
      <form class="task-form" @submit.prevent="save">
        <fieldset :disabled="saving">
          <label>Display name<input v-model="name" required maxlength="100" /></label>
          <p class="widget-note">{{ auth.user?.email }} · Email is read-only here.</p>
          <label>Assistant name<input v-model="assistant" required maxlength="60" /></label
          ><AvatarPicker v-model="avatar" :disabled="saving" @busy="imageBusy = $event" /><label
            >Appearance<select v-model="theme">
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="system">Use system appearance</option>
            </select></label
          >
          <p class="widget-note">
            Timezone: {{ timezone }} (from your browser). Deadlines use this timezone throughout the
            app.
          </p>
          <button class="primary-button" :disabled="saving || imageBusy">
            {{ saving ? 'Saving…' : 'Save preferences' }}
          </button>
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
        Your account, assistant image, appearance and administrator audit history are preserved. No
        other account is changed.
      </p>
      <button :disabled="saving" @click="backup">Export task backup</button
      ><button :disabled="saving" @click="openReset">Reset task workspace</button>
      <hr />
      <h2>About this preview</h2>
      <p class="widget-note">
        This is a local development environment. No AI, external integrations, email delivery or
        background notifications are connected.
      </p>
    </section>
  </div>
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
      <button autofocus :disabled="saving" @click="confirmReset = false">Keep workspace</button
      ><button class="primary-button" :disabled="saving" @click="reset">
        Reset my task workspace
      </button>
    </div></ModalDialog
  >
</template>
