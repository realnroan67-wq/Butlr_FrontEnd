import { onMounted, onUnmounted } from 'vue'
import { useAuthStore } from '../stores/authStore'
import { useRouter } from 'vue-router'
export function useSessionMonitor() {
  const auth = useAuthStore(),
    router = useRouter()
  let pending = false,
    timer
  async function check(event) {
    if (router.currentRoute.value.meta.public) return
    if (
      event?.type === 'storage' &&
      event.key &&
      !['butlr:auth:v1', 'butlr:session:v1', 'butlr:session-version:v1'].includes(event.key)
    )
      return
    if (pending || !auth.user || auth.loading) return
    pending = true
    const previous = auth.user
    try {
      await auth.run('currentUser')
      if (!auth.user && router.currentRoute.value.meta.requiresAuth) await router.replace('/login')
      else if (auth.user && (auth.user.id !== previous.id || auth.user.role !== previous.role))
        await router.replace('/login')
    } catch {
      // SECURITY: Fail closed if demo account state cannot be verified.
      auth.user = null
      if (router.currentRoute.value.meta.requiresAuth) await router.replace('/login')
    } finally {
      pending = false
    }
  }
  async function expired() {
    auth.user = null
    if (router.currentRoute.value.meta.requiresAuth) await router.replace('/login')
  }
  onMounted(() => {
    window.addEventListener('butlr:session-expired', expired)
    window.addEventListener('storage', check)
    window.addEventListener('focus', check)
    timer = setInterval(check, 30000)
  })
  onUnmounted(() => {
    window.removeEventListener('butlr:session-expired', expired)
    window.removeEventListener('storage', check)
    window.removeEventListener('focus', check)
    clearInterval(timer)
  })
}
