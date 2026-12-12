import { onMounted, onUnmounted, watch } from 'vue'
import { useTheme } from 'vuetify'
import { useAuthStore } from '../stores/authStore'
export function useAppearance() {
  const auth = useAuthStore(),
    theme = useTheme()
  let media
  const apply = () => {
    const preference = auth.user?.theme || 'light'
    const dark = preference === 'dark' || (preference === 'system' && media?.matches)
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    theme.change(dark ? 'butlrDark' : 'butlrLight')
  }
  watch(() => auth.user?.theme, apply)
  onMounted(() => {
    media = window.matchMedia('(prefers-color-scheme: dark)')
    media.addEventListener('change', apply)
    apply()
  })
  onUnmounted(() => {
    media?.removeEventListener('change', apply)
    delete document.documentElement.dataset.theme
  })
}
