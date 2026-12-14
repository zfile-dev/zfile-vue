<template>
  <Teleport to="body">
    <Transition name="upload-widget">
      <div
        v-if="showWidget"
        ref="widgetRef"
        class="zf-upload-widget"
        :class="{
          'zf-upload-widget--dragging': dragging,
          'zf-upload-widget--mobile': isMobileView,
        }"
        :style="widgetStyle"
        data-testid="upload-floating-widget"
        @mouseenter="pauseCountdown"
        @mouseleave="resumeCountdown"
      >
        <div
          ref="dragHandleRef"
          class="zf-upload-widget__header"
          role="button"
          tabindex="0"
          :aria-expanded="listOpen"
          @click="handleHeaderClick"
          @keydown.enter.self.prevent="toggleList"
          @keydown.space.self.prevent="toggleList"
        >
          <span
            class="zf-upload-widget__state-icon"
            :class="`zf-upload-widget__state-icon--${tone}`"
          >
            <i-heroicons-check v-if="tone === 'done'" class="h-4 w-4" />
            <i-heroicons-exclamation-circle v-else-if="tone === 'danger'" class="h-4 w-4" />
            <i-heroicons-signal-slash v-else-if="phase === 'offline'" class="h-4 w-4" />
            <i-heroicons-pause v-else-if="tone === 'warning'" class="h-4 w-4" />
            <i-heroicons-arrow-up-tray v-else class="h-4 w-4" />
          </span>
          <div class="min-w-0 flex-1">
            <div class="truncate text-sm font-semibold text-primary">{{ headerTitle }}</div>
            <div class="zf-upload-widget__sub">
              <template v-if="tone === 'danger' && phase !== 'attention' && counts.attention">
                <template v-if="counts.error">
                  <span class="h-1.5 w-1.5 shrink-0 rounded-full bg-danger" />
                  <span>{{ counts.error }} 项失败</span>
                </template>
                <span v-if="counts.error && counts.conflict">·</span>
                <template v-if="counts.conflict">
                  <span class="h-1.5 w-1.5 shrink-0 rounded-full bg-warning" />
                  <span>{{ counts.conflict }} 项同名冲突</span>
                </template>
              </template>
              <span v-else class="truncate">{{ headerSubtext }}</span>
            </div>
          </div>
          <button
            type="button"
            class="zf-icon-btn zf-icon-btn--sm"
            aria-label="展开上传弹窗"
            title="展开上传弹窗"
            @pointerdown.stop
            @click.stop="expandUpload"
          >
            <i-heroicons-arrows-pointing-out class="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            class="zf-icon-btn zf-icon-btn--sm"
            :aria-label="listOpen ? '收起列表' : '展开列表'"
            :title="listOpen ? '收起列表' : '展开列表'"
            @pointerdown.stop
            @click.stop="toggleList"
          >
            <i-heroicons-chevron-down
              class="zf-upload-widget__chevron h-3.5 w-3.5"
              :class="{ 'zf-upload-widget__chevron--collapsed': !listOpen }"
            />
          </button>
          <button
            type="button"
            class="zf-icon-btn zf-icon-btn--sm"
            aria-label="关闭"
            :title="hasActiveTasks ? '关闭（上传会在后台继续）' : '关闭'"
            @pointerdown.stop
            @click.stop="closeWidget"
          >
            <i-heroicons-x-mark class="h-3.5 w-3.5" />
          </button>
          <div class="zf-upload-widget__bar" :class="`zf-upload-widget__bar--${barTone}`">
            <i :style="barTone === 'indeterminate' ? undefined : { width: `${overallPercent}%` }" />
          </div>
        </div>

        <template v-if="listOpen">
          <div v-if="phase === 'preparing'" class="zf-upload-widget__prep">
            文件读取完成后会自动开始上传
          </div>
          <template v-else>
            <div class="zf-upload-widget__list">
              <UploadTaskItem
                v-for="task in previewTasks"
                :key="task.index"
                :task="task"
                :current-dir="currentDir"
                compact
              />
            </div>
            <div class="zf-upload-widget__footer">
              <button
                type="button"
                class="zf-btn-action zf-upload-widget__link"
                @click="expandUpload"
              >
                查看全部 {{ formatCount(counts.total) }} 项
              </button>
              <span class="flex-1" />
              <el-button v-if="phase === 'done'" size="small" @click="autoDismissWidget">
                关闭
              </el-button>
              <el-button
                v-else-if="counts.conflict"
                size="small"
                type="primary"
                @click="resolveAllConflictUploads"
              >
                处理冲突
              </el-button>
              <el-button
                v-else-if="phase === 'attention'"
                size="small"
                type="primary"
                @click="retryAllErrorUploads"
              >
                <i-heroicons-arrow-path class="mr-1 h-3.5 w-3.5" />全部重试
              </el-button>
              <el-button v-else-if="counts.error" size="small" type="primary" @click="expandUpload">
                去处理
              </el-button>
              <el-button
                v-else-if="phase === 'paused'"
                size="small"
                type="primary"
                @click="resumeAllUploadTask"
              >
                <i-heroicons-play class="mr-1 h-3.5 w-3.5" />全部继续
              </el-button>
              <el-button v-else-if="phase === 'uploading'" size="small" @click="pauseAllUploadTask">
                <i-heroicons-pause class="mr-1 h-3.5 w-3.5" />全部暂停
              </el-button>
            </div>
          </template>
        </template>

        <div v-if="isCountingDown" class="zf-upload-widget__countdown">
          <i :class="{ 'zf-upload-widget__countdown--paused': countdownPaused }" />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { formatCount } from '~/composables/file/upload/formatCount'
import { useDraggable, useEventListener, useResizeObserver } from '@vueuse/core'
import UploadTaskItem from '~/components/file/upload/UploadTaskItem.vue'
import { isMobile as isMobileView } from '~/utils'
import useFileUpload from '~/composables/file/upload/useFileUpload'
import useUploadPresentation from '~/composables/file/upload/useUploadPresentation'

const {
  minimized,
  hasTasks,
  hasActiveTasks,
  uploadPreparing,
  expandUpload,
  dismissWidget,
  clearALlFinishedUploadFile,
  resolveAllConflictUploads,
  retryAllErrorUploads,
  resumeAllUploadTask,
  pauseAllUploadTask,
} = useFileUpload()
const {
  groups,
  counts,
  phase,
  overallPercent,
  totalEtaText,
  totalSpeedText,
  totalSizeText,
  currentDir,
} = useUploadPresentation()

const showWidget = computed(() => minimized.value && (hasTasks.value || !!uploadPreparing.value))
const listOpen = ref(!isMobileView.value)

const tone = computed<'primary' | 'warning' | 'danger' | 'done'>(() => {
  if (phase.value === 'done') {
    return 'done'
  }
  if (phase.value !== 'preparing' && counts.value.attention > 0) {
    return 'danger'
  }
  if (phase.value === 'paused' || phase.value === 'offline') {
    return 'warning'
  }
  return 'primary'
})

const barTone = computed(() => {
  if (phase.value === 'preparing' || phase.value === 'relay') {
    return 'indeterminate'
  }
  if (phase.value === 'done') {
    return 'done'
  }
  if (phase.value === 'paused' || phase.value === 'offline') {
    return 'paused'
  }
  return 'active'
})

const shortEta = (eta: string) => eta.replace(/^(\d+分)\d+秒$/, '$1')

const headerTitle = computed(() => {
  const c = counts.value
  switch (phase.value) {
    case 'preparing':
      return '正在准备上传'
    case 'relay':
      return `等待服务器确认 · ${formatCount(c.relay)} 项`
    case 'done':
      return `已上传 ${formatCount(c.finished - c.skipped)} 项`
    case 'attention':
      return c.conflict ? `${c.attention} 项需要处理` : `${c.error} 项上传失败`
    case 'offline':
      return '网络已断开'
    case 'paused':
      return '已暂停'
    default:
      return c.attention ? `${c.attention} 项需要处理` : `正在上传 ${formatCount(c.active)} 项`
  }
})

const headerSubtext = computed(() => {
  const c = counts.value
  switch (phase.value) {
    case 'preparing':
      if (uploadPreparing.value?.phase === 'check') {
        return '正在检查同名文件…'
      }
      if (uploadPreparing.value?.phase === 'folder') {
        return '正在创建文件夹…'
      }
      return '正在读取文件…'
    case 'relay':
      return `已传 ${totalSizeText.value}`
    case 'done':
      return c.skipped
        ? `${c.skipped} 项已跳过 · 共 ${totalSizeText.value}`
        : `共 ${totalSizeText.value}`
    case 'attention':
      return `其余 ${formatCount(c.finished)} 项已完成`
    case 'offline':
      return `恢复后自动继续 · ${formatCount(c.active)} 项未完成`
    case 'paused':
      return `${formatCount(c.paused)} 项未完成 · 已传 ${overallPercent.value}%`
    default:
      if (!totalEtaText.value) {
        return '正在计算剩余时间…'
      }
      return `还剩 ${shortEta(totalEtaText.value)}${totalSpeedText.value ? ` · ${totalSpeedText.value}` : ''}`
  }
})

const previewTasks = computed(() => {
  const g = groups.value
  if (phase.value === 'done') {
    return g.finished.slice(0, 4)
  }
  return [...g.attention, ...g.uploading, ...g.paused, ...g.queued, ...g.finished].slice(0, 4)
})

const toggleList = () => {
  listOpen.value = !listOpen.value
}

const AUTO_HIDE_DELAY = 3000
let autoHideTimer: ReturnType<typeof setTimeout> | null = null
const isCountingDown = ref(false)
const countdownPaused = ref(false)

const cancelCountdown = () => {
  if (autoHideTimer) {
    clearTimeout(autoHideTimer)
    autoHideTimer = null
  }
  isCountingDown.value = false
  countdownPaused.value = false
}

const autoDismissWidget = () => {
  cancelCountdown()
  clearALlFinishedUploadFile()
  dismissWidget()
}

const startCountdown = () => {
  cancelCountdown()
  isCountingDown.value = true
  autoHideTimer = setTimeout(() => {
    isCountingDown.value = false
    if (phase.value === 'done' && minimized.value) {
      autoDismissWidget()
    }
  }, AUTO_HIDE_DELAY)
}

const pauseCountdown = () => {
  if (!isCountingDown.value || isMobileView.value) {
    return
  }
  if (autoHideTimer) {
    clearTimeout(autoHideTimer)
    autoHideTimer = null
  }
  countdownPaused.value = true
}

const resumeCountdown = () => {
  if (!countdownPaused.value) {
    return
  }
  startCountdown()
}

const closeWidget = () => {
  if (phase.value === 'done') {
    autoDismissWidget()
    return
  }
  dismissWidget()
}

watch([showWidget, phase], ([visible, currentPhase]) => {
  if (!visible || currentPhase !== 'done') {
    cancelCountdown()
    return
  }
  startCountdown()
})

onBeforeUnmount(() => {
  cancelCountdown()
})

const widgetRef = ref<HTMLElement | null>(null)
const dragHandleRef = ref<HTMLElement | null>(null)
const desktopPositionReady = ref(false)
const VIEWPORT_MARGIN = 12
let dragMoved = false
let lastHeight = 0

const clampToViewport = () => {
  if (!widgetRef.value || isMobileView.value) {
    return
  }

  const rect = widgetRef.value.getBoundingClientRect()
  const vw = window.innerWidth
  const vh = window.innerHeight

  const maxX = Math.max(VIEWPORT_MARGIN, vw - rect.width - VIEWPORT_MARGIN)
  const maxY = Math.max(VIEWPORT_MARGIN, vh - rect.height - VIEWPORT_MARGIN)

  x.value = Math.min(Math.max(x.value, VIEWPORT_MARGIN), maxX)
  y.value = Math.min(Math.max(y.value, VIEWPORT_MARGIN), maxY)
}

const { x, y, isDragging } = useDraggable(widgetRef, {
  handle: dragHandleRef,
  disabled: isMobileView,
  preventDefault: true,
  initialValue: {
    x: 0,
    y: 0,
  },
  onStart: () => {
    dragMoved = false
  },
  onMove: () => {
    dragMoved = true
  },
  onEnd: () => {
    clampToViewport()
  },
})

const dragging = computed(() => isDragging.value)

const handleHeaderClick = () => {
  if (dragMoved) {
    dragMoved = false
    return
  }
  toggleList()
}

const initDesktopPosition = async () => {
  if (isMobileView.value || !showWidget.value) {
    return
  }

  await nextTick()

  const widgetEl = widgetRef.value
  if (!widgetEl) {
    return
  }

  if (!desktopPositionReady.value) {
    const rect = widgetEl.getBoundingClientRect()
    x.value = Math.max(VIEWPORT_MARGIN, rect.left)
    y.value = Math.max(VIEWPORT_MARGIN, rect.top)
    desktopPositionReady.value = true
    await nextTick()
  }

  clampToViewport()
}

watch([showWidget, isMobileView], ([visible, mobile]) => {
  if (!visible) {
    lastHeight = 0
  }
  if (!visible || mobile) {
    return
  }
  initDesktopPosition()
})

useResizeObserver(widgetRef, () => {
  if (!showWidget.value || isMobileView.value || !desktopPositionReady.value || !widgetRef.value) {
    return
  }
  const rect = widgetRef.value.getBoundingClientRect()
  if (lastHeight && rect.height !== lastHeight && !isDragging.value) {
    const bottom = y.value + lastHeight
    y.value = bottom - rect.height
  }
  lastHeight = rect.height
  nextTick(() => {
    clampToViewport()
  })
})

useEventListener(window, 'resize', () => {
  if (!showWidget.value || isMobileView.value || !desktopPositionReady.value) {
    return
  }
  clampToViewport()
})

const widgetStyle = computed(() => {
  if (isMobileView.value || !desktopPositionReady.value) return {}
  return {
    left: `${x.value}px`,
    top: `${y.value}px`,
    right: 'auto',
    bottom: 'auto',
  }
})
</script>

<style scoped>
.zf-upload-widget {
  @apply fixed bottom-6 right-6 z-[2500] w-[360px] overflow-hidden rounded-zf-lg bg-overlay ring-1 ring-inset ring-border-light;
  box-shadow: var(--el-box-shadow);
  transition: box-shadow 0.2s ease;
}

.zf-upload-widget--dragging {
  box-shadow: var(--el-box-shadow-dark);
}

.zf-upload-widget--mobile {
  @apply bottom-3 left-3 right-3 w-auto;
}

.zf-upload-widget__header {
  @apply relative flex cursor-pointer select-none items-center gap-2.5 py-3 pl-3.5 pr-2;
  touch-action: none;
}

.zf-upload-widget--dragging .zf-upload-widget__header {
  @apply cursor-grabbing;
}

.zf-upload-widget--mobile .zf-upload-widget__header {
  touch-action: auto;
}

.zf-upload-widget__state-icon {
  @apply grid h-7 w-7 shrink-0 place-items-center rounded-zf-md bg-zp/10 text-zp;
}

.zf-upload-widget__state-icon--warning {
  @apply bg-warning-soft text-warning;
}

.zf-upload-widget__state-icon--danger {
  @apply bg-danger-soft text-danger;
}

.zf-upload-widget__state-icon--done {
  @apply bg-success-soft text-success;
}

.zf-upload-widget__sub {
  @apply flex min-w-0 items-center gap-1.5 whitespace-nowrap text-xs text-secondary;
}

.zf-upload-widget__chevron {
  transition: transform 0.18s ease;
}

.zf-upload-widget__chevron--collapsed {
  transform: rotate(180deg);
}

.zf-upload-widget__bar {
  @apply absolute inset-x-0 bottom-0 h-0.5 overflow-hidden bg-border-light;
}

.zf-upload-widget__bar > i {
  @apply block h-full bg-zp;
  transition: width 0.3s linear;
}

.zf-upload-widget__bar--paused > i {
  @apply bg-warning;
}

.zf-upload-widget__bar--done > i {
  @apply bg-success;
}

.zf-upload-widget__bar--indeterminate > i {
  @apply zf-progress-indeterminate;
}

.zf-upload-widget__list {
  @apply border-t border-border-light px-1.5 py-1;
}

.zf-upload-widget__footer {
  @apply flex items-center gap-2 border-t border-border-light py-2 pl-3.5 pr-2.5 text-[13px];
}

.zf-upload-widget__link {
  @apply rounded-zf-sm p-1 font-medium text-zp hover:underline;
}

.zf-upload-widget__prep {
  @apply border-t border-border-light px-3.5 pb-3.5 pt-2.5 text-[13px] text-secondary;
}

.zf-upload-widget__countdown {
  @apply h-0.5 bg-border-light;
}

.zf-upload-widget__countdown > i {
  @apply zf-progress-countdown bg-success;
}

.zf-upload-widget__countdown > i.zf-upload-widget__countdown--paused {
  animation: none;
}

.upload-widget-enter-active {
  transition:
    opacity 0.22s cubic-bezier(0.2, 0.8, 0.2, 1),
    transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.upload-widget-leave-active {
  transition:
    opacity 0.16s ease-in,
    transform 0.16s ease-in;
}

.upload-widget-enter-from,
.upload-widget-leave-to {
  opacity: 0;
  transform: translateY(12px);
}

@media (prefers-reduced-motion: reduce) {
  .upload-widget-enter-active,
  .upload-widget-leave-active {
    transition: none;
  }
}
</style>
