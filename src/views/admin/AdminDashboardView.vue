<script setup>
import ActionButton from '../../components/common/ActionButton.vue'

import { httpMode } from '../../constants/persistence'
import { computed, onMounted } from 'vue'
import { useAdminStore } from '../../stores/adminStore'
import { accountStatistics } from '../../services/adminService'
const store = useAdminStore(),
  stats = computed(() => accountStatistics(store.users))
onMounted(() => store.run())
</script>
<template>
  <div class="page-heading">
    <div>
      <p class="eyebrow">
        PLATFORM OPERATIONS · {{ httpMode ? 'LOCAL DEVELOPMENT' : 'DEMONSTRATION' }}
      </p>
      <h1>Platform overview</h1>
    </div>
    <ActionButton :disabled="store.loading" @click="store.run()">Refresh</ActionButton>
  </div>
  <p v-if="store.error" role="alert" class="form-error">{{ store.error }}</p>
  <p v-if="store.loading" role="status">Loading account overview…</p>
  <template v-else-if="!store.error"
    ><dl class="admin-statistics">
      <div
        v-for="(label, key) in {
          total: 'Registered accounts',
          active: 'Active accounts',
          suspended: 'Suspended accounts',
          administrators: 'Administrators',
        }"
        :key="key"
        class="surface"
      >
        <dt>{{ label }}</dt>
        <dd>{{ stats[key] }}</dd>
      </div>
    </dl>
    <section class="surface">
      <h2>Account operations</h2>
      <p>Review registered accounts and manage their access status.</p>
      <RouterLink to="/admin/users" class="text-link">Manage accounts →</RouterLink>
    </section>
    <section class="surface admin-system">
      <h2>System information</h2>
      <dl>
        <div>
          <dt>Environment</dt>
          <dd>{{ httpMode ? 'Local development' : 'Local demonstration' }}</dd>
        </div>
        <div>
          <dt>Account persistence</dt>
          <dd>{{ httpMode ? 'PostgreSQL' : 'Browser storage' }}</dd>
        </div>
        <div>
          <dt>Authentication</dt>
          <dd>{{ httpMode ? 'Server cookie sessions' : 'Mock provider' }}</dd>
        </div>
        <div>
          <dt>Backend / external services</dt>
          <dd>External services deferred</dd>
        </div>
      </dl>
      <p class="widget-note">
        Counts include registered accounts. No task, document or integration content is collected
        for administration.
      </p>
    </section></template
  >
</template>
