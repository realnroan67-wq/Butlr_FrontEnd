import { publicPages } from '../constants/publicContent'
// ARCHITECTURE: Public presentation is hosted in this Vue app and never restores a session.
export const publicRoutes = [
  {
    path: '/',
    component: () => import('../layouts/PublicLayout.vue'),
    children: [
      { path: '', component: () => import('../views/public/LandingView.vue') },
      { path: 'roadmap', component: () => import('../views/public/RoadmapView.vue') },
      {
        path: 'privacy',
        component: () => import('../views/public/LegalPendingView.vue'),
        props: { kind: 'privacy' },
      },
      {
        path: 'terms',
        component: () => import('../views/public/LegalPendingView.vue'),
        props: { kind: 'terms' },
      },
    ].map((route) => ({ ...route, meta: { public: true, ...publicPages['/' + route.path] } })),
  },
]
