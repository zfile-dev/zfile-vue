<template>
  <Transition
    v-if="isMobile"
    appear
    enter-active-class="transition duration-300 ease-out"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-active-class="transition duration-200 ease-in"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
  >
    <div v-if="taskStore.visible" class="fixed inset-0 z-modal flex items-center justify-center">
      <div class="zf-scrim absolute inset-0" aria-hidden="true" />

      <div
        class="zf-download-task zf-download-task--mobile relative mx-6 flex w-full max-w-sm flex-col overflow-hidden rounded-zf-lg bg-surface shadow-2xl"
        :class="statusClass"
        role="dialog"
        aria-modal="true"
        aria-labelledby="zf-download-task-title"
      >
        <div class="shrink-0 px-5 pb-1 pt-5">
          <div class="flex items-center gap-2.5">
            <div
              class="zf-download-task__icon flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
            >
              <i-heroicons-arrow-down-tray
                v-if="!isFinished"
                class="zf-download-task__accent h-4 w-4"
              />
              <i-heroicons-check-circle-solid
                v-else-if="isSuccess"
                class="zf-download-task__accent h-4 w-4"
              />
              <i-heroicons-exclamation-triangle-solid
                v-else-if="isPartial"
                class="zf-download-task__accent h-4 w-4"
              />
              <i-heroicons-exclamation-circle-solid
                v-else
                class="zf-download-task__accent h-4 w-4"
              />
            </div>
            <div id="zf-download-task-title" class="min-w-0 flex-1">
              <div class="text-base font-semibold text-primary">{{ headerTitle }}</div>
            </div>
            <span
              v-if="showPercent"
              class="zf-download-task__percent zf-download-task__accent text-lg font-bold"
            >
              {{ Math.round(taskStore.progress) }}%
            </span>
          </div>
        </div>

        <section
          class="zf-download-task__body zf-scrollbar flex-1"
          aria-label="下载任务详情"
          tabindex="0"
        >
          <div class="space-y-2.5 px-5 py-4">
            <DownloadTaskSteps v-if="taskStore.isActive" :current="stepIndex" />
            <div class="h-2 w-full overflow-hidden rounded-full bg-page">
              <div
                v-if="indeterminate"
                class="zf-download-task__indeterminate h-full w-full rounded-full"
              />
              <div
                v-else
                class="zf-download-task__progress-value h-full rounded-full transition-[width] duration-300 ease-out"
                :style="{ width: `${taskStore.progress}%` }"
              />
            </div>
            <div class="break-words text-xs text-secondary">{{ summaryText }}</div>
            <div
              v-if="taskStore.currentFileName && !isFinished"
              class="truncate text-xs text-placeholder"
              :title="taskStore.currentFileName"
            >
              {{ taskStore.currentFileName }}
            </div>
            <div
              v-if="showCurrentElapsed"
              class="text-xs tabular-nums text-secondary"
              :title="DOWNLOAD_DURATION_HELP"
            >
              当前文件已处理 {{ formatDownloadDuration(currentElapsed) }}
            </div>
            <div v-if="isPartial" class="text-xs text-secondary">{{ completionText }}</div>
            <ZStatusBadge v-if="skippedCount > 0 && !isFinished" type="warning">
              已跳过 {{ skippedCount }}
            </ZStatusBadge>
          </div>

          <DownloadTaskFailures
            v-if="skippedCount > 0"
            class="border-t border-border-light px-5 py-3"
            :items="taskStore.failedFiles"
            :title="failedTitle"
            :package-name="taskStore.packageName"
          />
        </section>

        <div
          v-if="isSuccess"
          class="zf-progress-countdown zf-download-task__progress-value h-0.5"
        />

        <div
          class="grid shrink-0 border-t border-border-light"
          :class="isFinished ? '' : 'grid-cols-2'"
        >
          <button
            v-if="!isFinished"
            type="button"
            class="w-full py-3 text-sm text-secondary transition-colors hover:bg-zf-hover"
            @click="cancelTask"
          >
            取消
          </button>
          <button
            type="button"
            class="zf-download-task__close-action w-full py-3 text-sm font-medium transition-colors"
            :class="isFinished ? '' : 'border-l border-border-light'"
            @click="isFinished ? closePanel() : hidePanel()"
          >
            {{ isFinished ? '关闭' : '后台继续' }}
          </button>
        </div>
      </div>
    </div>
  </Transition>

  <Transition
    v-else
    appear
    enter-active-class="transition duration-300 ease-out"
    enter-from-class="translate-y-8 opacity-0"
    enter-to-class="translate-y-0 opacity-100"
    leave-active-class="transition duration-200 ease-in"
    leave-from-class="translate-y-0 opacity-100"
    leave-to-class="translate-y-8 opacity-0"
  >
    <div
      v-if="taskStore.visible"
      class="zf-download-task fixed right-4 z-modal w-72 overflow-hidden rounded-zf-md border border-border bg-surface shadow-lg"
      :class="statusClass"
      :style="{ bottom: panelBottom }"
      @keydown.esc.stop.prevent="taskStore.expanded = false"
    >
      <div class="zf-download-task__header flex select-none items-center gap-1 px-3 py-2">
        <button
          type="button"
          class="zf-download-task__accent flex min-w-0 flex-1 items-center justify-between gap-2 text-left text-sm font-medium outline-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-zp"
          :aria-expanded="taskStore.expanded"
          :aria-label="(taskStore.expanded ? '收起' : '展开') + '下载任务'"
          @click="taskStore.expanded = !taskStore.expanded"
        >
          <span class="flex min-w-0 items-center gap-2">
            <i-heroicons-arrow-down-tray v-if="!isFinished" class="h-4 w-4" />
            <i-heroicons-check-circle v-else-if="isSuccess" class="h-4 w-4" />
            <i-heroicons-exclamation-triangle v-else-if="isPartial" class="h-4 w-4" />
            <i-heroicons-exclamation-circle v-else class="h-4 w-4" />
            <span class="truncate">{{ headerTitle }}</span>
          </span>
          <span class="flex items-center gap-1">
            <span
              v-if="!taskStore.expanded && showPercent"
              class="zf-download-task__percent text-xs"
            >
              {{ Math.round(taskStore.progress) }}%
            </span>
            <i-heroicons-chevron-down
              class="h-3.5 w-3.5 transition-transform"
              :class="{ 'rotate-180': !taskStore.expanded }"
            />
          </span>
        </button>
        <button
          v-if="isFinished"
          type="button"
          class="zf-btn-action zf-download-task__accent rounded-zf-sm p-0.5 hover:bg-zf-hover"
          aria-label="关闭下载任务面板"
          @click="closePanel"
        >
          <i-heroicons-x-mark class="h-3.5 w-3.5" />
        </button>
      </div>

      <div
        class="grid transition-[grid-template-rows] duration-200"
        :class="taskStore.expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'"
        :inert="!taskStore.expanded"
      >
        <div class="overflow-hidden">
          <section
            class="zf-download-task__body zf-download-task__body--desktop zf-scrollbar space-y-2 px-3 pb-3 pt-2"
            aria-label="下载任务详情"
            tabindex="0"
          >
            <DownloadTaskSteps v-if="taskStore.isActive" :current="stepIndex" />

            <div class="h-1.5 w-full overflow-hidden rounded-full bg-page">
              <div
                v-if="indeterminate"
                class="zf-download-task__indeterminate h-full w-full rounded-full"
              />
              <div
                v-else
                class="zf-download-task__progress-value h-full rounded-full transition-[width] duration-300 ease-out"
                :style="{ width: `${taskStore.progress}%` }"
              />
            </div>

            <div class="flex items-center justify-between gap-2 text-xs text-secondary">
              <span class="min-w-0 break-words">{{ summaryText }}</span>
              <span v-if="showPercent" class="zf-download-task__percent"
                >{{ Math.round(taskStore.progress) }}%</span
              >
            </div>

            <div
              v-if="taskStore.currentFileName && !isFinished"
              class="truncate text-xs text-placeholder"
              :title="taskStore.currentFileName"
            >
              {{ taskStore.currentFileName }}
            </div>

            <div
              v-if="showCurrentElapsed"
              class="text-xs tabular-nums text-secondary"
              :title="DOWNLOAD_DURATION_HELP"
            >
              当前文件已处理 {{ formatDownloadDuration(currentElapsed) }}
            </div>
            <div v-if="isPartial" class="text-xs text-secondary">{{ completionText }}</div>
            <div v-if="taskStore.isActive" class="flex items-center justify-between text-xs">
              <ZStatusBadge v-if="skippedCount > 0" type="warning">
                已跳过 {{ skippedCount }}
              </ZStatusBadge>
              <span v-else />
              <button
                type="button"
                class="zf-btn-action text-zp hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
                @click="cancelTask"
              >
                取消
              </button>
            </div>

            <DownloadTaskFailures
              v-if="skippedCount > 0"
              class="border-t border-border-light pt-2"
              :items="taskStore.failedFiles"
              :title="failedTitle"
              :package-name="taskStore.packageName"
            />
          </section>
        </div>
      </div>

      <div v-if="isSuccess" class="zf-progress-countdown zf-download-task__progress-value h-0.5" />
    </div>
  </Transition>
</template>

<script setup lang="ts">
import DownloadTaskSteps from '~/components/common/DownloadTaskSteps.vue'
import DownloadTaskFailures from '~/components/common/DownloadTaskFailures.vue'
import {
  DOWNLOAD_DIAGNOSTICS_MIN_MS,
  DOWNLOAD_DURATION_HELP,
  formatDownloadDuration,
} from '~/utils/download-task'
import { useModalLayerRegistration } from '~/composables/useModalLayer'
import { useDialogBackClose } from '~/components/common/dialog/useDialogBackClose'
import useDownloadTaskStore from '~/stores/download-task'
import useUiLayoutStore from '~/stores/ui-layout'
import { isMobile } from '~/utils'

const toast = useToast()
const taskStore = useDownloadTaskStore()
const hidePanel = () => {
  taskStore.visible = false
}
useModalLayerRegistration(() => taskStore.visible && isMobile.value, {
  source: 'download-task-panel',
  onEscape: hidePanel,
})
useDialogBackClose({
  visible: () => taskStore.visible,
  close: hidePanel,
})
const uiLayoutStore = useUiLayoutStore()

const isFinished = computed(
  () =>
    taskStore.status === 'success' || taskStore.status === 'partial' || taskStore.status === 'error'
)
const isSuccess = computed(() => taskStore.status === 'success')
const isPartial = computed(() => taskStore.status === 'partial')

const stepIndex = computed(() => {
  if (taskStore.status === 'processing') return 1
  if (taskStore.status === 'zipping') return 2
  return 0
})
const indeterminate = computed(
  () => taskStore.status === 'preparing' || taskStore.status === 'zipping'
)
const showPercent = computed(() => taskStore.status === 'processing')
const skippedCount = computed(() => taskStore.failedFiles.length)
const currentNow = ref(performance.now())
const { pause, resume } = useIntervalFn(() => (currentNow.value = performance.now()), 200, {
  immediate: false,
})
watch(
  () => taskStore.currentFileStartedAt,
  (startedAt) => {
    currentNow.value = performance.now()
    if (startedAt === null) pause()
    else resume()
  },
  { immediate: true }
)
const currentElapsed = computed(() =>
  taskStore.currentFileStartedAt === null
    ? 0
    : Math.max(0, currentNow.value - taskStore.currentFileStartedAt)
)
const showCurrentElapsed = computed(
  () => taskStore.status === 'processing' && currentElapsed.value >= DOWNLOAD_DIAGNOSTICS_MIN_MS
)
const completionText = computed(() => {
  const fileCount = taskStore.failedFiles.filter((item) => item.kind === 'file').length
  const folderCount = skippedCount.value - fileCount
  const parts = [`${taskStore.totalFiles - fileCount} 个文件成功`]
  if (fileCount) parts.push(`${fileCount} 个已跳过`)
  if (folderCount) parts.push(`${folderCount} 个文件夹未读取`)
  return parts.join(' · ')
})

const failedTitle = computed(() => {
  const kinds = new Set(taskStore.failedFiles.map((item) => item.kind))
  if (kinds.size > 1) return '未包含的内容'
  return kinds.has('folder') ? '未读取的文件夹' : '失败文件'
})

const summaryText = computed(() => {
  switch (taskStore.status) {
    case 'preparing': {
      const found = `已发现 ${taskStore.foundFiles} 个文件`
      return taskStore.currentDir ? `${found} · 正在读取 ${taskStore.currentDir}` : found
    }
    case 'processing': {
      const count = `${taskStore.processedFiles} / ${taskStore.totalFiles} 个文件`
      return taskStore.progress > 0 && taskStore.statusText
        ? `${count} · ${taskStore.statusText}`
        : count
    }
    case 'partial':
      return taskStore.statusText
    case 'zipping':
      return '正在生成 ZIP，请勿关闭页面'
    default:
      return taskStore.statusText
  }
})

function cancelTask() {
  taskStore.abort()
  toast.info('已取消打包')
}

let autoCloseTimer: ReturnType<typeof setTimeout> | null = null
watch(isSuccess, (val) => {
  if (autoCloseTimer) {
    clearTimeout(autoCloseTimer)
    autoCloseTimer = null
  }
  if (val) {
    autoCloseTimer = setTimeout(() => taskStore.reset(), 3000)
  }
})

function closePanel() {
  if (autoCloseTimer) {
    clearTimeout(autoCloseTimer)
    autoCloseTimer = null
  }
  taskStore.reset()
}

onBeforeUnmount(() => {
  if (autoCloseTimer) clearTimeout(autoCloseTimer)
})

const headerTitle = computed(() => {
  switch (taskStore.status) {
    case 'success':
      return '打包完成'
    case 'partial':
      return '部分完成'
    case 'error':
      return '打包失败'
    default:
      return '打包下载中'
  }
})

const statusClass = computed(() => {
  if (taskStore.status === 'success') return 'zf-download-task--success'
  if (taskStore.status === 'partial') return 'zf-download-task--partial'
  if (taskStore.status === 'error') return 'zf-download-task--error'
  return 'zf-download-task--progress'
})

const panelBottom = computed(() => {
  const audioOffset = uiLayoutStore.audioDockHeight
  const base = 16
  return `${base + audioOffset}px`
})
</script>

<style scoped>
.zf-download-task {
  --zf-download-task-accent: var(--el-color-primary);
  --zf-download-task-text: rgb(var(--zf-text-zp-rgb));
  --zf-download-task-soft: var(--el-color-primary-light-9);
}

.zf-download-task--mobile {
  max-height: min(34rem, calc(100svh - 48px));
}

.zf-download-task__body {
  @apply min-h-0 overflow-y-auto overscroll-contain focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-zp;
  --zf-scrollbar-size: 8px;

  @supports not selector(::-webkit-scrollbar) {
    scrollbar-width: thin;
    scrollbar-color: var(--zf-scrollbar-thumb-bg) transparent;
  }
}

.zf-download-task__body--desktop {
  max-height: min(26rem, calc(100svh - 92px - v-bind(panelBottom)));
}

.zf-download-task--success {
  --zf-download-task-accent: var(--el-color-success);
  --zf-download-task-text: rgb(var(--zf-text-success-rgb));
  --zf-download-task-soft: var(--el-color-success-light-9);
}

.zf-download-task--partial {
  --zf-download-task-accent: var(--el-color-warning);
  --zf-download-task-text: rgb(var(--zf-text-warning-rgb));
  --zf-download-task-soft: var(--el-color-warning-light-9);
}

.zf-download-task--error {
  --zf-download-task-accent: var(--el-color-danger);
  --zf-download-task-text: rgb(var(--zf-text-danger-rgb));
  --zf-download-task-soft: var(--el-color-danger-light-9);
}

.zf-download-task__percent {
  @apply shrink-0 text-right tabular-nums;
  min-width: calc(3ch + 1em);
}

.zf-download-task__header,
.zf-download-task__icon {
  background-color: var(--zf-download-task-soft);
}

.zf-download-task__accent,
.zf-download-task__close-action {
  color: var(--zf-download-task-text);
}

.zf-download-task__close-action:hover {
  background-color: var(--zf-download-task-soft);
}

.zf-download-task__progress-value {
  background-color: var(--zf-download-task-accent);
}

.zf-download-task__indeterminate {
  position: relative;
  overflow: hidden;
}

.zf-download-task__indeterminate::after {
  @apply zf-progress-indeterminate;
  content: '';
  background-color: var(--zf-download-task-accent);
}
</style>
