import { createSSRApp, h } from 'vue'
import { renderToString } from '@vue/server-renderer'
import { createRouter, createMemoryHistory, RouterView } from 'vue-router'
import { publicRoutes } from './router/publicRoutes'
// Build-time public-only rendering. No stores, auth guard, backend, or server host is involved.
export async function render(path) {
  const router = createRouter({ history: createMemoryHistory(), routes: publicRoutes })
  const app = createSSRApp({ render: () => h(RouterView) })
  app.component('VIcon', {
    props: { icon: { type: String, default: '' }, size: { type: [String, Number], default: 24 } },
    setup: (props) => () =>
      h('span', {
        class: ['mdi', props.icon],
        'aria-hidden': 'true',
        style: { fontSize: `${props.size || 24}px` },
      }),
  })
  app.use(router)
  await router.push(path)
  await router.isReady()
  return renderToString(app)
}
