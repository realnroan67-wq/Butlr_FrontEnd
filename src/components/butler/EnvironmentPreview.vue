<script setup>
import DashboardEnvironment from './DashboardEnvironment.vue'
import ButlerAvatar from './ButlerAvatar.vue'
import DailyOverview from '../dashboard/DailyOverview.vue'
defineProps({ preferences: { type: Object, required: true } })
const sampleStats = { completed: 1, pending: 1, overdue: 0, total: 2, completion: 50 }
const sampleNow = new Date('2026-12-15T01:00:00Z')
</script>
<template>
  <figure class="environment-preview">
    <DashboardEnvironment :preferences="preferences">
      <div class="environment-preview-scene">
        <ButlerAvatar
          hero
          optimized
          :preset="preferences.assistant_preset"
          :name="preferences.assistant_name"
        />
        <div class="environment-preview-cards">
          <section class="surface">
            <small>FICTIONAL DASHBOARD PREVIEW</small>
            <h3>Good morning, Alex.</h3>
            <p>{{ preferences.assistant_name }} is at your service.</p>
            <p class="widget-note">Review your priorities · Plan your day</p>
          </section>
          <DailyOverview :stats="sampleStats" :now="sampleNow" timezone="Asia/Manila" />
        </div>
      </div>
    </DashboardEnvironment>
    <figcaption>Live preview · Changes are saved only when you confirm.</figcaption>
  </figure>
</template>
