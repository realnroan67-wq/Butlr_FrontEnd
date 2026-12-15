import { publicPages, siteOrigin, socialImage } from '../constants/publicContent'
function meta(attribute, key, value) {
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`)
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attribute, key)
    document.head.append(element)
  }
  element.setAttribute('content', value)
}
export function applyPageMetadata(to) {
  const page = publicPages[to.path]
  const title = page?.title || `${to.meta.title ?? 'Workspace'} · BUTLR`
  const description = page?.description || 'Your personal BUTLR workspace.'
  document.title = title
  meta('name', 'description', description)
  meta('name', 'robots', page?.index ? 'index, follow' : 'noindex, nofollow')
  for (const [key, value] of Object.entries({
    title,
    description,
    type: 'website',
    url: siteOrigin + to.path,
    image: socialImage,
    site_name: 'BUTLR',
    'image:width': '1200',
    'image:height': '630',
    'image:alt': 'BUTLR — Your personal digital butler. Consider it done.',
  }))
    meta('property', `og:${key}`, value)
  meta('name', 'twitter:card', 'summary_large_image')
  meta('name', 'twitter:title', title)
  meta('name', 'twitter:description', description)
  meta('name', 'twitter:image', socialImage)
  let canonical = document.head.querySelector('link[rel="canonical"]')
  if (!canonical) {
    canonical = document.createElement('link')
    canonical.rel = 'canonical'
    document.head.append(canonical)
  }
  // Never include recovery/verification credentials or query strings in canonical metadata.
  canonical.href = siteOrigin + to.path
}
