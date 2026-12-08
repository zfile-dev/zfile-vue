import type { Plugin } from 'vite'
import { resolveElementPlusComponentModule } from '../shared/element-plus.ts'

const BARREL_IMPORT_RE = /import\s*\{([^}]*)\}\s*from\s*(['"])element-plus\2;?/g
const SOURCE_RE = /[\\/]src[\\/].+\.(?:vue|ts|tsx)$/

const rewriteImport = (statement: string, specifiers: string) => {
  const direct = new Map<string, string[]>()
  const barrel: string[] = []
  for (const raw of specifiers.split(',')) {
    const specifier = raw.trim()
    if (!specifier) continue
    const imported = specifier.split(/\s+as\s+/)[0]
    const module = specifier.startsWith('type ')
      ? null
      : resolveElementPlusComponentModule(imported)
    if (module) {
      direct.set(module, [...(direct.get(module) ?? []), specifier])
    } else {
      barrel.push(specifier)
    }
  }
  if (!direct.size) return statement
  const lines = [...direct].map(
    ([module, names]) => `import { ${names.join(', ')} } from '${module}'`
  )
  if (barrel.length) {
    const typeOnly = barrel.every((specifier) => specifier.startsWith('type '))
    lines.push(
      typeOnly
        ? `import type { ${barrel.map((specifier) => specifier.slice(5)).join(', ')} } from 'element-plus'`
        : `import { ${barrel.join(', ')} } from 'element-plus'`
    )
  }
  return lines.join('\n')
}

export const ElementPlusDirectImports = (): Plugin => ({
  name: 'zfile-element-plus-direct-imports',
  apply: 'build',
  enforce: 'pre',
  transform(code, id) {
    if (!SOURCE_RE.test(id) || !code.includes('element-plus')) return
    let changed = false
    const next = code.replace(BARREL_IMPORT_RE, (statement, specifiers: string) => {
      const rewritten = rewriteImport(statement, specifiers)
      changed ||= rewritten !== statement
      return rewritten
    })
    return changed ? { code: next, map: null } : undefined
  },
})
