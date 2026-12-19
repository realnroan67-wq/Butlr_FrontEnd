<script setup>
import { computed, ref } from 'vue'
import ActionButton from '../common/ActionButton.vue'
import { assistantBlocks, assistantInline } from '../../utils/assistantMarkdown'
const props = defineProps({
  message: { type: Object, required: true },
  assistantName: { type: String, required: true },
})
const copyStatus = ref('')
const blocks = computed(() => assistantBlocks(props.message.content))
// SECURITY: Render a safe Markdown subset through Vue text nodes, never HTML or model URLs.
async function copy() {
  try {
    await navigator.clipboard.writeText(props.message.content)
    copyStatus.value = 'Copied.'
  } catch {
    copyStatus.value = 'Could not copy. You can select the message text.'
  }
}
</script>
<template>
  <article class="chat-message" :class="{ 'chat-message-user': message.role === 'user' }">
    <strong>{{ message.role === 'user' ? 'You' : assistantName }}</strong>
    <template v-for="(block, index) in blocks" :key="index">
      <pre v-if="block.type === 'code'"><code>{{ block.text }}</code></pre>
      <component :is="block.type" v-else-if="block.type === 'ul' || block.type === 'ol'"
        ><li v-for="(item, itemIndex) in block.items" :key="itemIndex">
          <component
            :is="part.tag"
            v-for="(part, partIndex) in assistantInline(item)"
            :key="partIndex"
            >{{ part.text }}</component
          >
        </li></component
      >
      <component :is="block.type === 'heading' ? 'h3' : 'p'" v-else>
        <component
          :is="part.tag"
          v-for="(part, partIndex) in assistantInline(block.text)"
          :key="partIndex"
          >{{ part.text }}</component
        >
      </component></template
    >
    <ActionButton
      v-if="message.role === 'assistant'"
      class="chat-copy"
      aria-label="Copy assistant message"
      @click="copy"
      >Copy</ActionButton
    >
    <span v-if="message.status === 'failed'" class="widget-note">Not answered · retry below</span>
    <span v-if="copyStatus" role="status" class="widget-note">{{ copyStatus }}</span>
  </article>
</template>
