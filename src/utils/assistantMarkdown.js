// SECURITY: This parser returns text and allowlisted block types, never HTML or link destinations.
export function assistantBlocks(content) {
  const result = []
  for (const section of String(content)
    .split(/(```[\s\S]*?```)/g)
    .filter(Boolean)) {
    if (section.startsWith('```')) {
      result.push({ type: 'code', text: section.replace(/^```[^\n]*\n?/, '').replace(/```$/, '') })
      continue
    }
    let paragraph = [],
      list = null
    const flush = () => {
      if (paragraph.length) result.push({ type: 'paragraph', text: paragraph.join('\n') })
      if (list) result.push(list)
      paragraph = []
      list = null
    }
    for (const line of section.split(/\r?\n/)) {
      const item = line.match(/^\s*(?:([-*+])|\d+[.)])\s+(.+)$/)
      const heading = line.match(/^#{1,3}\s+(.+)$/)
      if (!line.trim()) flush()
      else if (heading) {
        flush()
        result.push({ type: 'heading', text: heading[1] })
      } else if (item) {
        const type = item[1] ? 'ul' : 'ol'
        if (paragraph.length || (list && list.type !== type)) flush()
        list ||= { type, items: [] }
        list.items.push(item[2])
      } else {
        if (list) flush()
        paragraph.push(line)
      }
    }
    flush()
  }
  return result
}

export function assistantInline(text) {
  return text
    .split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
    .filter(Boolean)
    .map((value) => ({
      tag: value.startsWith('**') ? 'strong' : value.startsWith('`') ? 'code' : 'span',
      text: value.startsWith('**')
        ? value.slice(2, -2)
        : value.startsWith('`')
          ? value.slice(1, -1)
          : value,
    }))
}
