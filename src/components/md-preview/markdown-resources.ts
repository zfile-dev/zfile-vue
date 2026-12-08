import DOMPurify from 'dompurify'
import type { MarkdownResourceContext } from '~/types/markdown'

export const resolveMarkdownPath = (reference: string, filePath: string) => {
  const value = reference.trim()
  if (!value || value.startsWith('#') || value.startsWith('//') || /^[a-z][\w+.-]*:/i.test(value)) {
    return null
  }
  const hashIndex = value.indexOf('#')
  const fragment = hashIndex < 0 ? '' : value.slice(hashIndex)
  const pathname = value.split(/[?#]/, 1)[0]!
  const parts = pathname.startsWith('/') ? [] : filePath.split('/').slice(0, -1).filter(Boolean)
  for (const encoded of pathname.split('/')) {
    const segment = decodeURIComponent(encoded)
    if (/[\\/\p{Cc}]/u.test(segment)) throw new Error('资源路径包含非法字符')
    if (!segment || segment === '.') continue
    if (segment === '..') {
      if (!parts.length) throw new Error('资源路径超出可访问根目录')
      parts.pop()
    } else {
      parts.push(segment)
    }
  }
  return { path: pathname ? '/' + parts.join('/') : filePath, fragment }
}

export const rewriteSrcset = (srcset: string, rewrite: (url: string) => string | null) => {
  const candidates: string[] = []
  let remaining = srcset.trim()
  while (remaining) {
    remaining = remaining.replace(/^[\s,]+/, '')
    const match = /^\S+/.exec(remaining)
    if (!match) break
    let url = match[0]
    remaining = remaining.slice(url.length)
    let descriptor = ''
    if (url.endsWith(',')) {
      url = url.replace(/,+$/, '')
    } else {
      const comma = remaining.indexOf(',')
      descriptor = (comma < 0 ? remaining : remaining.slice(0, comma)).trim()
      remaining = comma < 0 ? '' : remaining.slice(comma + 1)
    }
    const resolved = rewrite(url)
    if (resolved) candidates.push(descriptor ? `${resolved} ${descriptor}` : resolved)
  }
  return candidates.join(', ')
}

export const createMarkdownResourceRenderer = (
  context: MarkdownResourceContext,
  onResolved: () => void,
  onError: (path: string, error: unknown) => void
) => {
  const urls = new Map<string, string | null>()
  const failed = new Set<string>()
  let disposed = false

  const fail = (path: string, error: unknown) => {
    if (disposed || failed.has(path)) return
    failed.add(path)
    onError(path, error)
  }

  const rewrite = (reference: string): string | null => {
    try {
      const target = resolveMarkdownPath(reference, context.filePath)
      if (!target) return reference
      if (!urls.has(target.path)) {
        urls.set(target.path, null)
        Promise.resolve()
          .then(() => (disposed ? null : context.loadUrl(target.path)))
          .then((url) => {
            if (disposed) return
            if (!url || !/^https?:\/\//i.test(url)) throw new Error('未取得可访问的资源地址')
            urls.set(target.path, url)
            onResolved()
          })
          .catch((error: unknown) => fail(target.path, error))
      }
      const url = urls.get(target.path)
      return url ? url.split('#', 1)[0] + target.fragment : null
    } catch (error) {
      fail(reference, error)
      return null
    }
  }

  return {
    sanitize(html: string) {
      const template = document.createElement('template')
      template.innerHTML = DOMPurify.sanitize(html, { ADD_ATTR: ['target'] })
      for (const element of Array.from(
        template.content.querySelectorAll('[src], [href], [xlink\\:href], [poster], [srcset]')
      )) {
        for (const attribute of ['src', 'href', 'xlink:href', 'poster', 'srcset']) {
          const value = element.getAttribute(attribute)
          if (value === null) continue
          const resolved = attribute === 'srcset' ? rewriteSrcset(value, rewrite) : rewrite(value)
          if (resolved) element.setAttribute(attribute, resolved)
          else element.removeAttribute(attribute)
        }
      }
      return DOMPurify.sanitize(template.innerHTML, { ADD_ATTR: ['target'] })
    },
    dispose() {
      disposed = true
    },
  }
}
