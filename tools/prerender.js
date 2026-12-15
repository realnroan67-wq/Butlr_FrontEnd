import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'vite'
import { publicPages, siteOrigin, socialImage } from '../src/constants/publicContent.js'

const root = process.cwd()
await build({ build: { ssr: 'src/entry-public.js', outDir: 'dist-ssr' } })
const { render } = await import(pathToFileURL(resolve(root, 'dist-ssr/entry-public.js')).href)
const template = await readFile(resolve(root, 'dist/index.html'), 'utf8')
const escape = (value) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
for (const [path, page] of Object.entries(publicPages)) {
  const metadata = `<title>${escape(page.title)}</title>
    <meta name="description" content="${escape(page.description)}" />
    <meta name="robots" content="${page.index ? 'index, follow' : 'noindex, nofollow'}" />
    <link rel="canonical" href="${siteOrigin}${path}" />
    <meta property="og:type" content="website" /><meta property="og:site_name" content="BUTLR" />
    <meta property="og:title" content="${escape(page.title)}" /><meta property="og:description" content="${escape(page.description)}" />
    <meta property="og:url" content="${siteOrigin}${path}" /><meta property="og:image" content="${socialImage}" />
    <meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta property="og:image:alt" content="BUTLR — Your personal digital butler. Consider it done." />
    <meta name="twitter:card" content="summary_large_image" /><meta name="twitter:title" content="${escape(page.title)}" /><meta name="twitter:description" content="${escape(page.description)}" /><meta name="twitter:image" content="${socialImage}" />`
  const html = template
    .replace(/<!-- route-meta:start -->[\s\S]*?<!-- route-meta:end -->/, metadata)
    .replace('<div id="app"></div>', `<div id="app">${await render(path)}</div>`)
  const directory = resolve(root, 'dist', path.slice(1))
  await mkdir(directory, { recursive: true })
  await writeFile(resolve(directory, 'index.html'), html)
}
console.log('Prerendered four public pages without authenticated API requests.')
