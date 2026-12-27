import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchAudioTags } from '../src/composables/audio/audioTagReader'

const URL_MP3 = 'https://zfile.test/api/file/redirect/local/song.mp3'
const URL_M4A = 'https://zfile.test/api/file/redirect/local/song.m4a'
const FILE_SIZE = 3 * 1024 * 1024

/** 仅在文件末尾带 ID3v1 标签的 MP3。 */
function createMp3WithTailTag() {
  const file = new Uint8Array(FILE_SIZE)
  const frameLength = 417
  for (let pos = 0; pos + frameLength <= FILE_SIZE - 128; pos += frameLength) {
    file.set([0xff, 0xfb, 0x90, 0x00], pos)
  }
  const text = new TextEncoder()
  file.fill(0, FILE_SIZE - 128)
  file.set(text.encode('TAG'), FILE_SIZE - 128)
  file.set(text.encode('Tail title'), FILE_SIZE - 125)
  file.set(text.encode('Tail artist'), FILE_SIZE - 95)
  return file
}

/** 索引（moov）位于文件末尾的 M4A。 */
function createM4aWithTailIndex() {
  const text = new TextEncoder()
  const box = (name, ...parts) => {
    const size = 8 + parts.reduce((sum, part) => sum + part.length, 0)
    const bytes = new Uint8Array(size)
    new DataView(bytes.buffer).setUint32(0, size)
    bytes.set(
      [...name].map((char) => char.charCodeAt(0)),
      4
    )
    let pos = 8
    for (const part of parts) {
      bytes.set(part, pos)
      pos += part.length
    }
    return bytes
  }
  const title = box('data', new Uint8Array([0, 0, 0, 1, 0, 0, 0, 0]), text.encode('Tail title'))
  const meta = box('meta', new Uint8Array(4), box('ilst', box('\u00a9nam', title)))
  const parts = [
    box('ftyp', text.encode('M4A '), new Uint8Array(4), text.encode('M4A ')),
    box('mdat', new Uint8Array(564 * 1024)),
    box('moov', box('udta', meta)),
  ]
  return new Uint8Array(parts.flatMap((part) => [...part]))
}

const mp3File = createMp3WithTailTag()
const m4aFile = createM4aWithTailIndex()
let requests

function stubServer({
  file = mp3File,
  acceptRange = true,
  exposeContentRange = true,
  tailStatus = 206,
} = {}) {
  requests = []
  vi.stubGlobal('fetch', async (url, init = {}) => {
    init.signal?.throwIfAborted()
    const range = init.headers?.Range
    requests.push({ method: init.method ?? 'GET', range })
    const headers = { 'Content-Type': file === m4aFile ? 'audio/mp4' : 'audio/mpeg' }
    const isTail = !range?.startsWith('bytes=0-')
    if (isTail && tailStatus >= 400) return new Response(null, { status: tailStatus })
    if (!acceptRange || (isTail && tailStatus === 200)) {
      return new Response(file, {
        status: 200,
        headers: { ...headers, 'Content-Length': String(file.length) },
      })
    }
    const [start, last] = range.match(/\d+/g).map(Number)
    const end = Math.min(last, file.length - 1)
    headers['Content-Length'] = String(end - start + 1)
    if (exposeContentRange) headers['Content-Range'] = `bytes ${start}-${end}/${file.length}`
    return new Response(file.slice(start, end + 1), { status: 206, headers })
  })
}

describe('音频标签读取', () => {
  beforeEach(() => stubServer())

  it('分段读取文件尾部的标签，且不发送 HEAD 请求', async () => {
    const tags = await fetchAudioTags(URL_MP3, new AbortController().signal)
    expect(tags.common.title).toBe('Tail title')
    expect(tags.common.artist).toBe('Tail artist')
    expect(requests.every(({ method }) => method === 'GET')).toBe(true)
    const requested = requests.reduce((sum, { range }) => {
      const [start, end] = range.match(/\d+/g).map(Number)
      return sum + Math.min(end, FILE_SIZE - 1) - start + 1
    }, 0)
    expect(requested).toBeLessThan(1024 * 1024)
  })

  it('跨域未暴露 Content-Range 时，使用已知的文件大小分段读取', async () => {
    stubServer({ exposeContentRange: false })
    const tags = await fetchAudioTags(URL_MP3, new AbortController().signal, FILE_SIZE)
    expect(tags.common.title).toBe('Tail title')
    expect(requests.some(({ range }) => range === 'bytes=0-1048575')).toBe(false)
  })

  it.each([
    ['服务端忽略 Range', { acceptRange: false }],
    ['未暴露 Content-Range 且文件大小未知', { exposeContentRange: false }],
  ])('%s时退回读取文件开头', async (_, options) => {
    stubServer(options)
    const tags = await fetchAudioTags(URL_MP3, new AbortController().signal)
    expect(tags.format.container).toBe('MPEG')
    expect(requests.at(-1).range).toBe('bytes=0-1048575')
  })

  it.each([200, 403, 503])('读取文件尾部时返回 %i，退回读取文件开头', async (tailStatus) => {
    stubServer({ file: m4aFile, tailStatus })
    const tags = await fetchAudioTags(URL_M4A, new AbortController().signal)
    expect(tags.common.title).toBe('Tail title')
    expect(requests.at(-1).range).toBe('bytes=0-1048575')
  })

  it('取消后不再退回读取', async () => {
    const controller = new AbortController()
    controller.abort()
    await expect(fetchAudioTags(URL_MP3, controller.signal)).rejects.toMatchObject({
      name: 'AbortError',
    })
    expect(requests).toHaveLength(0)
  })
})
