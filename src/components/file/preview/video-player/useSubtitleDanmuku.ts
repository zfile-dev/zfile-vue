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

function isSubtitleForVideo(subtitleName: string, videoName: string): boolean {
  const videoBase = getBaseName(videoName)
  const subtitleLower = subtitleName.toLowerCase()
  const videoNameLower = videoName.toLowerCase()
  const videoBaseLower = videoBase.toLowerCase()

  for (const ext of SUBTITLE_EXTENSIONS) {
    const extLower = ext.toLowerCase()

    if (
      subtitleLower === videoNameLower + extLower ||
      subtitleLower === videoBaseLower + extLower
    ) {
      return true
    }

    if (!subtitleLower.endsWith(extLower)) continue

    const withoutExt = subtitleLower.slice(0, -extLower.length)
    const prefixList = [videoNameLower, videoBaseLower]

    for (const prefix of prefixList) {
      if (!withoutExt.startsWith(prefix)) continue
      const separator = withoutExt.charAt(prefix.length)
      if (separator === '.' || separator === '_' || separator === '-') {
        return true
      }
    }
  }
  return false
}

function isDanmukuForVideo(danmukuName: string, videoName: string): boolean {
  const videoBase = getBaseName(videoName)
  return (
    danmukuName === videoName + DANMUKU_EXTENSION || danmukuName === videoBase + DANMUKU_EXTENSION
  )
}

const getFileName = (file: FileListItem): string => file.name || ''

export function useSubtitleDanmuku() {
  const fileDataStore = useFileDataStore()

  function getSubtitles(videoName: string): SubtitleItem[] {
    const subtitleList: SubtitleItem[] = []

    for (const file of fileDataStore.fileList) {
      const fileName = getFileName(file)
      if (!fileName || !file.url) {
        continue
      }

      if (isSubtitleForVideo(fileName, videoName)) {
        subtitleList.push({
          default: subtitleList.length === 0,
          url: file.url,
          name: fileName,
          html: fileName,
        })
      }
    }

    return subtitleList
  }

  function getDanmukuUrl(videoName: string): string | null {
    const danmukuFile = fileDataStore.fileList.find((file) => {
      const fileName = getFileName(file)
      return fileName ? isDanmukuForVideo(fileName, videoName) : false
    })
    return danmukuFile?.url || null
  }

  function hasSubtitle(videoName: string): boolean {
    return fileDataStore.fileList.some((file) => {
      const fileName = getFileName(file)
      return fileName ? isSubtitleForVideo(fileName, videoName) : false
    })
  }

  function hasDanmuku(videoName: string): boolean {
    return fileDataStore.fileList.some((file) => {
      const fileName = getFileName(file)
      return fileName ? isDanmukuForVideo(fileName, videoName) : false
    })
  }

  return {
    getSubtitles,
    getDanmukuUrl,
    hasSubtitle,
    hasDanmuku,
  }
}
