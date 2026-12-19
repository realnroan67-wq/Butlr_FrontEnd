<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import ModalDialog from '../common/ModalDialog.vue'
import ActionButton from '../common/ActionButton.vue'
import ButlerAvatar from '../butler/ButlerAvatar.vue'
import ChatMessage from './ChatMessage.vue'
import { useAuthStore } from '../../stores/authStore'
import { useConversationStore } from '../../stores/conversationStore'
const auth = useAuthStore(),
  chat = useConversationStore(),
  list = ref(null),
  rename = ref(''),
  confirmation = ref(null)
const assistantName = computed(() => auth.user?.assistant_name || 'Sebastian')
const busyLabel = computed(
  () =>
    ({
      sending: `Connecting with ${assistantName.value}…`,
      deleting: 'Deleting your conversation history…',
      renaming: 'Saving the conversation title…',
      loading: 'Loading your conversations…',
    })[chat.activity] || 'Please wait…',
)
watch(
  () => [chat.current?.id, chat.open].join(':'),
  () => {
    confirmation.value = null
  },
)
watch(
  () => chat.current?.title,
  (title) => {
    rename.value = title || ''
  },
  { immediate: true },
)
watch(
  () => chat.messages.length,
  async () => {
    await nextTick()
    if (list.value) list.value.scrollTop = list.value.scrollHeight
  },
)
async function remove() {
  if (await chat.remove(confirmation.value === 'all')) confirmation.value = null
}
</script>
<template>
  <ModalDialog
    v-if="chat.open"
    class="assistant-chat-dialog"
    :title="`Talk to ${assistantName}`"
    @close="chat.open = false"
  >
    <div class="chat-identity">
      <ButlerAvatar :name="assistantName" :preset="auth.user?.assistant_preset" />
      <p>
        Here to help, at your pace.<br /><span class="widget-note"
          >Gemini · suggestions only · no task changes</span
        >
      </p>
    </div>
    <template v-if="!auth.user?.ai_enabled"
      ><p>
        AI assistance is optional and currently off. Review the provider disclosure and enable it in
        Settings when you are ready.
      </p>
      <RouterLink to="/settings" @click="chat.open = false"
        >Review AI preferences</RouterLink
      ></template
    >
    <template v-else>
      <p v-if="chat.usage?.available === false" class="widget-note" role="status">
        AI assistance is currently unavailable. Your saved conversations and tasks remain
        accessible.
        <ActionButton :disabled="chat.busy" @click="chat.checkAvailability"
          >Check connection</ActionButton
        >
      </p>
      <details class="chat-history">
        <summary>Conversations</summary>
        <ActionButton :disabled="chat.busy" @click="chat.fresh">New conversation</ActionButton>
        <ul>
          <li v-for="item in chat.conversations" :key="item.id">
            <ActionButton
              :disabled="chat.busy"
              :aria-pressed="chat.current?.id === item.id"
              @click="chat.select(item)"
              >{{ item.title }}</ActionButton
            >
          </li>
        </ul>
        <ActionButton v-if="chat.moreHistory" :disabled="chat.busy" @click="chat.older(true)"
          >More conversations</ActionButton
        >
        <form v-if="chat.current" class="chat-rename" @submit.prevent="chat.rename(rename)">
          <label
            >Conversation title<input
              v-model="rename"
              maxlength="80"
              required
              :disabled="chat.busy" /></label
          ><ActionButton :disabled="chat.busy">Rename</ActionButton>
        </form>
        <ActionButton v-if="chat.current" :disabled="chat.busy" @click="confirmation = 'one'"
          >Delete conversation</ActionButton
        >
        <ActionButton
          v-if="chat.conversations.length"
          :disabled="chat.busy"
          @click="confirmation = 'all'"
          >Delete all history</ActionButton
        >
      </details>
      <section v-if="confirmation" class="chat-confirm" aria-label="Confirm history deletion">
        <p>
          Delete {{ confirmation === 'all' ? 'all conversation history' : 'this conversation' }}?
          This cannot be undone here. Provider copies and database backups may remain.
        </p>
        <ActionButton :disabled="chat.busy" @click="confirmation = null">Keep history</ActionButton
        ><ActionButton :loading="chat.busy" @click="remove">Delete permanently</ActionButton>
      </section>
      <div
        ref="list"
        class="chat-message-list"
        role="log"
        aria-label="Conversation messages"
        aria-live="polite"
        aria-relevant="additions"
      >
        <ActionButton v-if="chat.more" :disabled="chat.busy" @click="chat.older(false)"
          >Earlier messages</ActionButton
        >
        <p v-if="!chat.messages.length" class="widget-note">
          A small step is enough. What would make today feel more manageable?
        </p>
        <ChatMessage
          v-for="message in chat.messages"
          :key="message.id"
          :message="message"
          :assistant-name="assistantName"
        />
      </div>
      <p v-if="chat.busy" role="status">{{ busyLabel }}</p>
      <p v-if="chat.error" role="alert" class="form-error">
        {{ chat.error }}
      </p>
      <ActionButton
        v-if="chat.retry"
        :loading="chat.busy"
        :disabled="chat.busy || chat.usage?.available === false"
        @click="chat.send(true)"
        >Retry kept message</ActionButton
      >
      <ActionButton
        v-else-if="chat.error && !chat.historyLoaded"
        :loading="chat.busy"
        @click="chat.show()"
        >Retry loading conversations</ActionButton
      >
      <details class="chat-disclosure">
        <summary>Privacy and usage</summary>
        <p class="widget-note">
          {{
            auth.user?.ai_context_enabled && chat.usage?.task_context_allowed
              ? 'Limited task context may be shared.'
              : 'Task context is not shared. For specific help, describe a non-sensitive example.'
          }}
          Only a recent, bounded message window is used.
        </p>
        <p v-if="chat.usage" class="widget-note">
          Last reported usage: {{ chat.usage.attempts?.chat || 0 }} /
          {{ chat.usage.daily_messages }} message attempts today (UTC). Service-wide limits also
          apply.
        </p>
      </details>
      <div v-if="!chat.busy && chat.messages.length && !chat.retry" class="chat-followups">
        <ActionButton @click="chat.draft = 'Could we break that into one smaller step?'"
          >Make it smaller</ActionButton
        ><ActionButton @click="chat.draft = 'Help me think about a realistic pause.'"
          >Plan a pause</ActionButton
        >
      </div>
      <form class="chat-input" @submit.prevent="chat.send()">
        <label for="butlr-chat-input">Your message · avoid private or sensitive information</label
        ><textarea
          id="butlr-chat-input"
          v-model="chat.draft"
          :disabled="chat.busy"
          maxlength="2000"
          rows="3"
          placeholder="What is on your mind?"
          required
        />
        <div>
          <span class="widget-note">{{ chat.draft.length }}/2000 · AI can make mistakes</span
          ><ActionButton
            class="primary-button"
            :loading="chat.busy"
            :disabled="
              chat.busy || !chat.draft.trim() || !!chat.retry || chat.usage?.available === false
            "
            >Send</ActionButton
          >
        </div>
      </form>
      <p v-if="chat.retry && !chat.busy" class="widget-note">
        Retry the kept message before sending another, or start a new conversation.
      </p>
    </template>
  </ModalDialog>
</template>
