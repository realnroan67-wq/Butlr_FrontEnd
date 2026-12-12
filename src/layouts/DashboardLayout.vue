<script setup>
import { nextTick, ref, watch } from 'vue'
import AppHeader from '../components/layout/AppHeader.vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/authStore'
const auth = useAuthStore()
const router = useRouter()
async function logout() {
  try {
    await auth.run('logout')
    await router.push('/login')
  } catch {
    /* Error rendered below. */
  }
}
import { navigation } from '../constants/navigation'
const brandMark = '/images/butlr-mark.svg'
const mainNavigation = navigation.filter((item) => item.to !== '/settings')
const menuOpen = ref(false)
const sidebar = ref(null)
async function toggleMenu() {
  menuOpen.value = !menuOpen.value
  await nextTick()
  if (menuOpen.value) sidebar.value?.querySelector('a')?.focus()
}
function closeMenu() {
  if (!menuOpen.value) return
  menuOpen.value = false
  document.getElementById('navigation-toggle')?.focus()
}
const route = useRoute()
watch(
  () => route.path,
  async () => {
    const wasOpen = menuOpen.value
    menuOpen.value = false
    await nextTick()
    if (wasOpen) document.getElementById('main-content')?.focus()
  },
)
</script>

<template>
  <a class="skip-link" href="#main-content">Skip to main content</a>
  <div class="workspace-shell" @keydown.esc="closeMenu">
    <aside
      id="workspace-sidebar"
      ref="sidebar"
      class="sidebar"
      :class="{ 'is-open': menuOpen }"
      aria-label="Workspace navigation"
    >
      <RouterLink class="brand" to="/dashboard"
        ><img :src="brandMark" width="44" height="40" alt="" /><span
          >BUTLR<small>Personal Assistant</small></span
        ></RouterLink
      >
      <nav aria-label="Main navigation">
        <RouterLink v-for="item in mainNavigation" :key="item.to" :to="item.to" class="nav-link">
          <v-icon :icon="item.icon" size="23" aria-hidden="true" />
          <span>{{ item.title }}</span><small v-if="item.future">Soon</small>
        </RouterLink>
      </nav>
      <div class="sidebar-bottom">
        <RouterLink to="/settings" class="nav-link settings-link"
          ><v-icon icon="mdi-cog-outline" size="23" aria-hidden="true" />Settings</RouterLink
        >
        <details class="profile-card">
          <summary>
            <span class="profile-initial" aria-hidden="true">{{
              auth.user?.name?.trim().slice(0, 1).toUpperCase() || 'B'
            }}</span><span class="profile-copy"
              ><strong :title="auth.user?.name">{{ auth.user?.name }}</strong
              ><small>Personal account</small></span
            ><v-icon icon="mdi-chevron-down" size="18" aria-hidden="true" />
          </summary>
          <div class="profile-menu">
            <RouterLink to="/settings">Profile and preferences</RouterLink
            ><button @click="logout">Sign out</button>
          </div>
        </details>
      </div>
    </aside>
    <div class="workspace-body">
      <AppHeader :title="route.meta.title" :menu-open="menuOpen" @toggle-menu="toggleMenu" />
      <main id="main-content" tabindex="-1">
        <p v-if="auth.error" role="alert">{{ auth.error }}</p>
        <RouterView />
      </main>
      <footer class="workspace-footer">
        <span>Consider it done.</span><span>Development workspace</span>
      </footer>
    </div>
  </div>
</template>
