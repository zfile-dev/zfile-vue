<template>
  <VideoPlayerShell
    ref="shellRef"
    v-model:sidebar-visible="sidebarVisible"
    v-model:auto-next="autoNext"
    :layout="isMobile ? 'mobile' : 'desktop'"
    :title="currentVideoName"
    :meta-line="metaLine"
    :status="status"
    :tracks="tracks"
    :current-name="currentVideoName"
    :has-prev="playlist.hasPrev.value"
    :has-next="playlist.hasNext.value"
    :can-download="canDownload"
    :sidebar-available="sidebarAvailable"
    @close="closeDialog"
    @retry="retryPlayer"
    @prev="playPrevVideo"
    @next="playNextVideo"
    @select="initPlayer"
    @tool-select="handleToolClick"
  >
    <template #memory="{ close }">
      <VideoMemoryPanel
        :key="username ?? undefined"
        :scopes="memory.scopes.value"
        :has-file="memory.file.value !== null"
        :logged-in="username !== null"
        @choose="memory.setScope"
        @close="close"
      />
    </template>
    <template #stage>
      <div ref="playerContainer" class="h-full w-full"></div>
    </template>
  </VideoPlayerShell>
</template>

<script setup lang="ts">
import usePreviewPage from '~/composables/file/usePreviewPage'
const page = usePreviewPage()
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { concatPath, currentPageHeight, fileSizeFormat, getFileSuffix, isMobile } from '~/utils'
import useFileDataStore from '~/stores/file-data'
import useRouterData from '~/composables/useRouterData'
import { useVideoMemory } from './video-player/useVideoMemory'
import VideoMemoryPanel from './video-player/ui/VideoMemoryPanel.vue'
import useStorageConfigStore from '~/stores/storage-config'
import useVideoPlayerDialog from '~/composables/file/useVideoPlayerDialog'

import VideoPlayerShell from './video-player/ui/VideoPlayerShell.vue'
import type { VideoStageStatus, VideoTrack } from './video-player/ui/types'
import { openExternalTool, type ExternalTool } from './video-player/external-tools'
import { needsUrl, resolveFileUrls } from '~/composables/file/deferredUrls'
import { usePlaylist, clearExceedProgress } from './video-player/usePlaylist'
import { useSubtitleDanmuku } from './video-player/useSubtitleDanmuku'
import { useArtPlayer } from './video-player/useArtPlayer'

const props = defineProps<{
  videoName?: string
}>()

const sidebarVisible = defineModel<boolean>('sidebarVisible', { default: true })

const fileDataStore = useFileDataStore()
const storageConfigStore = useStorageConfigStore()
const { visible: dialogVisible } = useVideoPlayerDialog()

const playlist = usePlaylist()
const subtitleDanmuku = useSubtitleDanmuku()
const username = computed(() =>
  storageConfigStore.loginInfo.isLogin ? storageConfigStore.loginInfo.username : null
)
const memory = useVideoMemory(username)
const player = useArtPlayer(memory)
const { storageKey, routeRef } = useRouterData()
const activeItem = shallowRef<VideoTrack>()

const autoNext = player.autoPlayNextVideo

const shellRef = ref<InstanceType<typeof VideoPlayerShell> | null>(null)
const playerContainer = ref<HTMLElement | null>(null)
const isInitializing = ref(true)
const isError = ref(false)

let linkRequest: AbortController | undefined
let initPlayerSeq = 0

const canDownload = computed(() => !!storageConfigStore.folderConfig.permission.download)

/** 矮视口临时隐藏侧栏，以免挤压视频；保留用户的侧栏偏好。 */
const sidebarAvailable = computed(() => currentPageHeight.value >= 520)

const status = computed<VideoStageStatus>(() => {
  if (isError.value) return 'error'
  return isInitializing.value ? 'loading' : 'ready'
})

const currentVideoName = computed(() => playlist.currentVideo.value?.name || props.videoName || '')

const currentVideoItem = computed(
  () => playlist.videoList.value[playlist.currentIndex.value] || null
)

const tracks = computed<VideoTrack[]>(() =>
  playlist.videoList.value.map((item) => ({
    name: item.name,
    source: item,
    path: item.path,
    size: item.size,
    time: item.time,
    hasSubtitle: subtitleDanmuku.hasSubtitle(item.name),
    hasDanmuku: subtitleDanmuku.hasDanmuku(item.name),
  }))
)

const metaLine = computed(() => {
  const video = currentVideoItem.value
  const name = currentVideoName.value
  if (!video && !name) return ''
  const parts: string[] = []
  if (video?.size) parts.push(fileSizeFormat(video.size))
  const suffix = getFileSuffix(name)
  if (suffix && suffix !== 'other') parts.push(suffix.toUpperCase())
  if (video?.time) parts.push(video.time)
  return parts.join(' · ')
})

function fileIdentity(item: VideoTrack) {
  const share = routeRef.value?.params.shareKey
  return (share || storageKey.value) && item.path !== undefined
    ? JSON.stringify([
        username.value,
        share ?? null,
        storageKey.value,
        concatPath(item.path, item.name),
      ])
    : null
}

watch(username, () => {
  if (activeItem.value) memory.open(fileIdentity(activeItem.value))
})

async function initPlayer(item: VideoTrack) {
  page?.switchFile(item.name)
  activeItem.value = item
  const { name } = item
  const source = item.source || item
  const seq = ++initPlayerSeq
  linkRequest?.abort()
  const controller = new AbortController()
  linkRequest = controller

  isInitializing.value = true
  isError.value = false

  clearExceedProgress()
  playlist.setCurrentVideo(name, source.url || '')

  try {
    const files = [source, ...subtitleDanmuku.companions(name)]
    if (files.some(needsUrl)) {
      player.destroyPlayer()
      await resolveFileUrls(files, controller.signal)
      if (seq !== initPlayerSeq) return
    }
    const url = source.url
    if (!url) throw new Error('视频链接不可用')
    playlist.setCurrentVideo(name, url)
    const subtitles = subtitleDanmuku.getSubtitles(name)
    const danmukuUrl = subtitleDanmuku.getDanmukuUrl(name)
    const nearby = [playlist.prevVideo.value, playlist.nextVideo.value].filter((video) => !!video)
    void resolveFileUrls(nearby, controller.signal).catch(() => {})

    const art = await player.createPlayer({
      container: playerContainer.value,
      fileId: fileIdentity(item),
      onOpenMemory: () => shellRef.value?.openMemory(),
      name,
      url,
      subtitles,
      danmukuUrl,
      hasPrev: playlist.hasPrev.value,
      hasNext: playlist.hasNext.value,
      hasDownload: canDownload.value,
      hasSidebar: !isMobile.value && sidebarAvailable.value,
      onEnded: () => {
        if (seq !== initPlayerSeq) return
        playNextVideo()
      },
      onCanPlay: () => {
        if (seq === initPlayerSeq) isError.value = false
      },
      onError: () => {
        if (seq !== initPlayerSeq) return
        console.error('[VideoPlayer] 播放失败:', name)
        isInitializing.value = false
        isError.value = true
      },
      onPlayPrev: () => {
        if (seq !== initPlayerSeq) return
        playPrevVideo()
      },
      onPlayNext: () => {
        if (seq !== initPlayerSeq) return
        playNextVideo()
      },
      onToggleSidebar: () => {
        shellRef.value?.togglePlaylist()
      },
      onDownload: () => {
        shellRef.value?.openDownloadPicker()
      },
    })
    if (seq !== initPlayerSeq || !art) return
    isInitializing.value = false
  } catch {
    if (seq !== initPlayerSeq) return
    isInitializing.value = false
    isError.value = true
  }
}

function retryPlayer() {
  if (activeItem.value) initPlayer(activeItem.value)
}

function playNextVideo() {
  const nextVideo = playlist.nextVideo.value
  if (nextVideo) {
    initPlayer(nextVideo)
  }
}

function playPrevVideo() {
  const prevVideo = playlist.prevVideo.value
  if (prevVideo) {
    initPlayer(prevVideo)
  }
}

function handleToolClick(tool: ExternalTool) {
  const video = playlist.currentVideo.value
  if (!video?.url) return
  console.info('[VideoPlayer] 外部工具调起', {
    tool: tool.key,
    type: tool.type,
    name: video.name,
  })
  openExternalTool(tool, video.url, video.name)
}

function closeDialog() {
  if (page) page.backToDirectory()
  else dialogVisible.value = false
}

onMounted(() => {
  const item = fileDataStore.currentClickRow
  if (item.name) initPlayer({ name: item.name, path: item.path, url: item.url })
})

onBeforeUnmount(() => {
  // 递增序号让在途回调全部失效，避免销毁后仍改状态
  linkRequest?.abort()
  initPlayerSeq += 1
  player.destroyPlayer()
})
</script>
