import fs from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'
import { babelParse, parse } from 'vue/compiler-sfc'

const VIRTUAL_ID = 'virtual:admin-search-index'
const RESOLVED_ID = `\0${VIRTUAL_ID}`

const ELEMENT = 1
const TEXT = 2
const INTERPOLATION = 5
const ATTRIBUTE = 6
const DIRECTIVE = 7
const COMPONENT = 1

const SKIP_TAGS = new Set([
  'ZDialog',
  'ZDrawer',
  'el-dialog',
  'el-drawer',
  'el-popover',
  'el-popconfirm',
  'el-dropdown',
  'AdminPageHeader',
  'AdminSearchForm',
  'AdminTableFilterBar',
  'AdminSettingSkeleton',
  'ZEmptyState',
])
const SECTION_TAGS = new Set(['AdminSettingSection', 'AdminSettingGroup', 'AdminDashboardSection'])
const HEADING_TAGS = new Set(['h2', 'h3', 'h4'])
const EXCLUDED_COMPONENT_DIRS = ['shared', 'layout']
const SOURCE_ROOTS = ['src', 'src/pro']
const EXTENSION_SLOT_TAGS = new Set(['ExtensionSlot', 'extension-slot'])
const EXTENSION_CONTRIBUTION_PREFIX = 'contribution:'
const MAX_TITLE_LENGTH = 40
const MAX_KEYWORD_LENGTH = 120

type EntryType = 'tab' | 'section' | 'field'

interface AdminSearchIndexEntry {
  type: EntryType
  title: string
  tab?: string
  context?: string
  keywords?: string[]
  anchors?: string[]
}

interface TemplateProp {
  type: number
  name: string
  value?: { content: string }
  arg?: { content?: string }
  exp?: { content?: string }
}

interface TemplateNode {
  type: number
  tag?: string
  tagType?: number
  content?: string
  props?: TemplateProp[]
  children?: TemplateNode[]
}

interface PageTab {
  label: string
  keywords?: string[]
}

interface ParsedFile {
  template: TemplateNode[]
  components: Map<string, string>
  tabs: Map<string, PageTab>
  activeTabVar?: string
}

interface WalkContext {
  tab?: string
  section?: string
  explicitField?: boolean
  conditional?: boolean
  anchors?: string[]
}

const CONDITIONAL_DIRECTIVES = new Set(['if', 'else-if', 'else', 'show'])

const isConditionalNode = (node: TemplateNode) =>
  !!node.props?.some((prop) => prop.type === DIRECTIVE && CONDITIONAL_DIRECTIVES.has(prop.name))

const hasDescendantTag = (node: TemplateNode, tag: string): boolean =>
  !!node.children?.some(
    (child) => child.type === ELEMENT && (child.tag === tag || hasDescendantTag(child, tag))
  )

interface ScriptNode {
  type: string
  [key: string]: any
}

const toPosix = (value: string) => value.split(path.sep).join('/')

const toPascalCase = (tag: string) =>
  tag.includes('-') ? tag.replace(/(^|-)(\w)/g, (_match, _dash, char) => char.toUpperCase()) : tag

const normalizeLabel = (value: string) => {
  const text = value
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\*\s*/, '')
    .replace(/\s*[:：]$/, '')
  return text && text.length <= MAX_TITLE_LENGTH ? text : null
}

const listFiles = (dir: string, suffix: string): string[] => {
  if (!fs.existsSync(dir)) return []
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) return listFiles(fullPath, suffix)
    return entry.name.endsWith(suffix) ? [fullPath] : []
  })
}

const listVueFiles = (dir: string) => listFiles(dir, '.vue')

const isInside = (dir: string, file: string) => !toPosix(path.relative(dir, file)).startsWith('..')

const getStaticAttr = (node: TemplateNode, name: string) =>
  node.props?.find((prop) => prop.type === ATTRIBUTE && prop.name === name)?.value?.content

const getDirective = (node: TemplateNode, name: string) =>
  node.props?.find((prop) => prop.type === DIRECTIVE && prop.name === name)

const getSlotTemplate = (node: TemplateNode, name: string) =>
  node.children?.find(
    (child) => child.type === ELEMENT && getDirective(child, 'slot')?.arg?.content === name
  )

const readStaticText = (node: TemplateNode): string | null => {
  let text = ''
  for (const child of node.children || []) {
    if (child.type === INTERPOLATION) return null
    if (child.type === TEXT) text += child.content || ''
    if (child.type === ELEMENT && child.tagType !== COMPONENT) {
      const inner = readStaticText(child)
      if (inner === null) return null
      text += inner
    }
  }
  return text
}

const getStaticText = (node?: TemplateNode) => {
  if (!node) return null
  const text = readStaticText(node)
  return text === null ? null : normalizeLabel(text)
}

const getSlotLabel = (slot?: TemplateNode) => {
  const text = getStaticText(slot)
  if (text || !slot) return text
  const components = (slot.children || []).filter((child) => child.type === ELEMENT)
  const title = components.length === 1 ? getStaticAttr(components[0], 'title') : undefined
  return normalizeLabel(title || '')
}

const NON_CONTROL_TAGS = new Set([
  'button',
  'el-button',
  'el-tooltip',
  'el-popover',
  'el-dropdown',
  'el-dropdown-item',
  'el-tag',
  'el-link',
])

const isControlTag = (tag: string) =>
  !NON_CONTROL_TAGS.has(tag) &&
  (['input', 'textarea', 'select'].includes(tag) ||
    tag.startsWith('el-') ||
    /(Input|Editor|Segment|Select)$/.test(tag))

const collectControlLabels = (node: TemplateNode, labels: string[] = []) => {
  for (const child of node.children || []) {
    if (child.type !== ELEMENT) continue
    const label =
      child.tag && isControlTag(child.tag) ? getStaticAttr(child, 'aria-label')?.trim() : undefined
    if (label && !labels.includes(label)) labels.push(label)
    collectControlLabels(child, labels)
  }
  return labels
}

const getKeyword = (node: TemplateNode, name: string) => {
  const slot = getSlotTemplate(node, name)
  const raw = getStaticAttr(node, name) ?? (slot ? readStaticText(slot) : null)
  const text = raw?.replace(/\s+/g, ' ').trim()
  return text && text.length <= MAX_KEYWORD_LENGTH ? [text] : undefined
}

const readStringArray = (node: ScriptNode) =>
  (node.elements as ScriptNode[])
    .filter((element) => element?.type === 'StringLiteral')
    .map((element) => element.value as string)

const readTabs = (node: ScriptNode | undefined) => {
  const tabs = new Map<string, PageTab>()
  if (node?.type !== 'ArrayExpression') return tabs
  for (const element of node.elements as ScriptNode[]) {
    if (element?.type !== 'ObjectExpression') continue
    const values: Record<string, string> = {}
    let keywords: string[] | undefined
    for (const property of element.properties as ScriptNode[]) {
      if (property.type !== 'ObjectProperty') continue
      const key = property.key.name ?? property.key.value
      if (property.value.type === 'StringLiteral') values[key] = property.value.value
      else if (key === 'keywords' && property.value.type === 'ArrayExpression') {
        keywords = readStringArray(property.value)
      }
    }
    if (values.name) {
      tabs.set(values.name, {
        label: values.label || '',
        keywords: keywords?.length ? keywords : undefined,
      })
    }
  }
  return tabs
}

const createAdminSearchIndexBuilder = (root: string) => {
  const srcDir = path.resolve(root, 'src')
  const pagesDirs = SOURCE_ROOTS.map((dir) => path.resolve(root, dir, 'pages/admin'))
  const componentsDirs = SOURCE_ROOTS.map((dir) => path.resolve(root, dir, 'components/admin'))
  const parsedFiles = new Map<string, ParsedFile>()

  const isIndexedComponent = (file: string) => {
    if (pagesDirs.some((dir) => isInside(dir, file))) return true
    const componentsDir = componentsDirs.find((dir) => isInside(dir, file))
    if (!componentsDir) return false
    const relativeToComponents = toPosix(path.relative(componentsDir, file))
    return !EXCLUDED_COMPONENT_DIRS.includes(relativeToComponents.split('/')[0])
  }

  const globalComponents = new Map(
    listVueFiles(path.join(srcDir, 'components/admin')).map((file) => [
      path.basename(file, '.vue'),
      file,
    ])
  )

  const resolveImport = (source: string, importer: string) => {
    if (!source.endsWith('.vue')) return undefined
    if (source.startsWith('~/')) return path.join(srcDir, source.slice(2))
    if (source.startsWith('.')) return path.resolve(path.dirname(importer), source)
    return undefined
  }

  const readAsyncImport = (node: ScriptNode | undefined, importer: string) => {
    if (node?.type !== 'CallExpression' || node.callee.name !== 'defineAsyncComponent') return
    const loader = node.arguments[0]
    const call = loader?.type === 'ArrowFunctionExpression' ? loader.body : undefined
    if (call?.type !== 'CallExpression' || call.callee.type !== 'Import') return
    const source = call.arguments[0]
    return source?.type === 'StringLiteral' ? resolveImport(source.value, importer) : undefined
  }

  const readSlotRegistrations = (file: string, slots: Map<string, string[]>) => {
    const program = babelParse(fs.readFileSync(file, 'utf8'), {
      sourceType: 'module',
      plugins: ['typescript'],
    }).program as unknown as ScriptNode
    const components = new Map<string, string>()
    for (const statement of program.body as ScriptNode[]) {
      if (statement.type === 'ImportDeclaration') {
        const resolved = resolveImport(statement.source.value, file)
        const specifier = (statement.specifiers as ScriptNode[]).find(
          (item) => item.type === 'ImportDefaultSpecifier'
        )
        if (resolved && specifier) components.set(specifier.local.name, resolved)
      } else if (statement.type === 'VariableDeclaration') {
        for (const declarator of statement.declarations as ScriptNode[]) {
          const resolved = readAsyncImport(declarator.init, file)
          if (resolved && declarator.id.type === 'Identifier') {
            components.set(declarator.id.name, resolved)
          }
        }
      } else if (statement.type === 'ExpressionStatement') {
        const call = statement.expression
        if (call.type !== 'CallExpression') continue
        const [name, ...args] = call.arguments as ScriptNode[]
        if (name?.type !== 'StringLiteral') continue
        const resolveComponentArg = (component: ScriptNode | undefined) =>
          component?.type === 'Identifier'
            ? components.get(component.name)
            : readAsyncImport(component, file)
        const add = (key: string, resolved: string | undefined) => {
          if (resolved) slots.set(key, [...(slots.get(key) ?? []), resolved])
        }
        if (call.callee.name === 'registerSlotComponent') {
          add(name.value, resolveComponentArg(args[0]))
        } else if (call.callee.name === 'contributeExtension') {
          for (const item of args) {
            if (item.type !== 'ObjectExpression') continue
            const component = (item.properties as ScriptNode[]).find(
              (property) => property.type === 'ObjectProperty' && property.key.name === 'component'
            )
            add(
              `${EXTENSION_CONTRIBUTION_PREFIX}${name.value}`,
              resolveComponentArg(component?.value)
            )
          }
        }
      }
    }
  }

  const slotComponents = new Map<string, string[]>()
  for (const file of listFiles(path.join(srcDir, 'pro'), '.register.ts').sort()) {
    readSlotRegistrations(file, slotComponents)
  }

  const parseScript = (content: string, lang: string, file: string, parsed: ParsedFile) => {
    const program = babelParse(content, {
      sourceType: 'module',
      plugins: lang.endsWith('x') ? ['typescript', 'jsx'] : ['typescript'],
    }).program as unknown as ScriptNode
    const arrays = new Map<string, ScriptNode>()
    let routeTabVar: string | undefined

    for (const statement of program.body as ScriptNode[]) {
      if (statement.type === 'ImportDeclaration') {
        const resolved = resolveImport(statement.source.value, file)
        const specifier = (statement.specifiers as ScriptNode[]).find(
          (item) => item.type === 'ImportDefaultSpecifier'
        )
        if (resolved && specifier) parsed.components.set(specifier.local.name, resolved)
        continue
      }
      if (statement.type !== 'VariableDeclaration') continue
      for (const declarator of statement.declarations as ScriptNode[]) {
        if (declarator.id.type === 'Identifier' && declarator.init?.type === 'ArrayExpression') {
          arrays.set(declarator.id.name, declarator.init)
        }
        const call = declarator.init
        if (
          declarator.id.type !== 'ObjectPattern' ||
          call?.type !== 'CallExpression' ||
          call.callee.name !== 'useAdminRouteTab' ||
          call.arguments[0]?.type !== 'Identifier'
        ) {
          continue
        }
        routeTabVar = call.arguments[0].name
        const activeTab = (declarator.id.properties as ScriptNode[]).find(
          (property) => property.key?.name === 'activeTab'
        )
        parsed.activeTabVar = activeTab?.value?.name ?? 'activeTab'
      }
    }

    if (routeTabVar) parsed.tabs = readTabs(arrays.get(routeTabVar))
  }

  const parseFile = (file: string) => {
    const cached = parsedFiles.get(file)
    if (cached) return cached

    const parsed: ParsedFile = { template: [], components: new Map(), tabs: new Map() }
    parsedFiles.set(file, parsed)
    if (!fs.existsSync(file)) return parsed

    try {
      const { descriptor } = parse(fs.readFileSync(file, 'utf8'), { filename: file })
      parsed.template = (descriptor.template?.ast?.children || []) as unknown as TemplateNode[]
      for (const block of [descriptor.script, descriptor.scriptSetup]) {
        if (block?.content) parseScript(block.content, block.lang || 'js', file, parsed)
      }
    } catch (error) {
      console.warn(`[admin-search-index] 跳过无法解析的文件 ${file}:`, (error as Error).message)
    }
    return parsed
  }

  const resolveComponents = (node: TemplateNode, parsed: ParsedFile) => {
    const contribution = getStaticAttr(node, 'data-admin-search-extension')
    if (contribution || EXTENSION_SLOT_TAGS.has(node.tag!)) {
      const key = contribution
        ? `${EXTENSION_CONTRIBUTION_PREFIX}${contribution}`
        : (getStaticAttr(node, 'name') ?? '')
      return (slotComponents.get(key) ?? []).filter(isIndexedComponent)
    }
    const name = toPascalCase(node.tag!)
    const file = parsed.components.get(name) ?? globalComponents.get(name)
    return file && isIndexedComponent(file) ? [file] : []
  }

  const resolveTab = (node: TemplateNode, page: ParsedFile) => {
    if (!page.tabs.size) return undefined

    const slotName = getDirective(node, 'slot')?.arg?.content
    if (slotName?.startsWith('tab-') && page.tabs.has(slotName.slice(4))) return slotName.slice(4)

    if (node.tag === 'el-tab-pane') {
      const name = getStaticAttr(node, 'name')
      if (name && page.tabs.has(name)) return name
    }

    const activeTabVar = page.activeTabVar
    if (!activeTabVar) return undefined
    for (const directive of ['if', 'else-if', 'show']) {
      const expression = getDirective(node, directive)?.exp?.content
      if (!expression) continue
      const pattern = new RegExp(
        `\\b${activeTabVar}\\s*===?\\s*['"]([\\w-]+)['"]|['"]([\\w-]+)['"]\\s*===?\\s*${activeTabVar}\\b`
      )
      const match = expression.match(pattern)
      const name = match?.[1] ?? match?.[2]
      if (name && page.tabs.has(name)) return name
    }
    return undefined
  }

  const collectTabLabels = (nodes: TemplateNode[], page: ParsedFile) => {
    for (const node of nodes) {
      if (node.type !== ELEMENT) continue
      if (node.tag === 'el-tab-pane') {
        const name = getStaticAttr(node, 'name')
        const label = getStaticAttr(node, 'label') ?? getStaticText(getSlotTemplate(node, 'label'))
        const tab = name ? page.tabs.get(name) : undefined
        if (tab && label && !tab.label) tab.label = label
      }
      collectTabLabels(node.children || [], page)
    }
  }

  const buildPageEntries = (pageFile: string) => {
    const page = parseFile(pageFile)
    const entries: AdminSearchIndexEntry[] = []
    const seen = new Set<string>()
    const lastFieldByLevel = new Map<string, string>()
    const levelKey = (tab?: string, section?: string, anchors?: string[]) =>
      JSON.stringify([tab, section, anchors || []])
    collectTabLabels(page.template, page)

    const add = (entry: AdminSearchIndexEntry) => {
      const key = [entry.type, entry.tab, entry.context, entry.title].join('|')
      if (seen.has(key)) return
      seen.add(key)
      entries.push(Object.fromEntries(Object.entries(entry).filter(([, value]) => value)) as any)
    }

    page.tabs.forEach(({ label, keywords }, name) => {
      if (label) add({ type: 'tab', title: label, tab: name, keywords })
    })

    const walk = (
      nodes: TemplateNode[],
      context: WalkContext,
      parsed: ParsedFile,
      stack: Set<string>
    ) => {
      let chainTabs: string[] = []
      for (const node of nodes) {
        if (node.type !== ELEMENT || !node.tag || SKIP_TAGS.has(node.tag)) continue

        if (getDirective(node, 'if')) chainTabs = []
        let nodeTab = resolveTab(node, page)
        if (!nodeTab && getDirective(node, 'else') && chainTabs.length) {
          const remaining = [...page.tabs.keys()].filter((name) => !chainTabs.includes(name))
          if (remaining.length === 1) nodeTab = remaining[0]
        }
        if (nodeTab && (getDirective(node, 'if') || getDirective(node, 'else-if'))) {
          chainTabs.push(nodeTab)
        }

        const next: WalkContext = { ...context, tab: nodeTab ?? context.tab }
        if (!nodeTab && isConditionalNode(node)) {
          const nearest =
            lastFieldByLevel.get(levelKey(next.tab, context.section, context.anchors)) ??
            context.section
          const explicitAnchor = normalizeLabel(
            getStaticAttr(node, 'data-admin-search-anchor') || ''
          )
          const anchors = [
            ...new Set(
              [explicitAnchor, nearest, ...(context.anchors || [])].filter(
                (anchor): anchor is string => !!anchor
              )
            ),
          ]
          if (anchors.length) {
            next.conditional = true
            next.anchors = anchors
          }
        }
        const tabLabel = next.tab ? page.tabs.get(next.tab)?.label : undefined
        const parentContext = next.section ?? tabLabel
        const explicitField = normalizeLabel(getStaticAttr(node, 'data-admin-search-field') || '')
        const extraKeywords = (getStaticAttr(node, 'data-admin-search-keywords') || '')
          .split(/\s+/)
          .filter(Boolean)
        const addField = (
          title: string | null | undefined,
          keywords?: string[],
          explicit = false
        ) => {
          if (!title || title === next.section || title === tabLabel) return
          if (next.explicitField && !explicit) return
          const merged = [
            ...new Set([...(keywords || []), ...extraKeywords, ...collectControlLabels(node)]),
          ].filter((keyword) => keyword !== title)
          add({
            type: 'field',
            title,
            tab: next.tab,
            context: parentContext,
            keywords: merged.length ? merged : undefined,
            anchors: next.conditional ? next.anchors : undefined,
          })
          lastFieldByLevel.set(levelKey(next.tab, next.section, next.anchors), title)
        }

        if (explicitField) {
          addField(explicitField, getKeyword(node, 'description'), true)
          next.explicitField = true
        }

        if (SECTION_TAGS.has(node.tag)) {
          const title =
            normalizeLabel(getStaticAttr(node, 'title') || '') ??
            getStaticText(getSlotTemplate(node, 'title'))
          if (title) {
            const keywords = [...(getKeyword(node, 'description') || []), ...extraKeywords]
            add({
              type: 'section',
              title,
              tab: next.tab,
              context: parentContext,
              keywords: keywords.length ? keywords : undefined,
              anchors: next.conditional ? next.anchors : undefined,
            })
            next.section = title
          }
        } else if (node.tag === 'el-form-item') {
          addField(
            normalizeLabel(getStaticAttr(node, 'label') || '') ??
              getSlotLabel(getSlotTemplate(node, 'label'))
          )
        } else if (node.tag === 'AdminSettingRow') {
          addField(
            normalizeLabel(getStaticAttr(node, 'title') || '') ??
              getStaticText(getSlotTemplate(node, 'title')),
            getKeyword(node, 'description')
          )
        } else if (node.tag === 'AdminSettingField') {
          addField(
            normalizeLabel(getStaticAttr(node, 'label') || '') ??
              getStaticText(getSlotTemplate(node, 'label')),
            getKeyword(node, 'hint')
          )
        } else if (node.tag === 'AdminStatusCard') {
          const title = normalizeLabel(getStaticAttr(node, 'title') || '')
          const action = getSlotTemplate(node, 'action')
          const toggleable = !!action && hasDescendantTag(action, 'el-switch')
          addField(title, title && toggleable ? [`启用${title}`, `关闭${title}`] : undefined)
        } else if (node.tag === 'ZSettingItem') {
          addField(getStaticText(getSlotTemplate(node, 'title')), getKeyword(node, 'description'))
        } else if (node.tag === 'label' || HEADING_TAGS.has(node.tag)) {
          addField(getStaticText(node))
        }

        for (const componentFile of resolveComponents(node, parsed)) {
          if (stack.has(componentFile)) continue
          const child = parseFile(componentFile)
          walk(child.template, next, child, new Set([...stack, componentFile]))
        }

        walk(node.children || [], next, parsed, stack)
      }
    }

    walk(page.template, {}, page, new Set([pageFile]))
    return entries
  }

  const isRouteFile = (relative: string) =>
    relative
      .split('/')
      .every(
        (segment) => segment !== 'components' && !segment.startsWith('_') && !segment.includes('[')
      )

  const routeFiles = pagesDirs
    .flatMap((dir) =>
      listVueFiles(dir).map((file) => ({
        file,
        relative: toPosix(path.relative(dir, file)).replace(/\.vue$/, ''),
      }))
    )
    .filter(({ relative }) => isRouteFile(relative))
    .sort((a, b) => (a.relative < b.relative ? -1 : a.relative > b.relative ? 1 : 0))

  return () => {
    parsedFiles.clear()
    const index: Record<string, AdminSearchIndexEntry[]> = {}
    for (const { file, relative } of routeFiles) {
      const entries = buildPageEntries(file)
      if (entries.length) index[`/admin/${relative}`.replace(/\/index$/, '')] = entries
    }
    return { index, files: [...parsedFiles.keys()] }
  }
}

export const AdminSearchIndex = (): Plugin => {
  let root = process.cwd()
  let watchDirs: string[] = []
  let proDir = ''

  return {
    name: 'zfile-admin-search-index',
    configResolved(config) {
      root = config.root
      proDir = `${path.resolve(root, 'src/pro')}${path.sep}`
      watchDirs = SOURCE_ROOTS.flatMap((dir) => [
        `${path.resolve(root, dir, 'pages/admin')}${path.sep}`,
        `${path.resolve(root, dir, 'components/admin')}${path.sep}`,
      ])
    },
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined
    },
    load(id) {
      if (id !== RESOLVED_ID) return undefined
      const { index, files } = createAdminSearchIndexBuilder(root)()
      files.filter((file) => fs.existsSync(file)).forEach((file) => this.addWatchFile(file))
      return `export default ${JSON.stringify(index)}`
    },
    hotUpdate({ file, modules }) {
      if (this.environment.name !== 'client') return
      const isTemplate = file.endsWith('.vue') && watchDirs.some((dir) => file.startsWith(dir))
      const isRegistration = file.endsWith('.register.ts') && file.startsWith(proDir)
      if (!isTemplate && !isRegistration) return
      const indexModule = this.environment.moduleGraph.getModuleById(RESOLVED_ID)
      if (!indexModule) return
      this.environment.moduleGraph.invalidateModule(indexModule)
      return [...modules, indexModule]
    },
  }
}

export const buildAdminSearchIndex = (root: string) => createAdminSearchIndexBuilder(root)().index
