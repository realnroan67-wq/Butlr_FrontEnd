<script setup>
import ActionButton from '../common/ActionButton.vue'

import { computed } from 'vue'
import { assistantPresets, assistantPreset } from '../../constants/assistantPresets'
import { backgroundPresets } from '../../constants/backgroundPresets'
import {
  personalities,
  communicationStyles,
  preferenceDefaults,
} from '../../services/personalizationService'
import ButlerAvatar from './ButlerAvatar.vue'
import EnvironmentPreview from './EnvironmentPreview.vue'
const props = defineProps({
  modelValue: { type: Object, required: true },
  step: { type: Number, default: 0 },
})
const emit = defineEmits(['update:modelValue'])
const draft = computed(() => props.modelValue)
function patch(values) {
  emit('update:modelValue', { ...props.modelValue, ...values })
}
function restoreAssistant() {
  const values = {}
  for (const key of [
    'assistant_preset',
    'assistant_name',
    'assistant_personality',
    'communication_style',
    'preferred_form_of_address',
  ])
    values[key] = preferenceDefaults[key]
  patch(values)
}
</script>
<template>
  <div class="personalization-editor">
    <section v-if="!step || step === 1" aria-labelledby="character-library-title">
      <h2 id="character-library-title">Meet your assistant</h2>
      <p class="widget-note">
        Choose an appearance. Your name and personality settings stay independent.
      </p>
      <div class="character-library" role="group" aria-label="Assistant characters">
        <ActionButton
          v-for="preset in assistantPresets"
          :key="preset.id"
          type="button"
          class="preset-card"
          :aria-pressed="draft.assistant_preset === preset.id"
          @click="patch({ assistant_preset: preset.id })"
        >
          <ButlerAvatar :preset="preset.id" :name="preset.name" /><strong>{{ preset.name }}</strong
          ><span>{{ preset.description }}</span
          ><small>{{
            draft.assistant_preset === preset.id ? 'Selected' : 'Select character'
          }}</small>
        </ActionButton>
      </div>
      <ActionButton type="button" class="text-link" @click="restoreAssistant">
        Restore assistant defaults
      </ActionButton>
    </section>
    <section v-if="!step || step === 2" aria-labelledby="assistant-preferences-title">
      <h2 id="assistant-preferences-title">Your assistant, your way</h2>
      <div class="personalization-fields">
        <label
          >Assistant name<input
            :value="draft.assistant_name"
            required
            maxlength="60"
            @input="patch({ assistant_name: $event.target.value })"
        /></label>
        <label
          >Preferred form of address<input
            :value="draft.preferred_form_of_address"
            maxlength="60"
            placeholder="For example, Alex"
            @input="patch({ preferred_form_of_address: $event.target.value || null })"
        /></label>
        <label
          >Personality<select
            :value="draft.assistant_personality"
            @change="patch({ assistant_personality: $event.target.value })"
          >
            <option v-for="value in personalities" :key="value" :value="value">{{ value }}</option>
          </select></label
        >
        <label
          >Communication style<select
            :value="draft.communication_style"
            @change="patch({ communication_style: $event.target.value })"
          >
            <option v-for="value in communicationStyles" :key="value" :value="value">
              {{ value === 'formal' ? 'Professional' : value }}
            </option>
          </select></label
        >
      </div>
      <p class="widget-note">
        These preferences shape optional AI replies when assistance is enabled. Your selections
        remain independent of the assistant’s appearance.
      </p>
      <ActionButton
        type="button"
        class="text-link"
        @click="
          patch({
            assistant_personality: assistantPreset(draft.assistant_preset).personality,
            communication_style: assistantPreset(draft.assistant_preset).style,
          })
        "
      >
        Apply this character’s suggested personality
      </ActionButton>
    </section>
    <section v-if="!step || step === 3" aria-labelledby="environment-library-title">
      <h2 id="environment-library-title">Choose your environment</h2>
      <div class="background-library" role="group" aria-label="Dashboard environments">
        <ActionButton
          v-for="background in backgroundPresets"
          :key="background.id"
          type="button"
          class="preset-card"
          :aria-pressed="draft.dashboard_background === background.id"
          @click="patch({ dashboard_background: background.id })"
        >
          <img
            v-if="background.thumbnail"
            :src="background.thumbnail"
            width="320"
            height="180"
            loading="lazy"
            alt=""
          /><span v-else class="classic-thumbnail" aria-hidden="true" />
          <strong>{{ background.name }}</strong><span>{{ background.description }}</span
          ><small>{{
            draft.dashboard_background === background.id ? 'Selected' : 'Select environment'
          }}</small>
        </ActionButton>
      </div>
      <div class="personalization-fields">
        <label
          >Appearance<select :value="draft.theme" @change="patch({ theme: $event.target.value })">
            <option value="light">Light</option>
            <option value="dark">Dark</option>
            <option value="system">Use system appearance</option>
          </select></label
        >
        <label
          >Contrast overlay<select
            :value="draft.contrast_overlay"
            @change="patch({ contrast_overlay: $event.target.value })"
          >
            <option value="gentle">Gentle</option>
            <option value="balanced">Balanced</option>
            <option value="strong">Strong</option>
          </select></label
        >
        <label class="checkbox-label"
          ><input
            type="checkbox"
            :checked="draft.reduced_transparency"
            @change="patch({ reduced_transparency: $event.target.checked })"
          />Use solid surfaces (reduce transparency)</label
        >
      </div>
      <ActionButton
        type="button"
        class="text-link"
        @click="
          patch({
            dashboard_background: 'classic',
            contrast_overlay: 'balanced',
            reduced_transparency: false,
          })
        "
      >
        Restore Classic appearance
      </ActionButton>
    </section>
    <EnvironmentPreview v-if="!step || step >= 3" :preferences="draft" />
    <p class="widget-note">
      Custom image uploads and premium environments are planned for a future release.
    </p>
  </div>
</template>
