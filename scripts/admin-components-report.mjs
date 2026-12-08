import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const srcRoot = path.join(projectRoot, 'src')
const checkOnly = process.argv.includes('--check')

const toProjectPath = (file) => path.relative(projectRoot, file).split(path.sep).join('/')
const toPascalCase = (name) =>
  name
    .split(/[-_.]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
const toKebabCase = (name) =>
  name
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
    .replace(/[_\s]+/g, '-')
    .toLowerCase()
const componentNameOf = (file) => toPascalCase(path.basename(file, '.vue'))
const isPascalCase = (name) => /^[A-Z][A-Za-z0-9]*$/.test(name)
const nativeTags = new Set(
  'html,body,base,head,link,meta,style,title,address,article,aside,footer,header,h1,h2,h3,h4,h5,h6,nav,section,div,dd,dl,dt,figcaption,figure,picture,hr,img,li,main,ol,p,pre,ul,a,b,abbr,bdi,bdo,br,cite,code,data,dfn,em,i,kbd,mark,q,rp,rt,ruby,s,samp,small,span,strong,sub,sup,time,u,var,wbr,area,audio,map,track,video,embed,object,param,source,canvas,script,noscript,del,ins,caption,col,colgroup,table,thead,tbody,td,th,tr,button,datalist,fieldset,form,input,label,legend,meter,optgroup,option,output,progress,select,textarea,details,dialog,menu,summary,template,blockquote,iframe,tfoot,slot'.split(
    ','
  )
)

function walkFiles(directory) {
  const files = []
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name)
    if (entry.isDirectory()) files.push(...walkFiles(fullPath))
    else files.push(fullPath)
  }
  return files
}

const allSourceFiles = walkFiles(srcRoot).filter((file) => /\.(vue|ts)$/.test(file))
const allVueFiles = allSourceFiles.filter((file) => file.endsWith('.vue'))
const componentFiles = allVueFiles.filter((file) =>
  /^src\/(?:pro\/)?components\//.test(toProjectPath(file))
)
const fileContents = new Map()

function readFile(file) {
  if (!fileContents.has(file)) fileContents.set(file, fs.readFileSync(file, 'utf8'))
  return fileContents.get(file)
}

function addRegistryEntry(registry, key, file) {
  const files = registry.get(key) ?? []
  if (!files.includes(file)) files.push(file)
  registry.set(key, files)
}

const componentRegistry = new Map()
for (const file of componentFiles.filter((file) =>
  toProjectPath(file).startsWith('src/components/')
)) {
  const componentName = componentNameOf(file)
  addRegistryEntry(componentRegistry, componentName, file)
  addRegistryEntry(componentRegistry, toKebabCase(componentName), file)
}

function resolveVueImport(importer, specifier) {
  let resolved
  if (specifier.startsWith('~/')) resolved = path.join(srcRoot, specifier.slice(2))
  else if (specifier.startsWith('.')) resolved = path.resolve(path.dirname(importer), specifier)
  else return null

  return fs.existsSync(resolved) && resolved.endsWith('.vue') ? resolved : null
}

function resolveSourceImport(importer, specifier) {
  let resolved
  if (specifier.startsWith('~/')) resolved = path.join(srcRoot, specifier.slice(2))
  else if (specifier.startsWith('.')) resolved = path.resolve(path.dirname(importer), specifier)
  else return null

  for (const candidate of [
    resolved,
    `${resolved}.vue`,
    `${resolved}.ts`,
    path.join(resolved, 'index.ts'),
  ]) {
    if (
      /\.(vue|ts)$/.test(candidate) &&
      fs.statSync(candidate, { throwIfNoEntry: false })?.isFile()
    )
      return candidate
  }
  return null
}

function parseImportSpecifiers(file, source) {
  const imports = []
  const pattern = /(?:from\s+|import\s*\(?\s*)['"]([^'"]+)['"]/g
  let match
  while ((match = pattern.exec(source))) {
    const target = resolveSourceImport(file, match[1])
    if (target) {
      imports.push({
        specifier: match[1],
        target,
        line: lineNumberAt(source, match.index),
      })
    }
  }
  return imports
}

function lineNumberAt(source, index) {
  return source.slice(0, index).split('\n').length
}

function parseVueImports(file, source) {
  const imports = []
  const defaultImportPattern = /import\s+([A-Za-z_$][\w$]*)\s+from\s+['"]([^'"]+\.vue)['"]/g
  let match
  while ((match = defaultImportPattern.exec(source))) {
    const target = resolveVueImport(file, match[2])
    if (target) {
      imports.push({
        alias: match[1],
        specifier: match[2],
        target,
        line: lineNumberAt(source, match.index),
      })
    }
  }

  const dependencyPattern = /(?:from\s+|import\s*\(\s*)['"]([^'"]+\.vue)['"]/g
  const dependencies = new Set(imports.map((item) => item.target))
  while ((match = dependencyPattern.exec(source))) {
    const target = resolveVueImport(file, match[1])
    if (target) dependencies.add(target)
  }

  return { imports, dependencies }
}

function parseTemplateTags(source) {
  const start = source.indexOf('<template')
  const end = source.lastIndexOf('</template>')
  if (start === -1 || end === -1 || end <= start) return []

  const template = source.slice(start, end + '</template>'.length)
  const withoutComments = template.replace(/<!--[\s\S]*?-->/g, (comment) =>
    comment.replace(/[^\n]/g, ' ')
  )
  const tags = []
  const tagPattern = /<(?![!/?])([A-Za-z][\w.-]*)\b/g
  let match
  while ((match = tagPattern.exec(withoutComments))) {
    tags.push({
      name: match[1],
      line: lineNumberAt(source, start + match.index),
    })
  }
  return tags
}

function buildImportTagMap(imports) {
  const map = new Map()
  for (const item of imports) {
    map.set(item.alias, item.target)
    map.set(toKebabCase(item.alias), item.target)
  }
  return map
}

function resolveTag(tag, importTagMap) {
  const imported = importTagMap.get(tag)
  if (imported) return imported
  const candidates = componentRegistry.get(tag)
  return candidates?.length === 1 ? candidates[0] : null
}

const routeEntries = allVueFiles.filter((file) => {
  const projectPath = toProjectPath(file)
  return (
    /^src\/(?:pro\/)?pages\/admin\//.test(projectPath) &&
    !/\/(?:components|composables|_[^/]*)\//.test(projectPath) &&
    !path.basename(file).startsWith('_')
  )
})
const adminLayout = path.join(srcRoot, 'layouts/admin.vue')
const reachableFiles = new Set()
const extensionEntries = allSourceFiles.filter((file) =>
  /^src\/pro\/.*\.(register|routes)\.ts$/.test(toProjectPath(file))
)
const queue = [...routeEntries, adminLayout, ...extensionEntries]

while (queue.length > 0) {
  const file = queue.shift()
  if (!file || reachableFiles.has(file) || !fs.existsSync(file)) continue
  reachableFiles.add(file)

  const source = readFile(file)
  const { imports } = parseVueImports(file, source)
  for (const { target } of parseImportSpecifiers(file, source)) queue.push(target)

  const importTagMap = buildImportTagMap(imports)
  for (const tag of parseTemplateTags(source)) {
    const target = resolveTag(tag.name, importTagMap)
    if (target) queue.push(target)
  }
}

const usageByComponent = new Map()
for (const file of reachableFiles) {
  const source = readFile(file)
  const { imports } = parseVueImports(file, source)
  const importTagMap = buildImportTagMap(imports)
  for (const tag of parseTemplateTags(source)) {
    const target = resolveTag(tag.name, importTagMap)
    if (!target) continue
    const usage = usageByComponent.get(target) ?? {
      tags: 0,
      files: new Set(),
      spellings: new Map(),
    }
    usage.tags += 1
    usage.files.add(file)
    const spelling = usage.spellings.get(tag.name) ?? { tags: 0, files: new Set() }
    spelling.tags += 1
    spelling.files.add(file)
    usage.spellings.set(tag.name, spelling)
    usageByComponent.set(target, usage)
  }
}

for (const file of reachableFiles) {
  for (const target of parseVueImports(file, readFile(file)).dependencies) {
    const usage = usageByComponent.get(target) ?? {
      tags: 0,
      files: new Set(),
      spellings: new Map(),
    }
    usage.files.add(file)
    usageByComponent.set(target, usage)
  }
}

const usageOf = (file) =>
  usageByComponent.get(file) ?? { tags: 0, files: new Set(), spellings: new Map() }
const isPathUnder = (file, directory) => {
  const relative = path.relative(directory, file)
  return relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative)
}

const adminSharedRoots = ['components/admin/shared', 'pro/components/admin/shared'].map((dir) =>
  path.join(srcRoot, dir)
)
const formalSharedFiles = componentFiles.filter((file) =>
  adminSharedRoots.some((dir) => isPathUnder(file, dir))
)
const sharedDesignFiles = componentFiles.filter((file) => {
  const projectPath = toProjectPath(file)
  return (
    /^src\/components\/Z[A-Za-z0-9]*\.vue$/.test(projectPath) ||
    [
      'src/components/ImageSourceIcon.vue',
      'src/components/common/PasswordStrengthIndicator.vue',
      'src/components/common/dialog/ZDialog.vue',
    ].includes(projectPath)
  )
})
const shellRoots = [
  'components/admin/layout',
  'components/admin/diagnostic',
  'pro/components/admin/layout',
  'pro/components/admin/diagnostic',
].map((dir) => path.join(srcRoot, dir))
const shellFiles = componentFiles.filter((file) =>
  shellRoots.some((root) => isPathUnder(file, root))
)
const reservedFiles = new Set([...formalSharedFiles, ...sharedDesignFiles, ...shellFiles])
const reusedBusinessFiles = componentFiles.filter((file) => {
  const usage = usageOf(file)
  return (
    /^src\/(?:pro\/)?components\/admin\//.test(toProjectPath(file)) &&
    !reservedFiles.has(file) &&
    usage.files.size >= 2
  )
})
const reusedCrossAreaFiles = componentFiles.filter((file) => {
  const projectPath = toProjectPath(file)
  return (
    !/^src\/(?:pro\/)?components\/admin\//.test(projectPath) &&
    !reservedFiles.has(file) &&
    usageOf(file).files.size >= 2
  )
})

function sortByUsage(files) {
  return [...files].sort((left, right) => {
    const usageDelta = usageOf(right).tags - usageOf(left).tags
    return usageDelta || componentNameOf(left).localeCompare(componentNameOf(right))
  })
}

function printTable(title, files) {
  console.log(`\n## ${title}（${files.length} 个）`)
  console.log('| 组件 | 标签次数 | 使用文件 | 位置 |')
  console.log('| --- | ---: | ---: | --- |')
  for (const file of sortByUsage(files)) {
    const usage = usageOf(file)
    console.log(
      `| ${componentNameOf(file)} | ${usage.tags} | ${usage.files.size} | ${toProjectPath(file)} |`
    )
  }
}

const filenameIssues = [...reachableFiles]
  .filter((file) => {
    const projectPath = toProjectPath(file)
    if (!file.endsWith('.vue')) return false
    if (/^src\/(?:pro\/)?components\//.test(projectPath)) return true
    if (/^src\/(?:pro\/)?pages\/admin\//.test(projectPath) && !routeEntries.includes(file))
      return true
    return false
  })
  .filter((file) => !isPascalCase(path.basename(file, '.vue')))
  .map((file) => ({
    file,
    expected: `${componentNameOf(file)}.vue`,
  }))

const importNameIssues = []
const tagCasingIssues = new Map()
const crossRoutePrivateImportIssues = []
const adminSourceFiles = allSourceFiles.filter((file) =>
  /^src\/(?:pro\/)?pages\/admin\//.test(toProjectPath(file))
)

for (const file of adminSourceFiles) {
  const source = readFile(file)
  const importerPath = toProjectPath(file)
  const importerRouteMatch = importerPath.match(/^src\/(?:pro\/)?pages\/admin\/([^/]+)/)
  const importerRoute = importerRouteMatch
    ? importerRouteMatch[1].replace(/\.(?:vue|ts)$/, '')
    : null
  for (const item of parseImportSpecifiers(file, source)) {
    const targetPath = toProjectPath(item.target)
    const targetRouteMatch = targetPath.match(
      /^src\/(?:pro\/)?pages\/admin\/([^/]+)\/(?:components|composables)\//
    )
    if (importerRoute && targetRouteMatch && importerRoute !== targetRouteMatch[1]) {
      crossRoutePrivateImportIssues.push({
        file,
        line: item.line,
        target: item.target,
      })
    }
  }
}

for (const file of reachableFiles) {
  const source = readFile(file)
  const { imports } = parseVueImports(file, source)
  const importTagMap = buildImportTagMap(imports)

  for (const item of imports) {
    const basename = path.basename(item.target, '.vue')
    if (basename === 'index') continue
    const expected = componentNameOf(item.target)
    if (item.alias !== expected)
      importNameIssues.push({ file, line: item.line, actual: item.alias, expected })
  }

  for (const tag of parseTemplateTags(source)) {
    if (nativeTags.has(tag.name) || tag.name.startsWith('i-')) continue
    const target = resolveTag(tag.name, importTagMap)
    if (!target) continue
    if (path.basename(target, '.vue') === 'index') continue
    const expected = componentNameOf(target)
    if (tag.name === expected) continue
    const key = `${tag.name}\0${expected}`
    const issue = tagCasingIssues.get(key) ?? {
      actual: tag.name,
      expected,
      tags: 0,
      files: new Set(),
    }
    issue.tags += 1
    issue.files.add(file)
    tagCasingIssues.set(key, issue)
  }
}

if (!checkOnly) {
  console.log('# 后台 Vue 通用组件报告')
  console.log(
    `\n统计口径：${routeEntries.length} 个后台路由页 + admin 布局及扩展注册的静态依赖（含 Pro）。`
  )
  console.log(
    '“标签次数”是模板中的静态组件标签数；“使用文件”包含模板、显式导入和动态导入的 Vue / TS 文件。'
  )

  printTable('正式后台公共模板', formalSharedFiles)
  printTable('前后台共享设计组件', sharedDesignFiles)
  printTable('跨页面后台业务组件', reusedBusinessFiles)
  printTable('后台复用的其他业务组件', reusedCrossAreaFiles)
  printTable('后台壳层组件', shellFiles)
}

const hasNamingIssues =
  filenameIssues.length > 0 || importNameIssues.length > 0 || tagCasingIssues.size > 0
const hasDirectoryIssues = crossRoutePrivateImportIssues.length > 0

if (!checkOnly || hasNamingIssues) {
  console.log('\n## 命名一致性')
  console.log(`- 非 PascalCase 组件文件：${filenameIssues.length}`)
  for (const issue of filenameIssues) {
    console.log(`  - ${toProjectPath(issue.file)} → ${issue.expected}`)
  }
  console.log(`- import 标识符与组件文件名不一致：${importNameIssues.length}`)
  for (const issue of importNameIssues.sort((a, b) =>
    toProjectPath(a.file).localeCompare(toProjectPath(b.file))
  )) {
    console.log(
      `  - ${toProjectPath(issue.file)}:${issue.line} ${issue.actual} → ${issue.expected}`
    )
  }
  console.log(`- 项目组件使用非 PascalCase 标签：${tagCasingIssues.size} 组`)
  for (const issue of [...tagCasingIssues.values()].sort((a, b) => b.tags - a.tags)) {
    console.log(
      `  - <${issue.actual}> → <${issue.expected}>：${issue.tags} 次 / ${issue.files.size} 个文件`
    )
  }
}

if (!checkOnly || hasDirectoryIssues) {
  console.log('\n## 目录边界')
  console.log(`- 跨路由引用页面私有组件或 composable：${crossRoutePrivateImportIssues.length}`)
  for (const issue of crossRoutePrivateImportIssues.sort((a, b) =>
    toProjectPath(a.file).localeCompare(toProjectPath(b.file))
  )) {
    console.log(`  - ${toProjectPath(issue.file)}:${issue.line} → ${toProjectPath(issue.target)}`)
  }
}

if (!checkOnly) {
  console.log('\n推荐：项目自有 Vue 组件统一 PascalCase 文件名、import 标识符和 SFC 模板标签。')
  console.log('保留例外：原生 HTML、Element Plus 官方组件、图标组件 <i-*> 及 Vue/Router 内置标签。')
}

if (hasNamingIssues || hasDirectoryIssues) process.exitCode = 1
