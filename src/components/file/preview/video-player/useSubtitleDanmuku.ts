import { computed } from 'vue'
import useFileDataStore, { type FileListItem } from '~/stores/file-data'

const SUBTITLE_EXTENSIONS = ['.vtt', '.srt', '.ass'] as const

const DANMUKU_EXTENSION = '.xml'

interface SubtitleItem {
  default: boolean
  url: string
  name: string
  html: string
}

function getBaseName(fileName: string): string {
  const lastDot = fileName.lastIndexOf('.')
  return lastDot > 0 ? fileName.substring(0, lastDot) : fileName
}

export function indexSidecars(files: FileListItem[]) {
  const subtitles = new Map<string, FileListItem[]>()
  const danmuku = new Map<string, FileListItem>()
  const order = new Map<FileListItem, number>()
  for (const file of files) {
    if (file.type !== 'FILE') continue
    if (file.name.endsWith(DANMUKU_EXTENSION)) {
      const stem = getBaseName(file.name)
      if (!danmuku.has(stem)) danmuku.set(stem, file)
      continue
    }
    const lower = file.name.toLowerCase()
    if (!SUBTITLE_EXTENSIONS.some((suffix) => lower.endsWith(suffix))) continue
    order.set(file, order.size)
    const stem = getBaseName(lower)
    // movie.mp4.zh-CN.srt 可以匹配 movie.mp4 或 movie。只在分隔符边界建立索引。
    for (let i = 1; i <= stem.length; i++) {
      if (i !== stem.length && !'._-'.includes(stem[i])) continue
      const prefix = stem.slice(0, i)
      if (!subtitles.has(prefix)) subtitles.set(prefix, [])
      subtitles.get(prefix)!.push(file)
    }
  }
  const subtitleFiles = (name: string) => {
    const full = subtitles.get(name.toLowerCase())
    const base = subtitles.get(getBaseName(name).toLowerCase())
    if (!full || !base) return full || base || []
    return [...new Set([...full, ...base])].sort((a, b) => order.get(a)! - order.get(b)!)
  }
  const xml = (name: string) => danmuku.get(name) || danmuku.get(getBaseName(name))
  return { subtitles, subtitleFiles, xml }
}

export function useSubtitleDanmuku() {
  const fileDataStore = useFileDataStore()
  const index = computed(() => indexSidecars(fileDataStore.fileListSource))

  function getSubtitles(name: string): SubtitleItem[] {
    return index.value
      .subtitleFiles(name)
      .filter((file) => file.url)
      .map((file, i) => ({
        default: i === 0,
        url: file.url!,
        name: file.name,
        html: file.name,
      }))
  }

  function companions(name: string) {
    const xml = index.value.xml(name)
    const files = index.value.subtitleFiles(name)
    return xml ? [...files, xml] : files
  }

  return {
    companions,
    getSubtitles,
    getDanmukuUrl: (name: string) => index.value.xml(name)?.url || null,
    hasSubtitle: (name: string) =>
      index.value.subtitles.has(name.toLowerCase()) ||
      index.value.subtitles.has(getBaseName(name).toLowerCase()),
    hasDanmuku: (name: string) => !!index.value.xml(name),
  }
}
