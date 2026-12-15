<script setup>
import ActionButton from '../../components/common/ActionButton.vue'

import { onMounted, ref } from 'vue'
import { useTaskStore } from '../../stores/taskStore'
import ModalDialog from '../../components/common/ModalDialog.vue'
const store = useTaskStore(),
  editing = ref(false),
  selected = ref(null),
  deletion = ref(null),
  name = ref(''),
  color = ref('#7463b7')
onMounted(store.load)
function open(category = null) {
  selected.value = category
  name.value = category?.name || ''
  color.value = category?.color || '#7463b7'
  store.error = ''
  editing.value = true
}
async function save() {
  if (
    await store.mutate('saveCategory', { name: name.value, color: color.value }, selected.value?.id)
  )
    editing.value = false
}
async function remove() {
  if (await store.mutate('removeCategory', deletion.value.id)) deletion.value = null
}
</script>
<template>
  <div class="page-heading">
    <div>
      <p class="eyebrow">A PLACE FOR EVERYTHING</p>
      <h1>Categories</h1>
    </div>
    <ActionButton
      :loading="store.loading"
      class="primary-button"
      :disabled="store.loading"
      @click="open()"
      >New category</ActionButton
    >
  </div>
  <p v-if="store.error && !editing && !deletion" role="alert" class="form-error">
    {{ store.error }} <ActionButton @click="store.load">Retry</ActionButton>
  </p>
  <p v-if="store.loading" role="status">Working…</p>
  <div v-else class="category-grid">
    <section v-for="category in store.categories" :key="category.id" class="surface">
      <h2>
        <span
          class="category-dot"
          :style="{ backgroundColor: category.color }"
          aria-hidden="true"
        />{{ category.name }}
      </h2>
      <p class="widget-note">
        {{ store.tasks.filter((t) => t.category_id === category.id).length }} tasks
      </p>
      <RouterLink class="text-link" :to="{ path: '/tasks', query: { category: category.id } }"
        >View tasks</RouterLink
      >
      <div class="task-actions">
        <ActionButton :aria-label="`Edit ${category.name}`" @click="open(category)"
          >Edit</ActionButton
        ><ActionButton :aria-label="`Delete ${category.name}`" @click="deletion = category">
          Delete
        </ActionButton>
      </div>
    </section>
  </div>
  <p v-if="!store.loading && !store.error && !store.categories.length">
    No categories yet. Create one to organize your tasks.
  </p>
  <ModalDialog
    v-if="editing"
    :title="selected ? 'Edit category' : 'New category'"
    :busy="store.loading"
    @close="editing = false"
    ><form class="task-form" @submit.prevent="save">
      <fieldset :disabled="store.loading">
        <label>Name<input v-model="name" required maxlength="60" autofocus /></label
        ><label>Color<input v-model="color" type="color" /></label>
        <p v-if="store.error" role="alert" class="form-error">{{ store.error }}</p>
        <div class="dialog-actions">
          <ActionButton type="button" @click="editing = false">Cancel</ActionButton
          ><ActionButton :loading="store.loading" class="primary-button"
            >Save category</ActionButton
          >
        </div>
      </fieldset>
    </form></ModalDialog
  ><ModalDialog
    v-if="deletion"
    title="Delete category?"
    :busy="store.loading"
    @close="deletion = null"
    ><p>
      Delete “{{ deletion.name }}”? Its
      {{ store.tasks.filter((t) => t.category_id === deletion.id).length }} tasks will be kept and
      become Uncategorized.
    </p>
    <p v-if="store.error" role="alert" class="form-error">{{ store.error }}</p>
    <div class="dialog-actions">
      <ActionButton autofocus :disabled="store.loading" @click="deletion = null"
        >Keep category</ActionButton
      ><ActionButton
        :loading="store.loading"
        class="primary-button"
        :disabled="store.loading"
        @click="remove"
      >
        Delete category
      </ActionButton>
    </div></ModalDialog
  >
</template>
