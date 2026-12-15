import { createRouter, createWebHistory } from 'vue-router'
import { httpMode } from '../constants/persistence'
import { useAuthStore } from '../stores/authStore'
import { publicRoutes } from './publicRoutes'
import { applyPageMetadata } from '../utils/pageMetadata'

// Fetch each screen only when visited instead of blocking sign-in on dashboard/admin code.
const DashboardLayout = () => import('../layouts/DashboardLayout.vue')
const DashboardView = () => import('../views/user/DashboardView.vue')
const ModulePlaceholder = () => import('../views/ModulePlaceholder.vue')
const NotFoundView = () => import('../views/NotFoundView.vue')
const AuthLayout = () => import('../layouts/AuthLayout.vue')
const AdminLayout = () => import('../layouts/AdminLayout.vue')
const VerifyEmailView = () => import('../views/auth/VerifyEmailView.vue')
const AuthFormView = () => import('../views/auth/AuthFormView.vue')
const OnboardingView = () => import('../views/auth/OnboardingView.vue')
const TasksView = () => import('../views/user/TasksView.vue')
const CategoriesView = () => import('../views/user/CategoriesView.vue')
const CalendarView = () => import('../views/user/CalendarView.vue')
const NotificationsView = () => import('../views/user/NotificationsView.vue')
const AdminDashboardView = () => import('../views/admin/AdminDashboardView.vue')
const AdminUsersView = () => import('../views/admin/AdminUsersView.vue')
const AdminProfileView = () => import('../views/admin/AdminProfileView.vue')
const SettingsView = () => import('../views/user/SettingsView.vue')
const AccessUnavailableView = () => import('../views/AccessUnavailableView.vue')

// SECURITY: Guards guide navigation; Laravel independently authorizes every HTTP operation.
export const routes = [
  ...publicRoutes,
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
    path: '/workspace',
    component: DashboardLayout,
    meta: { requiresAuth: true, role: 'user' },
    children: [
      { path: '', redirect: '/dashboard' },
      { path: '/dashboard', component: DashboardView, meta: { title: 'Dashboard' } },
      { path: '/tasks', component: TasksView, meta: { title: 'My Tasks' } },
      { path: '/categories', component: CategoriesView, meta: { title: 'Categories' } },
      { path: '/calendar', component: CalendarView, meta: { title: 'Calendar' } },
      { path: '/notifications', component: NotificationsView, meta: { title: 'Notifications' } },
      { path: '/settings', component: SettingsView, meta: { title: 'Settings' } },
      ...[
        ['automations', 'Automations', 'Authorized workflows are deferred beyond the MVP.'],
        ['integrations', 'Integrations', 'Connected services are deferred beyond the MVP.'],
      ].map(([path, title, description]) => ({
        path: `/${path}`,
        component: ModulePlaceholder,
        meta: { title },
        props: { title, description },
      })),
    ],
  },
  { path: '/:pathMatch(.*)*', component: NotFoundView, meta: { title: 'Page not found' } },
]

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash, top: 24 }
    return to.path !== from.path ? { top: 0 } : false
  },
})
export async function authGuard(to) {
  // GUARDRAIL: Public pages do not restore a session or read any private workspace.
  if (to.meta.public) return true
  const auth = useAuthStore()
  try {
    if (httpMode) await auth.ensureSession()
    else await auth.run('currentUser')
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
router.afterEach(applyPageMetadata)
