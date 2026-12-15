<script setup>
import ActionButton from '../../components/common/ActionButton.vue'

import { computed, onMounted, reactive, ref } from 'vue'
import { useAdminStore } from '../../stores/adminStore'
import { useAuthStore } from '../../stores/authStore'
import { filterAccounts } from '../../services/adminService'
import UserManagementTable from '../../components/admin/UserManagementTable.vue'
import ModalDialog from '../../components/common/ModalDialog.vue'
const store = useAdminStore(),
  auth = useAuthStore(),
  filters = reactive({ search: '', status: '', role: '' }),
  selected = ref(null),
  notice = ref('')
const users = computed(() => filterAccounts(store.users, filters))
const recent = computed(() => [...store.events].reverse().slice(0, 10))
onMounted(() => store.run())
function choose(user) {
  store.error = ''
  selected.value = { ...user }
}
async function confirm() {
  const user = selected.value
  if (
    await store.run({
      id: user.id,
      status: user.account_status === 'active' ? 'suspended' : 'active',
      expected_status: user.account_status,
    })
  ) {
    selected.value = null
    notice.value = 'Account status updated. Existing sessions require a fresh sign-in.'
  }
}
const accountName = (id) => store.users.find((u) => u.id === id)?.name || 'Unavailable account'
</script>
<template>
  <div class="page-heading">
    <div>
      <p class="eyebrow">ACCESS MANAGEMENT</p>
      <h1>Registered accounts</h1>
    </div>
    <ActionButton :disabled="store.loading" @click="store.run()">Refresh accounts</ActionButton>
  </div>
  <form class="admin-filters" @submit.prevent>
    <label
      >Search accounts<input
        v-model="filters.search"
        type="search"
        placeholder="Name or email" /></label
    ><label
      >Account status<select v-model="filters.status">
        <option value="">All statuses</option>
        <option value="active">Active</option>
        <option value="suspended">Suspended</option>
      </select></label
    ><label
      >Account role<select v-model="filters.role">
        <option value="">All roles</option>
        <option value="user">Ordinary user</option>
        <option value="admin">Administrator</option>
      </select></label
    ><ActionButton
      type="button"
      @click="Object.assign(filters, { search: '', status: '', role: '' })"
    >
      Clear filters
    </ActionButton>
  </form>
  <p v-if="notice" role="status" class="task-notice">{{ notice }}</p>
  <p v-if="store.error && !selected" role="alert" class="form-error">
    {{ store.error }} Reload accounts before retrying.
  </p>
  <p v-if="store.loading" role="status">Working…</p>
  <p class="widget-note" role="status">{{ users.length }} of {{ store.users.length }} accounts</p>
  <UserManagementTable
    :users="users"
    :actor-id="auth.user?.id || ''"
    :busy="store.loading"
    @change-status="choose"
  />
  <section class="surface admin-history">
    <h2>Recent account status changes</h2>
    <p class="widget-note">
      Account status audit history. Records actor, target, status and time; no private task content.
    </p>
    <ul v-if="recent.length" class="summary-tasks">
      <li v-for="event in recent" :key="event.id">
        <strong>{{ accountName(event.target_id) }}: {{ event.from }} → {{ event.to }}</strong
        ><small
          >{{ new Date(event.at).toLocaleString() }} · by {{ accountName(event.actor_id) }}</small
        >
      </li>
    </ul>
    <p v-else class="widget-note">No status changes recorded.</p>
  </section>
  <ModalDialog
    v-if="selected"
    :title="selected.account_status === 'active' ? 'Suspend account?' : 'Reactivate account?'"
    :busy="store.loading"
    @close="selected = null"
    ><p>{{ selected.name }} · {{ selected.email }}</p>
    <p v-if="selected.account_status === 'active'">
      Suspension blocks sign-in and protected operations. Their tasks and profile will be retained.
    </p>
    <p v-else>Reactivation permits a new sign-in. Previous sessions remain invalid.</p>
    <p v-if="store.error" role="alert" class="form-error">{{ store.error }}</p>
    <div class="dialog-actions">
      <ActionButton autofocus :disabled="store.loading" @click="selected = null"
        >Cancel</ActionButton
      ><ActionButton
        :loading="store.loading"
        class="primary-button"
        :disabled="store.loading"
        @click="confirm"
      >
        {{ selected.account_status === 'active' ? 'Suspend account' : 'Reactivate account' }}
      </ActionButton>
    </div></ModalDialog
  >
</template>
