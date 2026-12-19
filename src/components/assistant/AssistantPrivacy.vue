<script setup>
const model = defineModel({ type: Object, required: true })
function set(key, event) {
  model.value = { ...model.value, [key]: event.target.checked }
}
</script>
<template>
  <section class="assistant-privacy" aria-labelledby="assistant-privacy-title">
    <h3 id="assistant-privacy-title">AI assistance · optional</h3>
    <p class="widget-note">
      BUTLR uses Google Gemini. Messages and any enabled task context are sent to Google; replies
      can be inaccurate. Free-tier content may be used to improve Google products and reviewed by
      people. Do not send sensitive, confidential or personal information.
    </p>
    <p class="widget-note">
      Conversations are stored in your account until you delete them. Deletion here cannot remove
      copies already processed by Google or immediately erase database backups. AI can suggest
      steps; it cannot change your tasks.
    </p>
    <p class="widget-note">
      <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noopener noreferrer"
        >Read Google's processing terms</a
      >. Provider eligibility and availability are managed by the project owner.
    </p>
    <label
      ><input type="checkbox" :checked="model.ai_enabled" @change="set('ai_enabled', $event)" />
      Enable AI assistance and send messages to Gemini</label
    >
    <label
      ><input
        type="checkbox"
        :checked="model.ai_briefings_enabled"
        @change="set('ai_briefings_enabled', $event)"
      />
      Enable intelligent dashboard briefings</label
    >
    <label
      ><input
        type="checkbox"
        :checked="model.ai_context_enabled"
        @change="set('ai_context_enabled', $event)"
      />
      Share limited task context when the provider's processing arrangements permit it</label
    >
    <p class="widget-note">
      Task sharing also requires server approval. Turning it off leaves general chat available. Save
      preferences to apply these choices; your current deterministic briefing is always available.
    </p>
  </section>
</template>
