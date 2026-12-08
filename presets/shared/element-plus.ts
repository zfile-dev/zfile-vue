import { existsSync, readFileSync } from 'fs'
import { createRequire } from 'module'
import { dirname, join } from 'path'

const componentsDir = join(
  dirname(createRequire(import.meta.url).resolve('element-plus/package.json')),
  'es/components'
)
const exportCache = new Map<string, Set<string>>()

const readComponentExports = (dir: string) => {
  const cached = exportCache.get(dir)
  if (cached) return cached
  const exports = new Set<string>()
  const entry = join(componentsDir, dir, 'index.mjs')
  if (existsSync(entry)) {
    for (const [, list] of readFileSync(entry, 'utf8').matchAll(/export\s*\{([^}]*)\}/g)) {
      list.split(',').forEach((item) =>
        exports.add(
          item
            .trim()
            .split(/\s+as\s+/)
            .pop()!
        )
      )
    }
  }
  exportCache.set(dir, exports)
  return exports
}

export const resolveElementPlusComponentModule = (name: string) => {
  const parts = name
    .replace(/^(?:El|v)(?=[A-Z])/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
    .split('-')
  while (parts.length) {
    const dir = parts.join('-')
    if (readComponentExports(dir).has(name)) {
      return `element-plus/es/components/${dir}/index.mjs`
    }
    parts.pop()
  }
  return null
}
