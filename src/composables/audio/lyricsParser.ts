import type { IAudioMetadata, ILyricsTag, TimestampFormat } from 'music-metadata'
import type { LyricsData, LyricsLine, LyricsWord } from '~/stores/audio-player'
import { loadMusicMetadata } from '~/composables/audio/audioTagReader'

const BILINGUAL_TIME_EPSILON = 0.05

function mergeBilingualLines(lines: LyricsLine[]): LyricsLine[] {
  const merged: LyricsLine[] = []
  for (const line of lines) {
    const prev = merged[merged.length - 1]
    if (prev && Math.abs(line.time - prev.time) <= BILINGUAL_TIME_EPSILON) {
      if (!prev.translation && line.text !== prev.text) {
        prev.translation = line.text
        if (line.words?.length) prev.translationWords = line.words
      }
      continue
    }
    merged.push({ ...line })
  }
  return merged
}

function attachTranslationTrack(primary: LyricsLine[], secondary: LyricsLine[]): LyricsLine[] {
  const result = primary.map((line) => ({ ...line }))
  for (const trans of secondary) {
    const target = result.find(
      (line) =>
        !line.translation &&
        Math.abs(line.time - trans.time) <= BILINGUAL_TIME_EPSILON &&
        line.text !== trans.text
    )
    if (target) {
      target.translation = trans.text
      if (trans.words?.length) target.translationWords = trans.words
    }
  }
  return result
}

export function parseLrcText(lrcString: string): LyricsLine[] {
  const TIMESTAMP_RE = /\[(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?\]/g
  const lines: LyricsLine[] = []

  for (const rawLine of lrcString.split('\n')) {
    const trimmed = rawLine.trim()
    if (!trimmed) continue

    // 先解析方括号行 + 尖括号逐字时间的 USLT，避免尖括号当正文显示。
    const inlineTimestampRe = /<(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?>/g
    const inlineMatches = [...trimmed.matchAll(inlineTimestampRe)]
    if (inlineMatches.length > 0) {
      const parseTimestamp = (match: RegExpMatchArray): number => {
        const minutes = Number.parseInt(match[1], 10)
        const seconds = Number.parseInt(match[2], 10)
        const fraction = match[3] ?? ''
        const ms = fraction ? Number.parseInt(fraction, 10) * 10 ** (3 - fraction.length) : 0
        return minutes * 60 + seconds + ms / 1000
      }
      const words = inlineMatches
        .map((match, index) => {
          const start = (match.index ?? 0) + match[0].length
          const end =
            index + 1 < inlineMatches.length ? inlineMatches[index + 1].index : trimmed.length
          return { time: parseTimestamp(match), text: trimmed.slice(start, end) }
        })
        .filter((word) => word.text.length > 0)
      const text = words.map((word) => word.text).join('')
      if (text.trim()) {
        const lineTimestamp = trimmed.match(/\[(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?\]/)
        lines.push({
          time: lineTimestamp ? parseTimestamp(lineTimestamp) : words[0].time,
          text,
          words,
        })
        continue
      }
    }

    const matches = [...trimmed.matchAll(TIMESTAMP_RE)]
    if (matches.length === 0) continue

    const timestamps = matches.map((match) => {
      const minutes = Number.parseInt(match[1], 10)
      const seconds = Number.parseInt(match[2], 10)
      const fraction = match[3] ?? ''
      const ms = fraction ? Number.parseInt(fraction, 10) * 10 ** (3 - fraction.length) : 0
      return minutes * 60 + seconds + ms / 1000
    })

    const segments = matches.map((match, index) => {
      const start = (match.index ?? 0) + match[0].length
      const end =
        index + 1 < matches.length ? (matches[index + 1].index ?? trimmed.length) : trimmed.length
      return { time: timestamps[index], text: trimmed.slice(start, end) }
    })
    const hasInlineText = segments.slice(0, -1).some((segment) => segment.text.trim().length > 0)

    if (matches.length > 1 && hasInlineText) {
      const words: LyricsWord[] = segments
        .filter((segment) => segment.text.length > 0)
        .map((segment) => ({ time: segment.time, text: segment.text }))
      const text = words.map((word) => word.text).join('')
      if (text.trim()) lines.push({ time: words[0].time, text, words })
      continue
    }

    // 传统 LRC 允许一行歌词前包含多个时间戳，表示同一句歌词的不同起点。
    const text = segments[segments.length - 1].text.trim()
    if (!text) continue
    for (const time of timestamps) {
      lines.push({ time, text })
    }
  }

  lines.sort((a, b) => a.time - b.time)
  return mergeBilingualLines(lines)
}

type RawLyricsTag = {
  text?: string
  syncText?: ILyricsTag['syncText']
  timeStampFormat?: ILyricsTag['timeStampFormat']
}

type SyncTextItem = {
  timestamp?: number
  text: string
}

function normalizeSyncText(syncText: SyncTextItem[]): LyricsLine[] {
  const items = syncText.map((item) => ({
    timestamp: item.timestamp ?? 0,
    text: item.text,
  }))

  // SYLT 未提供换行时无法推断行边界，保留每个时间项作为一行显示。
  if (!items.some((item) => item.text.includes('\n'))) {
    return mergeBilingualLines(
      items
        .filter((item) => item.text.trim())
        .map((item) => ({ time: item.timestamp / 1000, text: item.text.trim() }))
        .sort((a, b) => a.time - b.time)
    )
  }

  const lines: LyricsLine[] = []
  let words: LyricsWord[] = []

  const flush = () => {
    if (words.length === 0) return
    const text = words.map((word) => word.text).join('')
    if (text.trim()) {
      lines.push({ time: words[0].time, text, words: words.length > 1 ? words : undefined })
    }
    words = []
  }

  for (const item of items) {
    const parts = item.text.split('\n')
    for (let index = 0; index < parts.length; index++) {
      const text = parts[index]
      if (text) words.push({ time: item.timestamp / 1000, text })
      if (index < parts.length - 1) flush()
    }
  }
  flush()

  return mergeBilingualLines(lines.sort((a, b) => a.time - b.time))
}

/** 只有毫秒时间戳可用于歌词同步，帧号时间戳降级为普通歌词。 */
function normalizeLyricsTag(
  tag: RawLyricsTag,
  source: LyricsData['source'],
  tsMilliseconds: TimestampFormat
): LyricsData | null {
  if (tag.syncText && tag.syncText.length > 0 && tag.timeStampFormat === tsMilliseconds) {
    const lines = normalizeSyncText(tag.syncText)

    if (lines.length > 0) {
      return { source, synced: true, lines }
    }
  }

  if (tag.text) {
    const lrcLines = parseLrcText(tag.text)
    if (lrcLines.length > 0) {
      return {
        source: source === 'external' ? source : 'internal-synced',
        synced: true,
        lines: lrcLines,
      }
    }

    const lines: LyricsLine[] = tag.text
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((text) => ({ time: 0, text }))

    if (lines.length > 0) {
      return {
        source: source === 'external' ? source : 'internal-unsynced',
        synced: false,
        lines,
      }
    }
  }

  return null
}

// 部分工具将歌词写入 TXXX 自定义帧，music-metadata 不会将它归入 common.lyrics。
const LYRIC_TXXX_DESCRIPTORS = new Set(['USLT', 'LYRICS', 'LYRICS-ENG', 'UNSYNCEDLYRICS'])

function tryTxxxLyrics(
  metadata: IAudioMetadata,
  tsMilliseconds: TimestampFormat
): LyricsData | null {
  const tags = metadata.native['ID3v2.4'] ?? metadata.native['ID3v2.3']
  if (!tags) return null

  for (const tag of tags) {
    if (!tag.id.startsWith('TXXX:')) continue
    const descriptor = tag.id.slice(5).toUpperCase().replace(/\s/g, '')
    if (!LYRIC_TXXX_DESCRIPTORS.has(descriptor)) continue
    if (typeof tag.value !== 'string') continue

    const data = normalizeLyricsTag({ text: tag.value }, 'internal-synced', tsMilliseconds)
    if (data) return data
  }
  return null
}

export async function extractInternalLyrics(metadata: IAudioMetadata): Promise<LyricsData | null> {
  const { TimestampFormat } = await loadMusicMetadata()
  const tsMs = TimestampFormat.milliseconds

  const lyricsArr = metadata.common.lyrics
  if (lyricsArr && lyricsArr.length > 0) {
    const syncedTracks: LyricsData[] = []
    for (const tag of lyricsArr) {
      const data = normalizeLyricsTag(tag, 'internal-synced', tsMs)
      if (data && data.synced) syncedTracks.push(data)
    }
    if (syncedTracks.length > 0) {
      let primary = syncedTracks[0]
      for (let i = 1; i < syncedTracks.length; i++) {
        primary = {
          ...primary,
          lines: attachTranslationTrack(primary.lines, syncedTracks[i].lines),
        }
      }
      return primary
    }

    for (const tag of lyricsArr) {
      const data = normalizeLyricsTag(tag, 'internal-unsynced', tsMs)
      if (data) return data
    }
  }

  return tryTxxxLyrics(metadata, tsMs)
}

export function parseExternalLrc(text: string): LyricsData | null {
  const lines = parseLrcText(text)
  if (lines.length > 0) {
    return { source: 'external', synced: true, lines }
  }
  const plainLines: LyricsLine[] = text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !/^\[[a-z]+:.*\]$/i.test(line))
    .map((line) => ({ time: 0, text: line }))
  if (plainLines.length === 0) return null
  return { source: 'external', synced: false, lines: plainLines }
}
