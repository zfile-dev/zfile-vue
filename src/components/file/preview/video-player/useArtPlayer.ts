import type Artplayer from 'artplayer'
import { shallowRef, watch } from 'vue'
import { formatClock, getFileName } from '~/utils'
import { readCssColorVar } from '~/utils/css-color'
import { isEditableTarget } from '~/utils/dom-target'
import { devLog } from '~/utils/debug-log'
import useFileDataStore from '~/stores/file-data'
import useStorageConfigStore from '~/stores/storage-config'
import type { VideoMemory } from './useVideoMemory'
import { autoPlayIcon, subtitleIcon } from './icons'

interface MpegtsPlayer {
  attachMediaElement: (video: HTMLVideoElement) => void
  load: () => void
  destroy: () => void
}

interface MpegtsApi {
  isSupported: () => boolean
  createPlayer: (options: { type: 'flv'; url: string }) => MpegtsPlayer
}

interface HlsInstance {
  loadSource: (url: string) => void
  attachMedia: (video: HTMLVideoElement) => void
  destroy: () => void
}

interface HlsConstructor {
  new (options?: { xhrSetup?: (xhr: XMLHttpRequest, hlsUrl: string) => void }): HlsInstance
  isSupported: () => boolean
}

interface ArtSubtitle {
  url?: string
  show: boolean
}

interface ArtLayersApi {
  remove: (_name: string) => void
}

interface ArtNotice {
  show: string
}

interface ArtSettingApi {
  show: boolean
  find: (name: string) => SettingSwitchItem
}

interface ArtPlayerInstance {
  destroy: (_force?: boolean) => void | Promise<void>
  on: Artplayer['on']
  storage: { set: (key: string, value: unknown) => void }
  plugins: { fastForward?: { state: boolean } }
  subtitle: ArtSubtitle
  fullscreen: boolean
  fullscreenWeb: boolean
  video: HTMLVideoElement
  currentTime: number
  duration: number
  layers: ArtLayersApi
  notice: ArtNotice
  setting: ArtSettingApi
  forward: number
  backward: number
}

interface ArtplayerConstructor {
  new (_options: ArtPlayerOptions): ArtPlayerInstance
  PLAYBACK_RATE: number[]
  RECONNECT_TIME_MAX: number
  USE_RAF: boolean
  REMOVE_SRC_WHEN_DESTROY: boolean
}

interface SubtitleItem {
  default?: boolean
  url?: string
  name?: string
  html?: string
}

interface SettingSwitchItem {
  html: string
  tooltip?: string
  switch?: boolean
  name?: string
  default?: boolean
  onSwitch?: (_item: SettingSwitchItem) => boolean
}

interface SettingItem {
  onClick?: () => string
  html: string
  name?: string
  tooltip?: string
  icon?: string
  switch?: boolean
  width?: number
  selector?: SettingSwitchItem[]
  onSwitch?: (_item: SettingSwitchItem) => boolean
  onSelect?: (_item: SettingSwitchItem) => string
}

interface ArtControlItem {
  name: string
  position: 'left' | 'right'
  index: number
  html: string
  tooltip?: string
  click?: (_self: unknown, _event: Event) => void
  mounted?: (_el: HTMLElement) => void
}

interface ArtLayerItem {
  name: string
  html: string
  style?: Record<string, string>
  mounted?: (_el: HTMLElement) => void
}

interface ArtPlayerOptions {
  container: HTMLElement
  title: string
  url: string
  type: string
  setting: boolean
  playbackRate: boolean
  flip: boolean
  fullscreen: boolean
  fastForward: boolean
  autoOrientation: boolean
  aspectRatio: boolean
  fullscreenWeb: boolean
  theme: string
  lock: boolean
  subtitleOffset: boolean
  miniProgressBar: boolean
  autoplay: boolean
  whitelist: string[]
  airplay: boolean
  moreVideoAttr: Record<string, string | boolean>
  customType: Record<string, (_video: HTMLVideoElement, _url: string) => void>
  contextmenu: Array<{ html: string; click: () => void }>
  settings: SettingItem[]
  plugins: unknown[]
  controls: ArtControlItem[]
  layers: ArtLayerItem[]
}

interface CreatePlayerOptions {
  container: HTMLElement | null
  name: string
  url: string
  subtitles: SubtitleItem[]
  danmukuUrl: string | null
  hasPrev?: boolean
  hasNext?: boolean
  hasDownload?: boolean
  hasSidebar?: boolean
  onEnded?: () => void
  onCanPlay?: () => void
  onError?: (_err: unknown) => void
  onPlayPrev?: () => void
  onPlayNext?: () => void
  onToggleSidebar?: () => void
  onDownload?: () => void
  onOpenMemory: () => void
  fileId: string | null
}

interface PlayerDependencies {
  Artplayer: ArtplayerConstructor
  Mpegts: MpegtsApi | null
  Hls: HlsConstructor | null
  artplayerPluginDanmuku: ((_options: { danmuku: string; width: number }) => unknown) | null
  artplayerPluginDocumentPip: (_options: {
    width: number
    height: number
    fallbackToVideoPiP: boolean
    placeholder: string
  }) => unknown
}

interface AnyModule {
  default?: unknown
  [key: string]: unknown
}

const STORAGE_KEYS = {
  PLAY_HISTORY: 'zfile-video-history',
}

const HISTORY_SAVE_INTERVAL = 5

const AUTO_PLAY_NEXT_SETTING = 'auto-play-next'

const PROMPT_DISMISS_MIN_MS = 500

const ICON_SKIP_PREV = `<svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg>`
const ICON_SKIP_NEXT = `<svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>`
const ICON_CAST = `<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M1 18v3h3c0-1.66-1.34-3-3-3zm0-4v2c2.76 0 5 2.24 5 5h2c0-3.87-3.13-7-7-7zm0-4v2c4.97 0 9 4.03 9 9h2c0-6.08-4.93-11-11-11zm20-7H3c-1.1 0-2 .9-2 2v3h2V5h18v14h-7v2h7c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z"/></svg>`

function isMpegtsAvailable(mpegts: unknown): mpegts is MpegtsApi {
  return (
    !!mpegts &&
    typeof (mpegts as MpegtsApi).isSupported === 'function' &&
    typeof (mpegts as MpegtsApi).createPlayer === 'function'
  )
}

function resolveMpegtsModule(mpegtsModule: unknown): MpegtsApi | null {
  const windowMpegts =
    typeof window !== 'undefined' ? (window as unknown as { mpegts?: unknown }).mpegts : undefined
  const globalMpegts =
    typeof globalThis !== 'undefined'
      ? (globalThis as unknown as { mpegts?: unknown }).mpegts
      : undefined

  const moduleObject = (mpegtsModule || {}) as AnyModule
  const defaultObject = (moduleObject.default || {}) as AnyModule

  const candidates: unknown[] = [
    mpegtsModule,
    moduleObject.default,
    defaultObject.default,
    moduleObject.mpegts,
    defaultObject.mpegts,
    windowMpegts,
    globalMpegts,
  ]

  const mpegts = candidates.find((candidate) => isMpegtsAvailable(candidate))

  if (mpegts) {
    if (mpegts === windowMpegts || mpegts === globalMpegts) {
      devLog('VideoPlayer', '使用全局 mpegts 对象')
    }
    return mpegts
  }

  console.warn('[VideoPlayer] mpegts.js 导出格式异常，使用默认回退', {
    moduleKeys: Object.keys(moduleObject),
    defaultKeys: Object.keys(defaultObject),
    hasGlobalMpegts: !!windowMpegts || !!globalMpegts,
    globalKeys: Object.keys((windowMpegts || globalMpegts || {}) as Record<string, unknown>),
  })

  if (isMpegtsAvailable(moduleObject.default)) {
    return moduleObject.default
  }

  if (isMpegtsAvailable(mpegtsModule)) {
    return mpegtsModule
  }

  return null
}

async function loadPlayerDependencies(
  videoType: string,
  hasDanmuku: boolean
): Promise<PlayerDependencies> {
  devLog('VideoPlayer', '开始加载播放器依赖', { videoType, hasDanmuku })
  const [artplayerModule, mpegtsModule, hlsModule, danmukuModule, documentPipModule] =
    await Promise.all([
      import('artplayer'),
      videoType === 'flv' ? import('mpegts.js') : null,
      videoType === 'm3u8' ? import('hls.js/light') : null,
      hasDanmuku ? import('artplayer-plugin-danmuku') : null,
      import('artplayer-plugin-document-pip'),
    ])

  const artModule = artplayerModule as unknown as AnyModule
  const hlsLightModule = hlsModule as AnyModule | null
  const danmukuPluginModule = danmukuModule as unknown as AnyModule | null
  const documentPipPluginModule = documentPipModule as unknown as AnyModule

  const Artplayer = (artModule.default || artModule) as ArtplayerConstructor

  let Mpegts: MpegtsApi | null = null
  if (videoType === 'flv') {
    Mpegts = resolveMpegtsModule(mpegtsModule)
    if (!Mpegts) {
      throw new Error('mpegts.js 不可用，无法播放 flv')
    }
  }

  const Hls = hlsLightModule ? ((hlsLightModule.default || hlsLightModule) as HlsConstructor) : null
  const artplayerPluginDanmuku = danmukuPluginModule
    ? ((danmukuPluginModule.default ||
        danmukuPluginModule) as PlayerDependencies['artplayerPluginDanmuku'])
    : null
  const artplayerPluginDocumentPip = (documentPipPluginModule.default ||
    documentPipPluginModule) as PlayerDependencies['artplayerPluginDocumentPip']

  Artplayer.USE_RAF = true
  Artplayer.REMOVE_SRC_WHEN_DESTROY = true

  return {
    Artplayer,
    Mpegts,
    Hls,
    artplayerPluginDanmuku,
    artplayerPluginDocumentPip,
  }
}

function detectVideoType(fileName: string) {
  const lowerName = fileName.toLowerCase()
  if (lowerName.endsWith('.flv')) return 'flv'
  if (lowerName.endsWith('.m3u8')) return 'm3u8'
  return 'mp4'
}

function getPlayHistory(url: string): number {
  try {
    const history = JSON.parse(localStorage.getItem(STORAGE_KEYS.PLAY_HISTORY) || '{}') as Record<
      string,
      number
    >
    return history[url] || 0
  } catch {
    return 0
  }
}

function savePlayHistory(url: string, time: number): void {
  try {
    const history = JSON.parse(localStorage.getItem(STORAGE_KEYS.PLAY_HISTORY) || '{}') as Record<
      string,
      number
    >
    if (time <= 0) {
      delete history[url]
    } else {
      history[url] = Math.floor(time)
    }

    const keys = Object.keys(history)
    if (keys.length > 100) {
      delete history[keys[0]]
    }
    localStorage.setItem(STORAGE_KEYS.PLAY_HISTORY, JSON.stringify(history))
  } catch {
    // 播放记录是可选能力，存储失败不阻断播放。
  }
}

function isRemotePlaybackSupported(): boolean {
  if (typeof window === 'undefined') {
    return false
  }
  return 'remote' in HTMLMediaElement.prototype
}

/** ArtPlayer 将 theme 写为内联变量，必须在创建时读取当前站点主色。 */
function resolveThemeColor(): string {
  return readCssColorVar('--zfile-primary', '#409eff')
}

function toggleFullscreenByShortcut(art: ArtPlayerInstance) {
  try {
    art.fullscreen = !art.fullscreen
    devLog('VideoPlayer', '快捷键切换原生全屏', { fullscreen: art.fullscreen })
  } catch (error) {
    console.warn('[VideoPlayer] 原生全屏切换失败，回退网页全屏', error)
    art.fullscreenWeb = !art.fullscreenWeb
    devLog('VideoPlayer', '快捷键切换网页全屏', { fullscreenWeb: art.fullscreenWeb })
  }
}

function promptRemotePlayback(art: ArtPlayerInstance | null): void {
  if (!art) {
    return
  }

  const remote = art.video?.remote
  if (!remote || typeof remote.prompt !== 'function') {
    art.notice.show = '当前浏览器不支持投屏'
    return
  }

  const promptStartAt = performance.now()

  remote.prompt().catch((error: unknown) => {
    const errorName = error instanceof DOMException ? error.name : ''

    if (errorName === 'NotAllowedError') {
      // Remote Playback 无法区分主动取消与直接拒绝；短于阈值按直接拒绝提示。
      if (performance.now() - promptStartAt > PROMPT_DISMISS_MIN_MS) {
        devLog('VideoPlayer', '用户取消投屏')
        return
      }
      console.warn('[VideoPlayer] 浏览器拒绝投屏请求', error)
      art.notice.show = '当前环境不可投屏'
      return
    }

    if (errorName === 'NotFoundError') {
      art.notice.show = '未发现可投屏的设备'
      return
    }

    console.warn('[VideoPlayer] 投屏失败', error)
    art.notice.show = errorName ? `投屏失败：${errorName}` : '投屏失败'
  })
}

/** 通过 getArt 读取当前实例，避免依赖 ArtPlayer 控件回调的 this 绑定。 */
function buildControls(
  options: CreatePlayerOptions,
  getArt: () => ArtPlayerInstance | null
): ArtControlItem[] {
  const { hasPrev, hasNext, onPlayPrev, onPlayNext } = options

  const controls: ArtControlItem[] = [
    {
      name: 'prev-video',
      position: 'left',
      index: 5,
      html: ICON_SKIP_PREV,
      tooltip: '上一集 (快捷键 [)',
      mounted(el) {
        if (!hasPrev) {
          el.classList.add('is-disabled')
        }
      },
      click() {
        if (hasPrev) onPlayPrev?.()
      },
    },
    {
      name: 'next-video',
      position: 'left',
      index: 6,
      html: ICON_SKIP_NEXT,
      tooltip: '下一集 (快捷键 ])',
      mounted(el) {
        if (!hasNext) {
          el.classList.add('is-disabled')
        }
      },
      click() {
        if (hasNext) onPlayNext?.()
      },
    },
  ]

  if (isRemotePlaybackSupported()) {
    controls.push({
      name: 'cast',
      position: 'right',
      index: 45,
      html: ICON_CAST,
      tooltip: '投屏',
      click() {
        promptRemotePlayback(getArt())
      },
    })
  }

  return controls
}

function buildResumeLayer(savedTime: number): ArtLayerItem | null {
  if (savedTime <= 0) return null

  const timeStr = formatClock(savedTime, { padHours: true })

  return {
    name: 'resume-toast',
    html: `<div class="resume-toast">
      <span>已定位至 ${timeStr}</span>
      <span class="restart-btn">从头播放</span>
    </div>`,
    style: {
      position: 'absolute',
      bottom: '60px',
      left: '16px',
      zIndex: '50',
    },
    mounted(el) {
      el.querySelector('.restart-btn')?.addEventListener('click', () => {
        el.dispatchEvent(new CustomEvent('resume-restart', { bubbles: true }))
      })
      setTimeout(() => {
        el.style.opacity = '0'
        el.style.transition = 'opacity 0.3s'
        setTimeout(() => {
          el.style.display = 'none'
        }, 300)
      }, 5000)
    },
  }
}

function doubleTapSeekPlugin(art: ArtPlayerInstance) {
  const SEEK_SECONDS = 10
  const DOUBLE_TAP_THRESHOLD = 300
  let lastTapTime = 0
  let lastTapX = 0
  let tapTimer: ReturnType<typeof setTimeout> | null = null

  const container = (art as unknown as { template: { $player: HTMLElement } }).template?.$player
  if (!container) return

  container.addEventListener(
    'touchend',
    (e: TouchEvent) => {
      const now = Date.now()
      const touch = e.changedTouches[0]
      if (!touch) return

      const rect = container.getBoundingClientRect()
      const x = touch.clientX - rect.left

      if (now - lastTapTime < DOUBLE_TAP_THRESHOLD && Math.abs(x - lastTapX) < 50) {
        if (tapTimer) {
          clearTimeout(tapTimer)
          tapTimer = null
        }
        e.preventDefault()

        const isLeft = x < rect.width / 2
        if (isLeft) {
          art.backward = SEEK_SECONDS
          art.notice.show = `快退 ${SEEK_SECONDS} 秒`
        } else {
          art.forward = SEEK_SECONDS
          art.notice.show = `快进 ${SEEK_SECONDS} 秒`
        }

        lastTapTime = 0
      } else {
        lastTapTime = now
        lastTapX = x

        if (tapTimer) clearTimeout(tapTimer)
        tapTimer = setTimeout(() => {
          tapTimer = null
        }, DOUBLE_TAP_THRESHOLD)
      }
    },
    { passive: false }
  )
}

export function useArtPlayer(memory: VideoMemory) {
  const fileDataStore = useFileDataStore()
  const storageConfigStore = useStorageConfigStore()

  const artInstance = shallowRef<ArtPlayerInstance | null>(null)

  let hlsInstance: HlsInstance | null = null
  let flvInstance: MpegtsPlayer | null = null

  let lastSaveTime = 0

  let stopMemorySync: (() => void) | null = null

  /** 生命周期序号：destroyPlayer 递增使其失效，异步创建流程据此丢弃已过期的续体 */
  let lifecycleSeq = 0

  const autoPlayNextVideo = memory.next
  const autoPlayVideo = memory.auto

  function destroyStreamInstances() {
    if (hlsInstance) {
      console.log('[VideoPlayer] 销毁 HLS 实例')
      hlsInstance.destroy()
      hlsInstance = null
    }
    if (flvInstance) {
      console.log('[VideoPlayer] 销毁 FLV 实例')
      flvInstance.destroy()
      flvInstance = null
    }
  }

  function destroyPlayer() {
    lifecycleSeq += 1
    destroyStreamInstances()
    if (stopMemorySync) {
      stopMemorySync()
      stopMemorySync = null
    }
    if (artInstance.value) {
      console.log('[VideoPlayer] 销毁 ArtPlayer 实例')
      try {
        const ret = artInstance.value.destroy(true)
        if (ret && typeof (ret as Promise<void>).then === 'function') {
          ;(ret as Promise<void>).catch((e) => {
            console.error('[VideoPlayer] 销毁 ArtPlayer 失败:', e)
          })
        }
      } catch (e) {
        console.error('[VideoPlayer] 销毁 ArtPlayer 失败:', e)
      }
      artInstance.value = null
    }
  }

  function createCustomTypeHandlers(
    videoUrl: string,
    deps: Pick<PlayerDependencies, 'Mpegts' | 'Hls'>
  ) {
    const { Mpegts, Hls } = deps
    const handlers: ArtPlayerOptions['customType'] = {}
    if (Mpegts) {
      handlers.flv = (video: HTMLVideoElement, url: string) => {
        const canUseMpegts = isMpegtsAvailable(Mpegts) && Mpegts.isSupported()

        if (canUseMpegts) {
          if (flvInstance) {
            flvInstance.destroy()
          }
          flvInstance = Mpegts.createPlayer({
            type: 'flv',
            url,
          })
          flvInstance.attachMediaElement(video)
          flvInstance.load()
        } else {
          console.warn('[VideoPlayer] mpegts.js 不可用或浏览器不支持播放格式：flv', Mpegts)
        }
      }
    }
    if (Hls) {
      handlers.m3u8 = (video: HTMLVideoElement, url: string) => {
        if (Hls.isSupported()) {
          if (hlsInstance) {
            hlsInstance.destroy()
          }
          hlsInstance = new Hls({
            xhrSetup: (xhr: XMLHttpRequest, hlsUrl: string) => {
              const fileName = getFileName(hlsUrl)
              // HLS 切片需要按文件名解析后端签名 URL。
              if (hlsUrl !== videoUrl) {
                const realUrl = fileDataStore.getFileUrlByName(fileName)
                xhr.open('GET', realUrl || hlsUrl, true)
              }
            },
          })
          hlsInstance.loadSource(url)
          hlsInstance.attachMedia(video)
        } else {
          const canPlay = video.canPlayType('application/vnd.apple.mpegurl')
          if (canPlay === 'probably' || canPlay === 'maybe') {
            video.src = url
          } else {
            console.warn('[VideoPlayer] 不支持播放格式：m3u8')
          }
        }
      }
    }
    return handlers
  }

  function buildSettings(subtitles: SubtitleItem[], onOpenMemory: () => void): SettingItem[] {
    const settings: SettingItem[] = [
      {
        name: 'auto-play',
        html: '自动播放',
        tooltip: autoPlayVideo.value ? '开启' : '关闭',
        icon: autoPlayIcon,
        switch: autoPlayVideo.value,
        onSwitch: (item) => {
          const nextState = !item.switch
          autoPlayVideo.value = nextState
          item.tooltip = nextState ? '开启' : '关闭'
          return nextState
        },
      },
      {
        // 全屏时播放列表面板不可见，所以这里必须保留一个入口。
        name: AUTO_PLAY_NEXT_SETTING,
        html: '自动播放下一个视频',
        tooltip: autoPlayNextVideo.value ? '开启' : '关闭',
        icon: autoPlayIcon,
        switch: autoPlayNextVideo.value,
        onSwitch: (item) => {
          const nextState = !item.switch
          autoPlayNextVideo.value = nextState
          item.tooltip = nextState ? '开启' : '关闭'
          return nextState
        },
      },
    ]

    if (subtitles.length > 0) {
      const subtitleSelector: SettingSwitchItem[] = subtitles.map((s) => ({
        html: s.name || s.html || '字幕',
        name: s.name || s.html,
        default: s.default || false,
      }))

      subtitleSelector.push({ html: '关闭字幕', name: '__off__' })

      settings.push({
        width: 200,
        html: '字幕',
        tooltip: subtitles[0]?.name || subtitles[0]?.html || '字幕',
        icon: subtitleIcon,
        selector: [
          {
            html: '显示字幕',
            tooltip: '显示',
            switch: true,
            onSwitch(item) {
              const art = artInstance.value
              if (!art) {
                return !item.switch
              }
              item.tooltip = item.switch ? '隐藏' : '显示'
              art.subtitle.show = !item.switch
              return !item.switch
            },
          },
          ...subtitleSelector,
        ],
        onSelect(item) {
          const art = artInstance.value
          if (!art) {
            return item.html
          }
          if (item.name === '__off__') {
            art.subtitle.show = false
          } else {
            const sub = subtitles.find((s) => (s.name || s.html) === item.name)
            if (sub?.url) {
              art.subtitle.show = true
              art.subtitle.url = sub.url
            }
          }
          return item.html
        },
      })
    }

    settings.push({
      name: 'video-memory',
      html: '记忆设置',
      onClick() {
        const art = artInstance.value
        if (art) {
          art.setting.show = false
          if (art.fullscreen) art.fullscreen = false
          if (art.fullscreenWeb) art.fullscreenWeb = false
        }
        onOpenMemory()
        return ''
      },
    })
    return settings
  }

  async function createPlayer(options: CreatePlayerOptions) {
    const {
      container,
      name,
      url,
      subtitles,
      danmukuUrl,
      hasDownload,
      hasSidebar,
      onEnded,
      onCanPlay,
      onError,
      onPlayPrev,
      onPlayNext,
      onToggleSidebar,
      onDownload,
    } = options

    destroyPlayer()
    const seq = lifecycleSeq
    memory.open(options.fileId)

    if (container) {
      container.innerHTML = ''
    }

    const videoType = detectVideoType(name)
    const { Artplayer, Mpegts, Hls, artplayerPluginDanmuku, artplayerPluginDocumentPip } =
      await loadPlayerDependencies(videoType, !!danmukuUrl)

    if (seq !== lifecycleSeq) {
      return null
    }

    const savedTime = getPlayHistory(url)

    const layers: ArtLayerItem[] = []
    const resumeLayer = buildResumeLayer(savedTime)
    if (resumeLayer) {
      layers.push(resumeLayer)
    }

    const artOptions: ArtPlayerOptions = {
      container: container as HTMLElement,
      title: name,
      url,
      type: videoType,
      setting: true,
      playbackRate: true,
      flip: true,
      fullscreen: true,
      fastForward: true,
      autoOrientation: true,
      aspectRatio: true,
      fullscreenWeb: true,
      theme: resolveThemeColor(),
      lock: true,
      subtitleOffset: true,
      miniProgressBar: true,
      autoplay: autoPlayVideo.value,
      whitelist: ['*'],
      airplay: true,
      moreVideoAttr: {
        'x5-video-player-type': 'h5',
        'x5-video-player-fullscreen': false,
        'x5-video-orientation': 'portraint',
      },
      customType: {},
      contextmenu: storageConfigStore.folderConfig.permission.download
        ? [{ html: '下载', click: () => window.open(url) }]
        : [],
      settings: buildSettings(subtitles, options.onOpenMemory),
      plugins: [],
      controls: buildControls(options, () => artInstance.value),
      layers,
    }

    artOptions.customType = createCustomTypeHandlers(url, { Mpegts, Hls })

    if (danmukuUrl && artplayerPluginDanmuku) {
      artOptions.plugins.push(
        artplayerPluginDanmuku({
          danmuku: danmukuUrl,
          // 禁止插件把窄屏弹幕栏移到舞台外，否则会被定高容器裁掉。
          width: 0,
        })
      )
    }

    artOptions.plugins.push(
      artplayerPluginDocumentPip({
        width: 480,
        height: 270,
        fallbackToVideoPiP: true,
        placeholder: '正在画中画模式播放…',
      })
    )

    const art = new Artplayer(artOptions)
    artInstance.value = art

    const storeArtSetting = art.storage.set.bind(art.storage)
    art.storage.set = (key, value) => {
      if (key !== 'volume') storeArtSetting(key, value)
    }
    const applySpeed = (speed: number) => {
      if (art.video.defaultPlaybackRate !== speed) art.video.defaultPlaybackRate = speed
      if (art.video.playbackRate !== speed) art.video.playbackRate = speed
    }
    const applyVolume = (volume: number) => {
      if (art.video.volume !== volume) art.video.volume = volume
    }
    applySpeed(memory.speed.value)
    applyVolume(memory.volume.value)
    const syncSwitch = (name: string, value: boolean) => {
      const item = art.setting.find(name)
      item.switch = value
      item.tooltip = value ? '开启' : '关闭'
    }
    const stops = [
      watch(memory.speed, applySpeed),
      watch(memory.volume, applyVolume),
      watch(autoPlayVideo, (value) => {
        art.video.autoplay = value
        syncSwitch('auto-play', value)
      }),
      watch(autoPlayNextVideo, (value) => syncSwitch(AUTO_PLAY_NEXT_SETTING, value)),
    ]
    stopMemorySync = () => stops.forEach((stop) => stop())
    art.on('video:ratechange', () => {
      if (
        seq === lifecycleSeq &&
        !art.plugins.fastForward?.state &&
        Artplayer.PLAYBACK_RATE.includes(art.video.playbackRate) &&
        art.video.playbackRate !== memory.speed.value
      )
        memory.speed.value = art.video.playbackRate
    })
    art.on('video:volumechange', () => {
      if (seq === lifecycleSeq && art.video.volume > 0 && art.video.volume !== memory.volume.value)
        memory.volume.value = art.video.volume
    })

    let reconnectAttempts = 0
    art.on('error', (_, attempt) => {
      reconnectAttempts = attempt
    })
    art.on('video:error', (event) => {
      if (reconnectAttempts >= Artplayer.RECONNECT_TIME_MAX) onError?.(art.video.error ?? event)
    })
    art.on('video:canplay', () => {
      reconnectAttempts = 0
      onCanPlay?.()
    })

    art.on('destroy', () => {
      console.log('[VideoPlayer] ArtPlayer destroy 事件触发')
      if (art.currentTime > 0 && art.duration > 0) {
        const remaining = art.duration - art.currentTime
        savePlayHistory(url, remaining < 5 ? 0 : art.currentTime)
      }
      destroyStreamInstances()
    })

    art.on('ready', () => {
      console.log('[VideoPlayer] 播放器就绪:', name)
      if (savedTime > 0 && art.duration > 0 && savedTime < art.duration - 5) {
        art.currentTime = savedTime
        console.log('[VideoPlayer] 恢复播放进度:', savedTime, '秒')
      }

      const playerEl = (art as unknown as { template: { $player: HTMLElement } }).template?.$player
      if (playerEl) {
        const restartHandler = () => {
          art.currentTime = 0
          try {
            art.layers.remove('resume-toast')
          } catch {
            // layer 可能已被移除
          }
          playerEl.removeEventListener('resume-restart', restartHandler)
        }
        playerEl.addEventListener('resume-restart', restartHandler)
      }

      const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0
      if (isTouchDevice) {
        doubleTapSeekPlugin(art)
      }
    })

    art.on('video:timeupdate', () => {
      const now = Math.floor(art.currentTime)
      if (now > 0 && now !== lastSaveTime && now % HISTORY_SAVE_INTERVAL === 0) {
        lastSaveTime = now
        savePlayHistory(url, art.currentTime)
      }
    })

    art.on('video:ended', () => {
      console.log('[VideoPlayer] 视频播放结束:', name)
      savePlayHistory(url, 0)
      if (autoPlayNextVideo.value) {
        onEnded?.()
      }
    })

    art.on('keydown', (payload: unknown) => {
      const event = payload as KeyboardEvent
      if (event.defaultPrevented || event.repeat || isEditableTarget(event.target)) {
        return
      }
      if (event.ctrlKey || event.metaKey || event.altKey) {
        return
      }

      if (event.key === '[') {
        event.preventDefault()
        console.debug('[VideoPlayer] 快捷键触发：上一集')
        onPlayPrev?.()
      } else if (event.key === ']') {
        event.preventDefault()
        console.debug('[VideoPlayer] 快捷键触发：下一集')
        onPlayNext?.()
      } else if (event.key.toLowerCase() === 'd' && hasDownload) {
        event.preventDefault()
        console.debug('[VideoPlayer] 快捷键触发：下载')
        onDownload?.()
      } else if (event.key.toLowerCase() === 'p' && hasSidebar) {
        event.preventDefault()
        console.debug('[VideoPlayer] 快捷键触发：播放列表')
        onToggleSidebar?.()
      } else if (event.key === 'Enter') {
        event.preventDefault()
        console.debug('[VideoPlayer] 快捷键触发：全屏切换')
        toggleFullscreenByShortcut(art)
      }
    })

    if (subtitles.length > 0 && subtitles[0].url) {
      art.subtitle.url = subtitles[0].url
      art.subtitle.show = true
    }

    return art
  }

  return {
    artInstance,
    autoPlayNextVideo,
    autoPlayVideo,
    createPlayer,
    destroyPlayer,
  }
}
