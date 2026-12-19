<script setup>
import { computed } from 'vue'
import ButlerAvatar from '../butler/ButlerAvatar.vue'
import ActionButton from '../common/ActionButton.vue'
import { greetingAt, foundationBriefing } from '../../services/briefingService'
const props = defineProps({
  preset: { type: String, default: 'sebastian' },
  preview: { type: Boolean, default: false },
  interactive: { type: Boolean, default: false },
  suggestedAction: { type: Object, default: null },
  briefingLoading: { type: Boolean, default: false },
  briefingSource: { type: String, default: 'deterministic' },
  briefing: { type: String, default: null },
  name: { type: String, required: true },
  assistantName: { type: String, required: true },
  avatar: { type: String, default: null },
  now: { type: Date, required: true },
  timezone: { type: String, required: true },
})
const greeting = computed(() => greetingAt(props.now, props.timezone))
const emit = defineEmits(['talk'])
</script>
<template>
  <section class="assistant-hero" aria-labelledby="greeting-title">
    <component
      :is="interactive ? ActionButton : 'div'"
      class="assistant-portrait"
      :class="{ 'assistant-talk-portrait': interactive }"
      :type="interactive ? 'button' : undefined"
      :aria-label="interactive ? `Talk to ${assistantName}` : undefined"
      @click="interactive && emit('talk')"
    >
      <span class="portrait-halo" aria-hidden="true" /><ButlerAvatar
        hero
        :optimized="preview"
        :name="assistantName"
        :preset="preset"
        :src="avatar"
      />
    </component>
    <div class="assistant-message">
      <h1 id="greeting-title">
        {{ greeting }}, <strong>{{ name }}.</strong>
      </h1>
      <p class="assistant-introduction">Your personal butler is here to assist you.</p>
      <div class="briefing-bubble">
        <v-icon icon="mdi-creation" size="24" aria-hidden="true" />
        <p>
          {{ briefing ?? foundationBriefing(assistantName)
          }}<ActionButton
            v-if="interactive && suggestedAction"
            class="briefing-suggestion"
            @click="emit('talk', suggestedAction.intent)"
            >{{ suggestedAction.label }} →</ActionButton
          >
        </p>
      </div>
      <p
        v-if="!preview && (briefingLoading || briefingSource !== 'deterministic')"
        class="widget-note"
        role="status"
      >
        {{
          briefingLoading
            ? 'Preparing your optional AI briefing…'
            : 'AI-assisted briefing · review important details'
        }}
      </p>
      <nav class="hero-actions" aria-label="Quick actions">
        <RouterLink to="/tasks?new=1"><v-icon icon="mdi-plus" size="24" />Add task</RouterLink
        ><RouterLink to="/calendar"
          ><v-icon icon="mdi-calendar-blank-outline" size="21" />Plan my day</RouterLink
        ><RouterLink to="/settings"><v-icon icon="mdi-creation" size="22" />Your butler</RouterLink
        ><ActionButton v-if="interactive" @click="emit('talk')"
          ><v-icon icon="mdi-creation" size="22" />Talk to {{ assistantName }}</ActionButton
        >
      </nav>
    </div>
  </section>
</template>
