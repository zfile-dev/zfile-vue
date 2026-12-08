import type { IAudioMetadata } from 'music-metadata'

let mmPromise: Promise<typeof import('music-metadata')> | null = null

export function loadMusicMetadata() {
  if (!mmPromise) {
    mmPromise = import('music-metadata')
  }
  return mmPromise
}

export function guessMimeType(url: string): string {
  try {
    const pathname = new URL(url, window.location.href).pathname.toLowerCase()
    if (pathname.endsWith('.mp3')) return 'audio/mpeg'
    if (pathname.endsWith('.flac')) return 'audio/flac'
    if (pathname.endsWith('.ogg') || pathname.endsWith('.oga')) return 'audio/ogg'
    if (pathname.endsWith('.m4a') || pathname.endsWith('.aac')) return 'audio/mp4'
    if (pathname.endsWith('.wav')) return 'audio/wav'
    if (pathname.endsWith('.wma')) return 'audio/x-ms-wma'
    if (pathname.endsWith('.aiff') || pathname.endsWith('.aif')) return 'audio/aiff'
    if (pathname.endsWith('.opus')) return 'audio/opus'
  } catch {
    // 无法解析 URL 时沿用默认 MIME 类型。
  }
  return 'audio/mpeg'
}

export const RANGE_SIZE = 1024 * 1024

/** 服务端可能忽略 Range 并返回完整文件，读到上限后须取消响应流。 */
async function readLimitedBytes(
  body: ReadableStream<Uint8Array>,
  limit: number
): Promise<Uint8Array> {
  const reader = body.getReader()
  const chunks: Uint8Array[] = []
  let received = 0

  try {
    while (received < limit) {
      const { done, value } = await reader.read()
      if (done || !value) break
      chunks.push(value)
      received += value.length
    }
  } finally {
    reader.cancel()
  }

  if (chunks.length === 1) return chunks[0]
  const combined = new Uint8Array(received)
  let pos = 0
  for (const chunk of chunks) {
    combined.set(chunk, pos)
    pos += chunk.length
  }
  return combined
}

// 放大重试时的读取上限，避免为了一张封面把整个无损文件拖下来
const MAX_RANGE_SIZE = 8 * 1024 * 1024

// 部分容器的索引位于文件后部，仅解析首块可能读不到标签。
const TAIL_TOLERATED_EXTENSIONS = ['.m4a', '.m4b', '.mp4', '.aac']

function isTailToleratedFormat(url: string, mimeType: string): boolean {
  if (mimeType.includes('mp4') || mimeType.includes('aac')) return true
  try {
    const pathname = new URL(url, window.location.href).pathname.toLowerCase()
    return TAIL_TOLERATED_EXTENSIONS.some((ext) => pathname.endsWith(ext))
  } catch {
    return false
  }
}

/** 无法从 Content-Range 或 Content-Length 确定文件大小时返回 0。 */
function parseTotalSize(resp: Response): number {
  const contentRange = resp.headers.get('content-range')
  if (contentRange) {
    const total = Number(contentRange.slice(contentRange.indexOf('/') + 1))
    if (Number.isFinite(total) && total > 0) return total
  }
  const contentLength = Number(resp.headers.get('content-length'))
  return Number.isFinite(contentLength) && contentLength > 0 ? contentLength : 0
}

type RangeResult = {
  buffer: Uint8Array
  mimeType: string
  totalSize: number
}

async function fetchRange(
  url: string,
  size: number,
  signal: AbortSignal
): Promise<RangeResult | null> {
  const resp = await fetch(url, {
    headers: { Range: `bytes=0-${size - 1}` },
    signal,
  })

  if (!resp.ok && resp.status !== 206) return null

  const mimeType = resp.headers.get('content-type') || guessMimeType(url)
  const totalSize = parseTotalSize(resp)

  let buffer: Uint8Array
  if (resp.status === 206) {
    buffer = new Uint8Array(await resp.arrayBuffer())
  } else if (resp.body) {
    buffer = await readLimitedBytes(resp.body, size)
  } else {
    return null
  }

  return { buffer, mimeType, totalSize }
}

const RIFF_INFO_FIELDS: Record<string, 'title' | 'artist' | 'album'> = {
  INAM: 'title',
  IART: 'artist',
  IPRD: 'album',
}

function decodeRiffText(raw: Uint8Array): string | null {
  let end = raw.length
  while (end > 0 && raw[end - 1] === 0) end--
  if (end === 0) return null
  try {
    // fatal 让非 UTF-8 内容直接抛出，交回给 music-metadata 的结果，不做二次猜测
    const text = new TextDecoder('utf-8', { fatal: true }).decode(raw.subarray(0, end)).trim()
    return text || null
  } catch {
    return null
  }
}

/** music-metadata 按 7 位 ASCII 解码 RIFF INFO，会丢失 UTF-8 标签的高位，须从原字节重读。 */
function readRiffInfoTags(
  buffer: Uint8Array
): Partial<Record<'title' | 'artist' | 'album', string>> {
  const result: Partial<Record<'title' | 'artist' | 'album', string>> = {}
  if (buffer.length < 12) return result

  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength)
  const readId = (offset: number) => String.fromCharCode(...buffer.subarray(offset, offset + 4))
  if (readId(0) !== 'RIFF' || readId(8) !== 'WAVE') return result

  let pos = 12
  while (pos + 8 <= buffer.length) {
    const chunkId = readId(pos)
    const chunkSize = view.getUint32(pos + 4, true)
    const body = pos + 8

    if (chunkId === 'LIST' && body + 4 <= buffer.length && readId(body) === 'INFO') {
      // 截断的缓冲区里 LIST 可能不完整，按实际可读长度收敛
      const listEnd = Math.min(body + chunkSize, buffer.length)
      let sub = body + 4
      while (sub + 8 <= listEnd) {
        const subId = readId(sub)
        const subSize = view.getUint32(sub + 4, true)
        const subEnd = sub + 8 + subSize
        if (subEnd > listEnd) break

        const field = RIFF_INFO_FIELDS[subId]
        if (field && !result[field]) {
          const text = decodeRiffText(buffer.subarray(sub + 8, subEnd))
          if (text) result[field] = text
        }
        // 子块按偶数字节对齐
        sub = subEnd + (subSize % 2)
      }
    }

    const next = body + chunkSize + (chunkSize % 2)
    if (next <= pos) break
    pos = next
  }

  return result
}

function hasUsableTags(tags: IAudioMetadata | null): boolean {
  if (!tags) return false
  const { common } = tags
  return Boolean(
    common.title || common.artist || common.album || common.picture?.length || common.lyrics?.length
  )
}

function applyRiffInfoRepair(buffer: Uint8Array, tags: IAudioMetadata) {
  const repaired = readRiffInfoTags(buffer)
  for (const [field, value] of Object.entries(repaired)) {
    tags.common[field as 'title' | 'artist' | 'album'] = value
  }
}

export async function fetchAudioTags(
  url: string,
  signal: AbortSignal
): Promise<IAudioMetadata | null> {
  const mm = await loadMusicMetadata()

  const parse = async (result: RangeResult) => {
    try {
      const tags = await mm.parseBuffer(
        result.buffer,
        { mimeType: result.mimeType },
        { skipPostHeaders: true }
      )
      applyRiffInfoRepair(result.buffer, tags)
      return tags
    } catch {
      // 截断的数据解析失败是预期内的，交给放大重试
      return null
    }
  }

  const first = await fetchRange(url, RANGE_SIZE, signal)
  if (!first) return null

  const tags = await parse(first)
  if (hasUsableTags(tags)) return tags

  const worthRetry = !tags || isTailToleratedFormat(url, first.mimeType)
  const retrySize = Math.min(MAX_RANGE_SIZE, first.totalSize)
  if (!worthRetry || retrySize <= RANGE_SIZE) return tags

  const second = await fetchRange(url, retrySize, signal)
  if (!second) return tags

  const retryTags = await parse(second)
  return hasUsableTags(retryTags) ? retryTags : tags
}
