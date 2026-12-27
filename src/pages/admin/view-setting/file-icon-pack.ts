import type { FileIconConfig, FileIconRule } from '~/types/file-icon'
import { emptyFileIcons, iconFamilies, iconParent } from '~/utils/file-icons'
import { iconFileType } from '~/constant/file-icon'

const maxPack = 10 * 1024 * 1024
const maxEntry = 256 * 1024
const iconKeys = new Set([...iconFileType, 'mount'])
export const validSuffix = (key: string) => /^[a-z0-9][a-z0-9_+-]{0,31}$/.test(key)
const pathPattern = /^(?:[\w-]+\/)*[\w.-]+\.svg$/i
const invalid = () => new Error('图标包格式不正确，请检查 manifest.json、资源路径和规则')

export function validatePack(config: FileIconConfig, entries: Set<string>) {
  const object = (value: unknown) => value && typeof value === 'object' && !Array.isArray(value)
  if (
    config?.version !== 1 ||
    !object(config.icons) ||
    !object(config.extensions) ||
    Object.keys(config.extensions).length > 256
  )
    throw invalid()
  for (const group of ['icons', 'extensions'] as const) {
    for (const [key, rule] of Object.entries(config[group])) {
      const extension = group === 'extensions'
      if (!object(rule) || !(extension ? validSuffix(key) : key === 'text' || iconKeys.has(key)))
        throw invalid()
      if (
        'parent' in rule &&
        (!extension || typeof rule.parent !== 'string' || !Object.hasOwn(iconFamilies, rule.parent))
      )
        throw invalid()
      if ('inherit' in rule) {
        if (
          rule.inherit !== true ||
          (extension ? !rule.parent : !iconParent(key)) ||
          Object.keys(rule).length !== (extension ? 2 : 1)
        )
          throw invalid()
        continue
      }
      if (
        Object.hasOwn(rule, 'light') === Object.hasOwn(rule, 'builtin') ||
        Object.keys(rule).some((k) => !['light', 'dark', 'builtin', 'parent'].includes(k)) ||
        ('builtin' in rule && !iconKeys.has(rule.builtin!))
      )
        throw invalid()
      for (const mode of ['light', 'dark'] as const) {
        if (!(mode in rule)) continue
        const path = rule[mode]
        if (typeof path !== 'string' || !pathPattern.test(path) || !entries.has(path))
          throw invalid()
      }
    }
  }
}

export async function mapAssets(config: FileIconConfig, replace: (key: string) => Promise<string>) {
  const mapped = emptyFileIcons()
  const cache = new Map<string, string>()
  for (const group of ['icons', 'extensions'] as const) {
    for (const [key, rule] of Object.entries(config[group])) {
      const copy: FileIconRule = { ...rule }
      for (const mode of ['light', 'dark'] as const) {
        const value = rule[mode]
        if (!value) continue
        if (!cache.has(value)) cache.set(value, await replace(value))
        copy[mode] = cache.get(value)
      }
      mapped[group][key] = copy
    }
  }
  return mapped
}

export async function importPack(file: Blob, upload: (file: File) => Promise<string>) {
  if (file.size > maxPack + maxEntry) throw new Error('图标包过大')
  const { ZipReader, BlobReader } = await import('@zip.js/zip.js')
  const reader = new ZipReader(new BlobReader(file), { useWebWorkers: false })
  const files = new Map<string, File>()
  let count = 0
  let total = 0
  try {
    for await (const entry of reader.getEntriesGenerator()) {
      if (++count > 650 || entry.encrypted) throw invalid()
      const path = entry.filename
      if (entry.directory) {
        if (!/^(?:[\w-]+\/)+$/.test(path)) throw invalid()
        continue
      }
      if (path !== 'manifest.json' && !pathPattern.test(path)) throw invalid()
      if (files.has(path) || entry.uncompressedSize > maxEntry) throw invalid()
      const chunks: ArrayBuffer[] = []
      let size = 0
      await entry.getData(
        new WritableStream<Uint8Array>({
          write(chunk) {
            size += chunk.length
            total += chunk.length
            if (size > maxEntry || total > maxPack + maxEntry) throw invalid()
            chunks.push(chunk.slice().buffer)
          },
        }),
        { checkSignature: true }
      )
      if (size !== entry.uncompressedSize) throw invalid()
      files.set(path, new File(chunks, path))
    }
    const manifest = files.get('manifest.json')
    if (!manifest || total - manifest.size > maxPack) throw invalid()
    let config: FileIconConfig
    try {
      config = JSON.parse(await manifest.text()) as FileIconConfig
    } catch {
      throw invalid()
    }
    validatePack(config, new Set(files.keys()))
    return await mapAssets(config, (path) => upload(files.get(path)!))
  } finally {
    await reader.close()
  }
}

export async function exportPack(config: FileIconConfig, load: (hash: string) => Promise<Blob>) {
  const { ZipWriter, BlobReader, BlobWriter, TextReader } = await import('@zip.js/zip.js')
  let size = 0
  const writer = new ZipWriter(new BlobWriter('application/zip'), { useWebWorkers: false })
  const manifest = await mapAssets(config, async (hash) => {
    const path = `icons/${hash}.svg`
    const blob = await load(hash)
    size += blob.size
    if (size > maxPack) throw new Error('图标总大小不能超过 10 MB')
    if (blob.type.split(';')[0] !== 'image/svg+xml') throw new Error('图标包仅支持 SVG 图标')
    await writer.add(path, new BlobReader(blob))
    return path
  })
  await writer.add('manifest.json', new TextReader(JSON.stringify(manifest, null, 2)))
  return writer.close()
}
