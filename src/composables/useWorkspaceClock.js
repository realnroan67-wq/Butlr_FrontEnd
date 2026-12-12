import { onMounted, onUnmounted, ref } from 'vue'
export function useWorkspaceClock() {
  const now = ref(new Date())
  let timer
  const refresh = () => {
    now.value = new Date()
  }
  onMounted(() => {
    timer = setInterval(refresh, 60000)
    window.addEventListener('focus', refresh)
  })
  onUnmounted(() => {
    clearInterval(timer)
    window.removeEventListener('focus', refresh)
  })
  return now
}
