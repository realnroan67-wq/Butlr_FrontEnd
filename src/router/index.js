import { createRouter, createWebHistory } from 'vue-router'
import DashboardLayout from '../layouts/DashboardLayout.vue'
import DashboardView from '../views/user/DashboardView.vue'
import ModulePlaceholder from '../views/ModulePlaceholder.vue'
import NotFoundView from '../views/NotFoundView.vue'
import AuthLayout from '../layouts/AuthLayout.vue'
import AdminLayout from '../layouts/AdminLayout.vue'
import { httpMode } from '../constants/persistence'
import VerifyEmailView from '../views/auth/VerifyEmailView.vue'
import AuthFormView from '../views/auth/AuthFormView.vue'
import OnboardingView from '../views/auth/OnboardingView.vue'
import { useAuthStore } from '../stores/authStore'
import TasksView from '../views/user/TasksView.vue'
import CategoriesView from '../views/user/CategoriesView.vue'
import CalendarView from '../views/user/CalendarView.vue'
import NotificationsView from '../views/user/NotificationsView.vue'
import AdminDashboardView from '../views/admin/AdminDashboardView.vue'
import AdminUsersView from '../views/admin/AdminUsersView.vue'
import AdminProfileView from '../views/admin/AdminProfileView.vue'
import SettingsView from '../views/user/SettingsView.vue'
import AccessUnavailableView from '../views/AccessUnavailableView.vue'

// SECURITY: Guards guide navigation; Laravel independently authorizes every HTTP operation.
export const routes = [
  {
    path: '/auth',
    component: AuthLayout,
    children: [
      ...[
        ['login', 'login'],
        ['register', 'register'],
        ['forgot-password', 'forgot'],
        ['reset-password', 'reset'],
      ].map(([path, mode]) => ({
        path: `/${path}`,
        component: AuthFormView,
        meta: {
          guest: mode !== 'reset',
          mode,
          title:
            mode === 'login' ? 'Sign in' : mode === 'register' ? 'Register' : 'Account recovery',
        },
      })),
      {
        path: '/verify-email',
        component: VerifyEmailView,
        meta: { requiresAuth: true, title: 'Verify email' },
      },
      {
        path: '/onboarding',
        component: OnboardingView,
        meta: { requiresAuth: true, role: 'user', title: 'Onboarding' },
      },
    ],
  },
  {
    path: '/admin',
    component: AdminLayout,
    meta: { requiresAuth: true, role: 'admin' },
    children: [
      { path: '', redirect: '/admin/dashboard' },
      { path: 'dashboard', component: AdminDashboardView, meta: { title: 'Platform overview' } },
      { path: 'users', component: AdminUsersView, meta: { title: 'Account management' } },
      { path: 'profile', component: AdminProfileView, meta: { title: 'Administrator profile' } },
    ],
  },
  {
    path: '/unauthorized',
    component: AccessUnavailableView,
    meta: { title: 'Access unavailable' },
  },
  {
    path: '/',
    component: DashboardLayout,
    meta: { requiresAuth: true, role: 'user' },
    children: [
      { path: '', redirect: '/dashboard' },
      { path: 'dashboard', component: DashboardView, meta: { title: 'Dashboard' } },
      { path: 'tasks', component: TasksView, meta: { title: 'My Tasks' } },
      { path: 'categories', component: CategoriesView, meta: { title: 'Categories' } },
      { path: 'calendar', component: CalendarView, meta: { title: 'Calendar' } },
      { path: 'notifications', component: NotificationsView, meta: { title: 'Notifications' } },
      { path: 'settings', component: SettingsView, meta: { title: 'Settings' } },
      ...[
        ['automations', 'Automations', 'Authorized workflows are deferred beyond the MVP.'],
        ['integrations', 'Integrations', 'Connected services are deferred beyond the MVP.'],
      ].map(([path, title, description]) => ({
        path,
        component: ModulePlaceholder,
        meta: { title },
        props: { title, description },
      })),
    ],
  },
  { path: '/:pathMatch(.*)*', component: NotFoundView, meta: { title: 'Page not found' } },
]

export const router = createRouter({ history: createWebHistory(), routes })
export async function authGuard(to) {
  const auth = useAuthStore()
  try {
    await auth.run('currentUser')
  } catch {
    return to.meta.requiresAuth ? '/login' : true
  }
  const user = auth.user
  if (to.meta.requiresAuth && !user) {
    if (httpMode && to.path === '/verify-email' && typeof to.query?.verification_url === 'string')
      return { path: '/login', query: { verification: to.query.verification_url } }
    return '/login'
  }
  const home =
    user?.role === 'admin'
      ? '/admin/dashboard'
      : user?.onboarding_completed
        ? '/dashboard'
        : '/onboarding'
  if (
    httpMode &&
    user &&
    !user.email_verified_at &&
    to.meta.requiresAuth &&
    !['/onboarding', '/verify-email'].includes(to.path)
  )
    return '/verify-email'
  if (to.meta.guest && user) return httpMode && !user.email_verified_at ? '/verify-email' : home
  if (to.meta.role && user?.role !== to.meta.role) return '/unauthorized'
  if (
    user?.role === 'user' &&
    !user.onboarding_completed &&
    to.meta.requiresAuth &&
    !['/onboarding', '/verify-email'].includes(to.path)
  )
    return '/onboarding'
  return true
}
// Backend policies remain authoritative.
router.beforeEach(authGuard)
router.afterEach((to) => {
  document.title = `${to.meta.title ?? 'Workspace'} · BUTLR`
})
