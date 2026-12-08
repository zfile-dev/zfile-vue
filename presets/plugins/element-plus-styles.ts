import { existsSync, readdirSync, readFileSync, statSync } from 'fs'
import { createRequire } from 'module'
import { dirname, join, relative, resolve, sep } from 'path'
import type { Plugin } from 'vite'

const FULL_STYLE_ID = 'element-plus/dist/index.css'
const SOURCE_EXTENSIONS = /\.(?:vue|ts|tsx)$/
const MODULE_EXTENSION = /\.mjs$/
const COMPONENT_MODULE_RE = /[\\/]element-plus[\\/]es[\\/]components[\\/]([^\\/]+)[\\/]/

const toKebab = (name: string) =>
  name
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
    .toLowerCase()

const walk = (dir: string, pattern: RegExp, files: string[] = []) => {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) {
      walk(full, pattern, files)
    } else if (pattern.test(entry)) {
      files.push(full)
    }
  }
  return files
}

const splitTopLevelRules = (css: string) => {
  const rules: string[] = []
  let depth = 0
  let start = 0
  let quote: string | null = null
  for (let index = 0; index < css.length; index++) {
    const char = css[index]
    if (quote) {
      if (char === '\\') {
        index++
      } else if (char === quote) {
        quote = null
      }
      continue
    }
    if (char === '"' || char === "'") {
      quote = char
    } else if (char === '{') {
      depth++
    } else if (char === '}') {
      depth--
      if (depth === 0) {
        rules.push(css.slice(start, index + 1).trim())
        start = index + 1
      }
    } else if (char === ';' && depth === 0) {
      rules.push(css.slice(start, index + 1).trim())
      start = index + 1
    }
  }
  return rules.filter(Boolean)
}

export const ElementPlusUsedStyles = (srcDir: string): Plugin => {
  const require = createRequire(import.meta.url)
  const packageRoot = dirname(require.resolve('element-plus/package.json'))
  const componentsDir = join(packageRoot, 'es/components')
  const themeDir = join(packageRoot, 'theme-chalk')
  const styleClosure = new Map<string, string[]>()
  const moduleDependencies = new Map<string, string[]>()
  let includedFiles = new Set<string>()

  const resolveComponentDir = (kebab: string) => {
    const parts = kebab.split('-')
    while (parts.length) {
      const name = parts.join('-')
      if (existsSync(join(componentsDir, name))) {
        return name
      }
      parts.pop()
    }
    return null
  }

  const collectStyles = (component: string, seen = new Set<string>()): string[] => {
    const cached = styleClosure.get(component)
    if (cached) {
      return cached
    }
    if (seen.has(component)) {
      return []
    }
    seen.add(component)
    const styleEntry = join(componentsDir, component, 'style/css.mjs')
    const files: string[] = []
    if (existsSync(styleEntry)) {
      for (const [, specifier] of readFileSync(styleEntry, 'utf8').matchAll(
        /import\s+['"]([^'"]+)['"]/g
      )) {
        const dependency = specifier.match(/^\.\.\/\.\.\/([^/]+)\/style\/css\.mjs$/)
        if (dependency) {
          files.push(...collectStyles(dependency[1], seen))
        } else if (specifier.startsWith('element-plus/theme-chalk/')) {
          files.push(specifier.slice('element-plus/theme-chalk/'.length))
        }
      }
    }
    styleClosure.set(component, files)
    return files
  }

  const collectModuleDependencies = (component: string) => {
    const cached = moduleDependencies.get(component)
    if (cached) {
      return cached
    }
    const root = join(componentsDir, component)
    const dependencies = new Set<string>()
    for (const file of walk(root, MODULE_EXTENSION)) {
      if (file.startsWith(join(root, 'style') + sep)) {
        continue
      }
      for (const [, specifier] of readFileSync(file, 'utf8').matchAll(
        /from\s+['"](\.[^'"]+)['"]/g
      )) {
        const target = relative(componentsDir, resolve(dirname(file), specifier))
        const name = target.split(sep)[0]
        if (name && name !== component && !name.startsWith('..')) {
          dependencies.add(name)
        }
      }
    }
    const result = [...dependencies]
    moduleDependencies.set(component, result)
    return result
  }

  const expandComponents = (components: Set<string>) => {
    const queue = [...components]
    while (queue.length) {
      for (const dependency of collectModuleDependencies(queue.pop()!)) {
        if (!components.has(dependency)) {
          components.add(dependency)
          queue.push(dependency)
        }
      }
    }
    return components
  }

  const scanUsedComponents = () => {
    const used = new Set<string>()
    for (const file of walk(srcDir, SOURCE_EXTENSIONS)) {
      const code = readFileSync(file, 'utf8')
      const names = [
        ...[...code.matchAll(/<el-([a-z][a-z0-9-]*)/g)].map((match) => match[1]),
        ...[...code.matchAll(/\bEl([A-Z][A-Za-z]+)/g)].map((match) => toKebab(match[1])),
      ]
      for (const name of names) {
        const component = resolveComponentDir(name)
        if (component) {
          used.add(component)
        }
      }
    }
    return used
  }

  const orderStyles = (files: Set<string>) => {
    const order = [
      'base',
      ...[
        ...readFileSync(join(themeDir, 'src/index.scss'), 'utf8').matchAll(
          /@use\s+['"]\.\/([^'"]+?)(?:\.scss)?['"]/g
        ),
      ]
        .map((match) => match[1])
        .filter((name) => name !== 'base'),
    ]
    const rank = (file: string) => {
      const index = order.indexOf(file.replace(/^el-/, '').replace(/\.css$/, ''))
      return index === -1 ? order.length : index
    }
    return [...files].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
  }

  return {
    name: 'zfile-element-plus-used-styles',
    apply: 'build',
    enforce: 'pre',
    buildStart() {
      const usedComponents = scanUsedComponents()
      includedFiles = new Set(['base.css'])
      for (const component of expandComponents(usedComponents)) {
        collectStyles(component).forEach((file) => includedFiles.add(file))
      }
      if (usedComponents.size > 0 && includedFiles.size <= 1) {
        this.error(
          `[element-plus-styles] 扫描到 ${usedComponents.size} 个 Element Plus 组件，但未提取到任何组件样式`
        )
      }
    },
    resolveId(source) {
      if (source === FULL_STYLE_ID) {
        return join(packageRoot, 'dist/index.css')
      }
    },
    load(id) {
      if (id !== join(packageRoot, 'dist/index.css')) {
        return
      }
      const emitted = new Set<string>()
      return orderStyles(includedFiles)
        .flatMap((file) => splitTopLevelRules(readFileSync(join(themeDir, file), 'utf8')))
        .filter((rule) => {
          if (emitted.has(rule)) {
            return false
          }
          emitted.add(rule)
          return true
        })
        .join('\n')
    },
    generateBundle(_, bundle) {
      const missing = new Map<string, string[]>()
      for (const output of Object.values(bundle)) {
        if (output.type !== 'chunk') {
          continue
        }
        for (const [moduleId, info] of Object.entries(output.modules)) {
          const component = moduleId.match(COMPONENT_MODULE_RE)?.[1]
          if (!component || !info.renderedLength) {
            continue
          }
          const absent = collectStyles(component).filter((file) => !includedFiles.has(file))
          if (absent.length) {
            missing.set(component, absent)
          }
        }
      }
      if (missing.size) {
        const detail = [...missing].map(([name, files]) => `${name}: ${files.join(', ')}`)
        this.error(
          `[element-plus-styles] 以下组件已打包但样式未纳入（来源扫描范围：${relative(process.cwd(), srcDir)}）：${detail.join('；')}`
        )
      }
    },
  }
}
