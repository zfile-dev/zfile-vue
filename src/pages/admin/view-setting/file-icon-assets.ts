import axios from '~/http/request'
import { fileIconUrl } from '~/utils/file-icons'

const limit = 256 * 1024
const ns = 'http://www.w3.org/2000/svg'
export const darkAttributes = ['fill', 'stroke', 'stop-color', 'color', 'display']
const shapes = 'path rect circle ellipse line polyline polygon text'
export const tags = 'svg g defs linearGradient radialGradient stop clipPath title desc ' + shapes
const allowedTags = new Set(tags.split(' '))
export const attributes =
  'viewBox preserveAspectRatio width height x y cx cy r rx ry x1 x2 y1 y2 points d transform id opacity fill-rule clip-rule clipPathUnits clip-path fill-opacity stroke-opacity stroke-width stroke-linejoin stroke-linecap stroke-dasharray stroke-dashoffset stroke-miterlimit gradientUnits gradientTransform spreadMethod fx fy offset stop-opacity font-family font-weight font-size text-anchor vector-effect'
const allowed = new Set([
  ...attributes.split(' '),
  ...darkAttributes,
  ...darkAttributes.map((key) => 'data-dark-' + key),
])
// 静态图标不加载样式表，导出工具附加的类名和标识不参与绘制。
const exportAttributes = new Set(['t', 'class', 'version', 'p-id'])
const encoder = new TextEncoder()
export const byteSize = (source: string) => encoder.encode(source).length
export const formatSize = (bytes: number) =>
  bytes < 1024 ? bytes + ' B' : (bytes / 1024).toFixed(2) + ' KiB'

export function parseIcon(source: string) {
  if (!source.trim()) throw new Error('请输入 SVG 源码或选择 SVG 文件')
  if (byteSize(source) > limit) throw new Error('单张 SVG 不能超过 256 KiB')
  if (/<!DOCTYPE|<\?(?!xml\s)/i.test(source)) throw new Error('不支持文档类型和处理指令')
  const doc = new DOMParser().parseFromString(source, 'image/svg+xml')
  const svg = doc.documentElement
  if (svg.localName !== 'svg' || doc.querySelector('parsererror'))
    throw new Error('SVG 格式错误，请检查标签是否闭合')
  if (svg.namespaceURI !== ns) throw new Error('根元素需包含 xmlns="http://www.w3.org/2000/svg"')
  const box = svg.getAttribute('viewBox')?.trim().split(/[ ,]+/).map(Number)
  if (box?.length !== 4 || !box.every(Number.isFinite) || box[2] <= 0 || box[3] <= 0)
    throw new Error('请填写有效的 viewBox，例如 0 0 24 24')
  const nodes = Array.from(doc.querySelectorAll('*'))
  if (nodes.length > 2048 || !svg.querySelector(shapes.replaceAll(' ', ',')))
    throw new Error('图形为空或元素超过 2048 个')
  const ignored = new Set<string>()
  const unsupported = new Set<string>()
  for (const el of nodes) {
    if (
      el.namespaceURI !== ns ||
      !allowedTags.has(el.tagName) ||
      (el !== svg && el.tagName === 'svg')
    )
      throw new Error('不支持元素 ' + el.tagName)
    for (const { name, value } of Array.from(el.attributes)) {
      if (name === 'xmlns' || name === 'xmlns:xlink') continue
      if (exportAttributes.has(name)) {
        ignored.add(name)
        el.removeAttribute(name)
        continue
      }
      if (!allowed.has(name)) {
        unsupported.add(name)
        continue
      }
      const key = name.replace(/^data-dark-/, '')
      const local = /^url\(#[A-Za-z_][A-Za-z0-9_.-]*\)$/.test(value.trim())
      const ok = darkAttributes.includes(key)
        ? local ||
          /^(?:#[0-9a-fA-F]{3,8}|[a-zA-Z]+|(?:rgb|hsl)a?\([0-9.% ,/+-]+\))$/.test(value.trim())
        : key === 'clip-path'
          ? local
          : /^[a-zA-Z0-9_.,% ()+-]*$/.test(value.trim())
      if (!ok) throw new Error('请检查属性 ' + name + ' 的值，颜色建议使用十六进制')
    }
  }
  if (unsupported.size)
    throw new Error('不支持属性 ' + [...unsupported].join('、') + '，请使用静态 SVG 属性')
  const light = new XMLSerializer().serializeToString(svg)
  const cleaned = ignored.size ? light : source
  if (ignored.size && byteSize(cleaned) > limit) throw new Error('单张 SVG 不能超过 256 KiB')
  for (const el of nodes) {
    for (const name of darkAttributes) {
      const value = el.getAttribute('data-dark-' + name)
      if (value !== null) el.setAttribute(name, value)
    }
  }
  return {
    source: cleaned,
    ignored: [...ignored],
    light,
    dark: new XMLSerializer().serializeToString(svg),
  }
}

export async function readIcon(file: File) {
  if (!/\.svg$/i.test(file.name) || file.size > limit)
    throw new Error('请选择不超过 256 KiB 的 SVG 文件')
  return file.text()
}

export async function uploadSource(source: string) {
  const parsed = parseIcon(source)
  const result = await axios<string>({
    url: '/api/admin/file-icon/upload',
    method: 'post',
    data: parsed.source,
    config: { headers: { 'Content-Type': 'image/svg+xml' } },
  })
  if (!/^[a-f0-9]{64}$/.test(result.data)) throw new Error('图标上传失败')
  return result.data
}

export async function fetchAsset(base: string, hash: string) {
  const response = await fetch(fileIconUrl(base, hash))
  if (!response.ok) throw new Error('图标读取失败，请重试')
  return response.blob()
}

export async function fetchSizes(hashes: string[]) {
  const result = await axios<Record<string, number>>({
    url: '/api/admin/file-icon/sizes',
    method: 'post',
    data: hashes,
  })
  return result.data
}
