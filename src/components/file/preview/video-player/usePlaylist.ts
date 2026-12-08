import { ref, computed } from 'vue'
import useFileDataStore, { type FileListItem } from '~/stores/file-data'

interface PlayProgressItem {
  progress?: string | number
  [key: string]: unknown
}

interface CurrentVideo {
  name: string
  url: string
}

/** 会改写本地播放记录，须在渲染之外调用。 */
export function clearExceedProgress() {
  const playProgress = JSON.parse(
    localStorage.getItem('_h5_player_play_progress_') || '{}'
  ) as Record<string, PlayProgressItem>
  let hasChange = false

  for (const key of Object.keys(playProgress)) {
    const progress = playProgress[key]?.progress
    if (progress !== undefined && key.endsWith(String(progress))) {
      delete playProgress[key]
      hasChange = true
    }
  }

  if (hasChange) {
    localStorage.setItem('_h5_player_play_progress_', JSON.stringify(playProgress))
  }
}

export function usePlaylist() {
  const fileDataStore = useFileDataStore()

  const currentVideo = ref<CurrentVideo | null>(null)

  const videoList = computed<FileListItem[]>(() => {
    return fileDataStore.filterFileByType('video')
  })

  const currentIndex = computed(() => {
    const current = currentVideo.value
    if (!current) return -1
    return videoList.value.findIndex((v) => v.name === current.name)
  })

  const prevVideo = computed<FileListItem | null>(() => {
    if (currentIndex.value <= 0) return null
    return videoList.value[currentIndex.value - 1] || null
  })

  const nextVideo = computed<FileListItem | null>(() => {
    if (currentIndex.value < 0 || currentIndex.value >= videoList.value.length - 1) return null
    return videoList.value[currentIndex.value + 1] || null
  })

  const hasPrev = computed(() => !!prevVideo.value)

  const hasNext = computed(() => !!nextVideo.value)

  function setCurrentVideo(name: string, url: string) {
    currentVideo.value = { name, url }
  }

  return {
    currentVideo,
    videoList,
    currentIndex,
    prevVideo,
    nextVideo,
    hasPrev,
    hasNext,
    setCurrentVideo,
  }
}
