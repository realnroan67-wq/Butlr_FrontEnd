<script setup>
defineProps({ name: { type: String, default: 'spark' } })
const paths = {
  tasks: 'M9 5h10v16H5V5h4m0-2h6v4H9V3Zm-1 9 2 2 5-5m-7 9h8',
  grid: 'M3 3h7v7H3V3Zm11 0h7v7h-7V3ZM3 14h7v7H3v-7Zm11 0h7v7h-7v-7Z',
  calendar: 'M5 5h14a2 2 0 0 1 2 2v13H3V7a2 2 0 0 1 2-2Zm2-3v6m10-6v6M3 11h18m-14 4h2m4 0h2m2 0h2',
  spark: 'm12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7Z',
  chart: 'M4 3v17h17M8 16v-5m5 5V7m5 9V3',
  person: 'M8 7a4 4 0 1 0 8 0 4 4 0 0 0-8 0ZM4 22v-3a8 8 0 0 1 16 0v3m-12-5 4 3 4-3',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  check: 'm5 12 4 4L20 5',
}
</script>
<template>
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.65"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path :d="paths[name] || paths.spark" />
  </svg>
</template>
