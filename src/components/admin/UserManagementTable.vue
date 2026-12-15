<script setup>
import ActionButton from '../common/ActionButton.vue'

defineProps({
  users: { type: Array, required: true },
  actorId: { type: String, required: true },
  busy: { type: Boolean, default: false },
})
defineEmits(['change-status'])
</script>
<template>
  <div class="account-table-scroll" role="region" aria-label="Registered accounts" tabindex="0">
    <table class="account-table">
      <caption class="sr-only">
        Account metadata only. No private user resources.
      </caption>
      <thead>
        <tr>
          <th scope="col">Account</th>
          <th scope="col">Role</th>
          <th scope="col">Status</th>
          <th scope="col">Registered</th>
          <th scope="col">Action</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="user in users" :key="user.id">
          <th scope="row">
            <strong>{{ user.name }}</strong><small>{{ user.email }}</small>
          </th>
          <td>{{ user.role }}</td>
          <td>
            <span
              :class="user.account_status === 'active' ? 'account-active' : 'account-suspended'"
              >{{ user.account_status }}</span
            >
          </td>
          <td>
            {{
              user.created_at ? new Date(user.created_at).toLocaleDateString() : 'Date unavailable'
            }}
          </td>
          <td>
            <span v-if="user.id === actorId" class="widget-note">Your account · Protected</span
            ><ActionButton
              v-else
              :disabled="busy"
              :aria-label="`${user.account_status === 'active' ? 'Suspend' : 'Reactivate'} ${user.email}`"
              @click="$emit('change-status', user)"
            >
              {{ user.account_status === 'active' ? 'Suspend' : 'Reactivate' }}
            </ActionButton>
          </td>
        </tr>
        <tr v-if="!users.length">
          <td colspan="5">No accounts match these filters.</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
