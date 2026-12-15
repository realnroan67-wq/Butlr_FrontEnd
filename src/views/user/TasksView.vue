<script setup>
import ActionButton from '../../components/common/ActionButton.vue'

import { computed, onMounted, reactive, ref, watch } from 'vue'
import { queryTasks } from '../../services/productivityService'
import { useRoute } from 'vue-router'
import { useTaskStore } from '../../stores/taskStore'
import { useWorkspaceClock } from '../../composables/useWorkspaceClock'
import { isOverdue } from '../../services/taskService'
import ModalDialog from '../../components/common/ModalDialog.vue'
import TaskForm from '../../components/tasks/TaskForm.vue'
const store = useTaskStore(),
  now = useWorkspaceClock()
const editing = ref(false),
  selected = ref(null),
  deletion = ref(null),
  resetting = ref(false)
const notice = ref('')
const route = useRoute()
const filters = reactive({
  search: typeof route.query.search === 'string' ? route.query.search : '',
  status: '',
  priority: '',
  category: typeof route.query.category === 'string' ? route.query.category : '',
  sort: 'deadline',
})
const visibleTasks = computed(() => queryTasks(store.tasks, filters, now.value))
watch(
  () => route.query.search,
  (value) => {
    filters.search = typeof value === 'string' ? value : ''
  },
)
function clearFilters() {
  Object.assign(filters, { search: '', status: '', priority: '', category: '', sort: 'deadline' })
}
onMounted(async () => {
  await store.load()
  if (!store.error && route.query.new === '1') open()
  else if (!store.error && typeof route.query.edit === 'string') {
    const task = store.tasks.find((t) => t.id === route.query.edit)
    if (task) open(task)
    else notice.value = 'This task is no longer available.'
  }
})
function open(task = null) {
  selected.value = task
  store.error = ''
  editing.value = true
}
async function save(input) {
  if (await store.mutate('save', input, selected.value?.id)) {
    editing.value = false
    notice.value = 'Task saved.'
  }
}
async function toggle(task) {
  await store.mutate(
    'save',
    { ...task, progress_percentage: task.status === 'completed' ? 0 : 100 },
    task.id,
  )
}
async function remove() {
  if (await store.mutate('remove', deletion.value.id)) {
    deletion.value = null
    notice.value = 'Task deleted.'
  }
}
async function backup() {
  try {
    const raw = await store.exportData()
    const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'butlr-task-backup.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    notice.value = 'Backup exported. Keep it private.'
  } catch (err) {
    store.error = err.message
  }
}
async function reset() {
  try {
    await store.reset()
    resetting.value = false
    notice.value = 'Task data reset for this account.'
  } catch (err) {
    store.error = err.message
  }
}
</script>
<template>
  <div class="page-heading">
    <div>
      <p class="eyebrow">ONE THING AT A TIME</p>
      <h1>My tasks</h1>
    </div>
    <ActionButton
      :loading="store.loading"
      class="primary-button"
      :disabled="store.loading || !!store.error"
      @click="open()"
    >
      New task
    </ActionButton>
  </div>
  <p class="widget-note">
    Your private task workspace. Combine search and filters to focus your day.
  </p>
  <p v-if="notice" role="status" class="task-notice">{{ notice }}</p>
  <form class="task-filters" @submit.prevent>
    <label
      >Search tasks<input v-model="filters.search" type="search" placeholder="Title or description"
    /></label>
    <label
      >Status<select v-model="filters.status">
        <option value="">All statuses</option>
        <option value="pending">Pending</option>
        <option value="completed">Completed</option>
        <option value="overdue">Overdue</option>
      </select></label
    >
    <label
      >Priority filter<select v-model="filters.priority">
        <option value="">All priorities</option>
        <option
          v-for="priority in ['low', 'medium', 'high', 'critical']"
          :key="priority"
          :value="priority"
        >
          {{ priority }}
        </option>
      </select></label
    >
    <label
      >Category filter<select v-model="filters.category">
        <option value="">All categories</option>
        <option value="none">Uncategorized</option>
        <option v-for="category in store.categories" :key="category.id" :value="category.id">
          {{ category.name }}
        </option>
      </select></label
    >
    <label
      >Sort tasks<select v-model="filters.sort">
        <option value="deadline">Deadline · earliest first</option>
        <option value="priority">Priority · highest first</option>
        <option value="title">Title · A to Z</option>
        <option value="newest">Newest first</option>
      </select></label
    >
    <ActionButton type="button" @click="clearFilters">Clear filters</ActionButton>
  </form>
  <p class="widget-note" role="status">
    {{ visibleTasks.length }} of {{ store.tasks.length }} tasks
  </p>
  <section v-if="store.error && !editing" class="surface storage-error" role="alert">
    <p>{{ store.error }}</p>
    <ActionButton :disabled="store.loading" @click="store.load">Reload tasks</ActionButton>
  </section>
  <p v-if="store.loading" role="status">Working…</p>
  <section v-else-if="!store.error && !store.tasks.length" class="surface empty-state">
    <h2>A little less on your mind.</h2>
    <p>Add your first responsibility. Start small; you can update progress as you go.</p>
    <ActionButton :loading="store.loading" class="primary-button" @click="open()"
      >Create your first task</ActionButton
    >
  </section>
  <p v-else-if="!visibleTasks.length && !store.error" class="surface">
    No tasks match these filters. <ActionButton @click="clearFilters">Clear filters</ActionButton>
  </p>
  <ul v-else class="task-list" aria-label="Your tasks">
    <li v-for="task in visibleTasks" :key="task.id" class="surface task-row">
      <div class="task-row-heading">
        <h2 :class="{ 'completed-title': task.status === 'completed' }">{{ task.title }}</h2>
        <span class="priority-label" :class="`priority-${task.priority}`">{{ task.priority }}</span>
      </div>
      <p v-if="task.description" class="task-description">{{ task.description }}</p>
      <div class="task-metadata">
        <span
          >{{ task.status === 'completed' ? 'Completed' : 'Pending' }} ·
          {{ task.progress_percentage }}%</span
        ><span>{{
          store.categories.find((c) => c.id === task.category_id)?.name || 'Uncategorized'
        }}</span
        ><span v-if="task.due_at" :class="{ 'form-error': isOverdue(task, now) }"
          >{{ isOverdue(task, now) ? 'Overdue · ' : 'Due '
          }}{{ new Date(task.due_at).toLocaleString() }}</span
        ><span v-if="task.estimated_minutes">{{ task.estimated_minutes }} minutes estimated</span>
      </div>
      <div class="task-actions">
        <ActionButton
          :disabled="store.loading"
          :aria-label="`${task.status === 'completed' ? 'Reopen' : 'Complete'} ${task.title}`"
          @click="toggle(task)"
        >
          {{ task.status === 'completed' ? 'Reopen' : 'Complete' }}</ActionButton><ActionButton
          :disabled="store.loading"
          :aria-label="`Edit ${task.title}`"
          @click="open(task)"
        >
          Edit</ActionButton
        ><ActionButton
          :disabled="store.loading"
          :aria-label="`Delete ${task.title}`"
          @click="deletion = task"
        >
          Delete
        </ActionButton>
      </div>
    </li>
  </ul>
  <details class="task-recovery">
    <summary>Task data and recovery</summary>
    <p class="widget-note">
      Export before resetting damaged data. Reset removes only this account’s task workspace,
      including starter categories, and cannot be undone here. Profile preferences are preserved.
    </p>
    <ActionButton @click="backup">Export task backup</ActionButton
    ><ActionButton :disabled="store.loading" @click="resetting = true"
      >Reset task data</ActionButton
    >
  </details>
  <ModalDialog
    v-if="editing"
    :title="selected ? 'Edit task' : 'New task'"
    :busy="store.loading"
    @close="editing = false"
    ><TaskForm
      :task="selected"
      :categories="store.categories"
      :busy="store.loading"
      :error="store.error"
      @save="save"
      @cancel="editing = false"
  /></ModalDialog>
  <ModalDialog v-if="deletion" title="Delete task?" :busy="store.loading" @close="deletion = null"
    ><p>Delete “{{ deletion.title }}”? This cannot be undone.</p>
    <p v-if="store.error" role="alert" class="form-error">{{ store.error }}</p>
    <div class="dialog-actions">
      <ActionButton :disabled="store.loading" autofocus @click="deletion = null"
        >Keep task</ActionButton
      ><ActionButton
        :loading="store.loading"
        class="primary-button"
        :disabled="store.loading"
        @click="remove"
        >Delete task</ActionButton
      >
    </div></ModalDialog
  >
  <ModalDialog v-if="resetting" title="Reset task data?" @close="resetting = false"
    ><p>
      All tasks in this account will be removed. Export a backup first. Your profile is preserved.
    </p>
    <p v-if="store.error" role="alert">{{ store.error }}</p>
    <div class="dialog-actions">
      <ActionButton autofocus @click="resetting = false">Cancel</ActionButton
      ><ActionButton :loading="store.loading" class="primary-button" @click="reset"
        >Reset task data</ActionButton
      >
    </div></ModalDialog
  >
</template>
