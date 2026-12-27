import type { IAudioMetadata } from 'music-metadata'

/** 仅取用到的导出，避免把标签写入代码一并打包。 */
async function importMusicMetadata() {
  const { parseBuffer, parseFromTokenizer, selectCover, TimestampFormat } =
    await import('music-metadata')
  return { parseBuffer, parseFromTokenizer, selectCover, TimestampFormat }
}

let mmPromise: ReturnType<typeof importMusicMetadata> | null = null

export function loadMusicMetadata() {
  if (!mmPromise) {
    mmPromise = importMusicMetadata()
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

// 分段读取的最小请求大小，兼顾请求次数和下载量
const TOKENIZER_CHUNK_SIZE = 64 * 1024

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

function hasUsableTags(tags: IAudioMetadata | null): boolean {
  if (!tags) return false
  const { common } = tags
  return Boolean(
    common.title || common.artist || common.album || common.picture?.length || common.lyrics?.length
  )
}

/** 按需分段读取，仅下载解析所需的字节，可读到位于文件尾部的索引和标签。 */
async function readTagsByRange(
  url: string,
  signal: AbortSignal,
  fileSize?: number
): Promise<IAudioMetadata> {
  const [mm, { makeTokenizer }] = await Promise.all([
    loadMusicMetadata(),
    import('@tokenizer/http'),
  ])
  const tokenizer = await makeTokenizer(
    url,
    {
      abortSignal: signal,
      // 预签名 URL 通常只允许 GET，HEAD 会返回 403
      avoidHeadRequests: true,
      initialChunkSize: TOKENIZER_CHUNK_SIZE,
      minimumChunkSize: TOKENIZER_CHUNK_SIZE,
    },
    {
      // 后续请求直接访问重定向后的地址，避免每次都经过 ZFile 跳转
      resolveUrl: true,
      // 跨域未暴露 Content-Range 时，使用文件列表中的大小
      fileSize: fileSize || undefined,
    }
  )
  try {
    return await mm.parseFromTokenizer(tokenizer)
  } finally {
    await tokenizer.close()
  }
}

/** 只读取文件开头，用于无法分段读取的地址。 */
async function readTagsFromPrefix(
  url: string,
  signal: AbortSignal
): Promise<IAudioMetadata | null> {
  const mm = await loadMusicMetadata()

  const parse = async (result: RangeResult) => {
    try {
      return await mm.parseBuffer(
        result.buffer,
        { mimeType: result.mimeType },
        { skipPostHeaders: true }
      )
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

export async function fetchAudioTags(
  url: string,
  signal: AbortSignal,
  fileSize?: number
): Promise<IAudioMetadata | null> {
  let tags: IAudioMetadata | null = null
  try {
    tags = await readTagsByRange(url, signal, fileSize)
    // 后续分段读取失败时，解析器可能只记录警告并返回缺少标签的结果
    if (hasUsableTags(tags) || tags.quality.warnings.length === 0) return tags
  } catch (err) {
    if (signal.aborted) throw err
  }
  // 服务端不支持 Range、无法得知文件大小或分段读取失败时，退回读取文件开头
  return (await readTagsFromPrefix(url, signal)) ?? tags
}
