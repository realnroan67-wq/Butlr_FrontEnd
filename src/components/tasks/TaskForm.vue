<script setup>
import ActionButton from '../common/ActionButton.vue'

import { reactive, ref } from 'vue'
import { fromLocalInput, toLocalInput, priorities } from '../../services/taskService'
const props = defineProps({
  task: { type: Object, default: null },
  categories: { type: Array, default: () => [] },
  busy: { type: Boolean, default: false },
  error: { type: String, default: '' },
})
const emit = defineEmits(['save', 'cancel'])
const form = reactive(
  props.task
    ? { ...props.task }
    : {
        title: '',
        description: '',
        priority: 'medium',
        category_id: null,
        estimated_minutes: '',
        progress_percentage: 0,
        due_at: null,
      },
)
const due = ref(toLocalInput(form.due_at)),
  dateError = ref('')
const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
function submit() {
  dateError.value = ''
  try {
    emit('save', { ...form, due_at: fromLocalInput(due.value) })
  } catch (err) {
    dateError.value = err.message
  }
}
</script>
<template>
  <form class="task-form" @submit.prevent="submit">
    <fieldset :disabled="busy">
      <label>Title<input v-model="form.title" required maxlength="200" autofocus /></label
      ><label>Description<textarea v-model="form.description" maxlength="5000" rows="3" /></label>
      <div class="form-columns">
        <label
          >Priority<select v-model="form.priority">
            <option v-for="priority in priorities" :key="priority" :value="priority">
              {{ priority }}
            </option>
          </select></label
        ><label
          >Category<select v-model="form.category_id">
            <option :value="null">Uncategorized</option>
            <option v-for="category in categories" :key="category.id" :value="category.id">
              {{ category.name }}
            </option>
          </select></label
        >
      </div>
      <label>Deadline ({{ timezone }})<input v-model="due" type="datetime-local" /></label>
      <div class="form-columns">
        <label
          >Estimated workload (minutes)<input
            v-model="form.estimated_minutes"
            type="number"
            min="1"
            max="525600"
            step="1" /></label
        ><label
          >Progress (%)<input
            v-model.number="form.progress_percentage"
            type="number"
            required
            min="0"
            max="100"
            step="1"
        /></label>
      </div>
      <p class="widget-note">
        100% completes the task. Lowering progress reopens it. Deadlines use your browser timezone.
      </p>
      <p v-if="dateError || error" role="alert" class="form-error">{{ dateError || error }}</p>
      <div class="dialog-actions">
        <ActionButton type="button" @click="emit('cancel')">Cancel</ActionButton
        ><ActionButton :loading="busy" class="primary-button">{{
          busy ? 'Saving…' : 'Save task'
        }}</ActionButton>
      </div>
    </fieldset>
  </form>
</template>
