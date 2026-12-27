import { iconAliasMap, iconFileType } from '~/constant/file-icon'
import type { FileIconConfig, FileIconRule } from '~/types/file-icon'
import {
  resolveFileIcon,
  iconFamilies,
  iconParent,
  navigationIcons,
  iconTarget,
} from '~/utils/file-icons'
import { byteSize } from './file-icon-assets'

const sources = import.meta.glob<string>('~/assets/icons/file-type-*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
})
const originals = Object.fromEntries(
  Object.entries(sources).map(([path, raw]) => [path.split('file-type-').pop()!.slice(0, -4), raw])
)
const builtSizes = Object.fromEntries(
  Object.entries(originals).map(([key, raw]) => [key, byteSize(raw)])
)

// 仅对仓库内置资源展开本地引用，编辑器和图标包均不允许提交 use。
export function builtinSource(key: string, palette: CSSStyleDeclaration) {
  const raw = originals[key === 'mount' ? 'folder' : key]
  if (!raw) return ''
  const doc = new DOMParser().parseFromString(raw, 'image/svg+xml')
  for (const node of Array.from(doc.querySelectorAll('style'))) node.remove()
  for (const el of Array.from(doc.querySelectorAll('*'))) {
    el.removeAttribute('p-id')
    for (const attr of Array.from(el.attributes)) {
      const match = attr.value.match(/^var\((--zf-file-icon-[\w-]+),\s*(.+)\)$/)
      if (!match) continue
      attr.value = match[2]
      const dark = palette.getPropertyValue(match[1]).trim()
      if (dark && dark !== attr.value) el.setAttribute('data-dark-' + attr.name, dark)
    }
  }
  for (const use of Array.from(doc.querySelectorAll('use'))) {
    const target = doc.getElementById(use.getAttribute('xlink:href')?.slice(1) || '')
    if (!target) continue
    const clone = target.cloneNode(true) as Element
    clone.removeAttribute('id')
    if (use.hasAttribute('transform'))
      clone.setAttribute('transform', use.getAttribute('transform')!)
    use.replaceWith(clone)
  }
  if (key === 'mount') {
    const tray = new DOMParser().parseFromString(
      '<svg xmlns="http://www.w3.org/2000/svg"><path d="M67 502h222l62 96h322l62-96h222v328q0 40-40 40H107q-40 0-40-40Z" fill="#e79b22" data-dark-fill="#c1802b"/><rect x="325" y="686" width="374" height="59" rx="29" fill="#fff5cb" data-dark-fill="#ffeab6"/></svg>',
      'image/svg+xml'
    )
    doc.documentElement.append(...Array.from(tray.documentElement.children))
  }
  return new XMLSerializer().serializeToString(doc.documentElement)
}

export const modes = [
  { label: '白天', dark: false, background: 'zf-icon-preview-light' },
  { label: '夜间', dark: true, background: 'zf-icon-preview-dark' },
]
export const basic = [...navigationIcons, 'file']
const titles: Record<string, string> = {
  ...iconFamilies,
  folder: '文件夹',
  mount: '挂载目录',
  root: '存储源',
  back: '返回上级',
  office: 'Office',
  exe: 'EXE',
  doc: 'Word',
  ppt: 'PowerPoint',
  xls: 'Excel',
  md: 'Markdown',
  script: '脚本',
  py: 'Python',
  rb: 'Ruby',
  sh: 'Shell',
}
export const choices = [...basic, ...iconFileType.filter((key) => !basic.includes(key)).sort()].map(
  (key) => ({ key, title: titles[key] || key.toUpperCase() })
)
const names: Record<string, string> = {
  folder: '项目资料',
  mount: '共享文档',
  root: '本地存储',
  back: '返回上级',
  file: 'LICENSE',
  image: '旅行照片.jpg',
  audio: '夏日序曲.mp3',
  video: '演示视频.mp4',
  archive: '素材归档.zip',
  doc: '会议纪要.docx',
  xls: '年度预算.xlsx',
  ppt: '项目汇报.pptx',
  pdf: '使用手册.pdf',
  md: 'README.md',
  three3d: '建筑模型.obj',
  office: '其他 Office 文档',
  script: '启动脚本',
  js: 'index.js',
  html: 'index.html',
  css: 'style.css',
  py: 'main.py',
  yaml: 'config.yml',
  text: '使用说明.txt',
  exe: '安装程序.exe',
}
const categories: Record<string, string> = {
  image: '多媒体',
  audio: '多媒体',
  video: '多媒体',
  three3d: '多媒体',
  text: '代码',
  office: '文档',
  pdf: '文档',
  archive: '其他',
  exe: '其他',
}
export interface IconRow {
  key: string
  name: string
  title: string
  group: 'icons' | 'extensions'
  category: string
  hint: string
  matched?: string[]
  sample: string
  rule?: FileIconRule
  parent?: string
  naturalParent?: string
  target: ReturnType<typeof iconTarget>
  implicit?: boolean
}

export function suffixIconKey(
  suffix: string,
  types: Record<string, string[]> = constant.fileTypeMap
) {
  const direct = constant.getFileIconName(suffix)
  if (direct && !navigationIcons.includes(direct)) return direct
  const category = Object.keys(types).find((key) => types[key].includes(suffix))
  if (category === 'text') return 'text'
  return (category && constant.getFileIconName(category)) || 'file'
}

export function catalog(config: FileIconConfig, types: Record<string, string[]>) {
  const suffixes = new Set([
    ...Object.values(types).flat(),
    ...Object.keys(iconAliasMap),
    ...iconFileType.filter(
      (key) =>
        !basic.includes(key) &&
        !['audio', 'video', 'image', 'archive', 'office', 'three3d', 'script'].includes(key)
    ),
  ])
  const mapping = new Map<string, string[]>()
  const extras: IconRow[] = []
  for (const ext of new Set([...Object.keys(config.extensions), ...suffixes])) {
    const rule = Object.hasOwn(config.extensions, ext) ? config.extensions[ext] : undefined
    const name = suffixIconKey(ext, types)
    if (!rule) {
      if (!mapping.has(name)) mapping.set(name, [])
      mapping.get(name)!.push(ext)
    }
    // 没有专属图标的已知后缀直接跟随分类，无需预写入设置或图标包。
    if (
      !rule &&
      (!Object.hasOwn(iconFamilies, name) ||
        name === 'file' ||
        ext === name ||
        !types[name]?.includes(ext))
    )
      continue
    const naturalParent = iconParent(name) || name
    const parent = rule?.parent || naturalParent
    const target = iconTarget(config, name, rule ?? config.icons[name])
    extras.push({
      key: ext,
      name: name === 'text' ? 'file' : name,
      title: '.' + ext,
      group: 'extensions',
      parent,
      naturalParent,
      category: categories[parent] || '其他',
      sample: '示例文件.' + ext,
      hint: '',
      rule,
      target,
      implicit: !rule,
    })
  }
  const keys = [
    ...basic,
    ...Object.keys(iconFamilies).filter((key) => key !== 'file'),
    ...['doc', 'xls', 'ppt', 'csv'],
    ...iconFileType.filter((key) => iconParent(key) && iconParent(key) !== 'office').sort(),
  ]
  const defaults = keys.map((key): IconRow => {
    const parent = iconParent(key)
    const matched = mapping.get(key) || []
    const example = names[key]
    const ext = example?.split('.').pop()
    const sample =
      example && (!example.includes('.') || (ext && matched.includes(ext)))
        ? example
        : matched.length
          ? '示例文件.' + matched[0]
          : titles[key] || key.toUpperCase()
    const title = iconFamilies[key] || titles[key] || key.toUpperCase()
    const rule = config.icons[key]
    return {
      key,
      name: key === 'text' ? 'file' : key,
      title,
      group: 'icons',
      category: categories[parent || key] || '基础',
      parent,
      rule,
      target: iconTarget(config, key, rule),
      matched,
      hint:
        key === 'file'
          ? '未匹配的文件'
          : matched.join(', ') || (key === 'office' ? '没有专属图标的 Office 格式' : ''),
      sample,
    }
  })
  return [...defaults, ...extras]
}

export function followAll(config: FileIconConfig, children: IconRow[]) {
  for (const child of children) {
    if (!child.parent || child.implicit || child.rule?.inherit) continue
    config[child.group][child.key] =
      child.group === 'icons' ? { inherit: true } : { inherit: true, parent: child.parent }
  }
}

export function iconGroups(rows: IconRow[]) {
  const children = new Map<string, IconRow[]>()
  for (const row of rows) {
    if (!row.parent) continue
    if (!children.has(row.parent)) children.set(row.parent, [])
    children.get(row.parent)!.push(row)
  }
  return rows
    .filter((row) => !row.parent)
    .map((parent) => ({ parent, children: children.get(parent.key) || [] }))
}

export function filterIconGroups(
  groups: ReturnType<typeof iconGroups>,
  category: string,
  query: string,
  customOnly: boolean,
  expanded: Set<string>
) {
  const text = query.trim().toLowerCase().replace(/^\./, '')
  function matches(row: IconRow) {
    if (customOnly && !row.rule) return false
    if (
      category === '后缀规则'
        ? row.group !== 'extensions' || !row.rule
        : category !== '全部' && category !== row.category
    )
      return false
    return [row.title, row.key, row.hint].some((str) => str.toLowerCase().includes(text))
  }
  return groups.flatMap(({ parent, children }) => {
    const match = matches(parent)
    const visible = children.filter((child) => matches(child))
    if (!match && !visible.length) return []
    const open =
      expanded.has(parent.key) || !!text || customOnly || category === '后缀规则' || !match
    const showAll = match && !!text && parent.title.toLowerCase().includes(text) && !customOnly
    const items = showAll ? children : visible
    return [
      {
        parent,
        children,
        items,
        open: open && !!items.length,
        forced: !!text || customOnly || category === '后缀规则' || !match,
      },
    ]
  })
}

export function resources(rows: IconRow[]) {
  const ids = new Set<string>()
  for (const row of rows) {
    for (const { dark } of modes) {
      const { builtin, hash } = resolveFileIcon(row.target.name, row.target.rule, dark)
      ids.add(hash || 'builtin:' + (builtin === 'mount' ? 'folder' : builtin))
    }
  }
  return [...ids]
}
export function totalBytes(ids: string[], sizes: Record<string, number>) {
  let total = 0
  for (const id of ids) {
    const bytes = id.startsWith('builtin:') ? builtSizes[id.slice(8)] : sizes[id]
    if (bytes === undefined) return null
    total += bytes
  }
  return total
}
