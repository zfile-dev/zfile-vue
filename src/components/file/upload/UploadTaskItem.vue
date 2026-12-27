<template>
  <div
    class="zf-upload-task"
    :class="{
      'zf-upload-task--compact': compact,
      'zf-upload-task--error': task.status === 'error',
      'zf-upload-task--conflict': task.status === 'conflict',
      'zf-upload-task--skipped': task.skipped,
      'zf-upload-task--open': open,
    }"
    :data-upload-task-index="task.index"
    :role="toggleable ? 'button' : undefined"
    :tabindex="toggleable ? 0 : undefined"
    :aria-expanded="toggleable ? open : undefined"
    @click="toggleOpen"
    @keydown.enter.self.prevent="toggleOpen"
    @keydown.space.self.prevent="toggleOpen"
  >
    <SiteFileIcon
      :file-name="task.file.name"
      class="zf-upload-task__icon"
      :name="`file-type-${getFileIconName(task.file)}`"
    />

    <div class="zf-upload-task__body">
      <FileDisplayName class="zf-upload-task__name" :name="task.name" />

      <div v-if="metaItems.length" class="zf-upload-task__meta">
        <template v-for="(meta, idx) in metaItems" :key="meta.key">
          <span v-if="idx > 0" class="zf-upload-task__sep" aria-hidden="true">·</span>
          <span :class="meta.className" :title="meta.title">{{ meta.text }}</span>
        </template>
        <button
          v-if="errorIsLong && !compact"
          type="button"
          class="zf-btn-action zf-upload-task__link"
          :aria-expanded="errorOpen"
          @click.stop="errorOpen = !errorOpen"
        >
          {{ errorOpen ? '收起' : '详情' }}
        </button>
      </div>

      <div v-if="barMode" class="zf-upload-task__bar" :class="`zf-upload-task__bar--${barMode}`">
        <i :style="barMode === 'relay' ? undefined : { width: `${percent}%` }" />
      </div>
    </div>

    <div class="zf-upload-task__side">
      <span v-if="stateText" class="zf-upload-task__state" :class="stateClass">
        {{ stateText }}
      </span>
      <span
        v-else-if="task.status === 'finished'"
        class="zf-upload-task__state text-success"
        aria-label="已完成"
      >
        <i-heroicons-check class="h-4 w-4" />
      </span>

      <div v-if="hoverActions.length" class="zf-upload-task__acts">
        <button
          v-for="action in hoverActions"
          :key="action.key"
          type="button"
          class="zf-icon-btn zf-icon-btn--sm zf-upload-task__act"
          :class="{ 'zf-upload-task__act--danger': action.key === 'cancel' }"
          :data-upload-action="action.key"
          :aria-label="`${action.title} ${task.name}`"
          :title="action.title"
          @click.stop="action.run"
        >
          <component :is="action.icon" class="h-3.5 w-3.5" />
        </button>
      </div>

      <el-button v-if="task.status === 'error'" size="small" @click.stop="retryUpload(task)">
        <i-heroicons-arrow-path v-if="!compact" class="mr-1 h-3.5 w-3.5" />重试
      </el-button>
      <el-button
        v-else-if="task.status === 'conflict'"
        size="small"
        type="warning"
        plain
        @click.stop="resolveConflictUpload(task)"
      >
        {{ compact ? '处理' : '处理冲突' }}
      </el-button>
    </div>

    <div v-if="errorOpen && !compact" class="zf-upload-task__error" @click.stop>
      <button
        type="button"
        class="zf-btn-action zf-upload-task__copy"
        @click="copyToClipboard(errorText, '错误信息已复制')"
      >
        复制
      </button>
      <span class="whitespace-pre-wrap">{{ errorText }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import FileDisplayName from '~/components/file/view/FileDisplayName.vue'
import type { UploadTask } from '~/services/upload/types'
import useFileUpload from '~/composables/file/upload/useFileUpload'
import {
  getUploadTaskBaseDir,
  getUploadTaskEta,
  getUploadTaskPercent,
  getUploadTaskRelativeDir,
  isRelayTask,
} from '~/composables/file/upload/useUploadPresentation'
import {
  copyToClipboard,
  fileSizeFormat,
  getFileIconName,
  getPathBaseName,
  isMobile,
} from '~/utils'
import IconPause from '~icons/heroicons/pause'
import IconPlay from '~icons/heroicons/play'
import IconXMark from '~icons/heroicons/x-mark'

interface MetaItem {
  key: string
  text: string
  className?: string
  title?: string
}

interface HoverAction {
  key: 'toggle' | 'cancel'
  title: string
  icon: Component
  run: () => void
}

const LONG_ERROR_LENGTH = 48

const props = withDefaults(
  defineProps<{
    task: UploadTask
    currentDir: string
    compact?: boolean
  }>(),
  {
    compact: false,
  }
)

const {
  pauseUpload,
  resumeUpload,
  cancelUpload,
  retryUpload,
  removeUploadFileByIndex,
  resolveConflictUpload,
  isUploadOffline,
  isNetworkPausedTask,
} = useFileUpload()

const open = ref(false)
const errorOpen = ref(false)

const toggleable = computed(() => isMobile.value && !props.compact)

const toggleOpen = () => {
  if (toggleable.value) {
    open.value = !open.value
  }
}

const isRelay = computed(() => isRelayTask(props.task))
const isNetworkWaiting = computed(() => isNetworkPausedTask(props.task))
const isUserPaused = computed(
  () => props.task.status === 'waiting' && !!props.task.paused && !isNetworkWaiting.value
)
const percent = computed(() => getUploadTaskPercent(props.task))
const errorText = computed(() => props.task.msg || '上传失败')
const errorIsLong = computed(
  () => props.task.status === 'error' && errorText.value.length > LONG_ERROR_LENGTH
)

const relativeDirText = computed(() => {
  const dir = getUploadTaskRelativeDir(props.task)
  if (!dir) {
    return ''
  }
  const segments = dir.split('/').filter(Boolean)
  return segments.length > 2
    ? `${segments[0]}/…/${segments[segments.length - 1]}/`
    : `${segments.join('/')}/`
})

const targetDirName = computed(() => {
  const base = getUploadTaskBaseDir(props.task)
  if (base === props.currentDir) {
    return ''
  }
  return getPathBaseName(base)
})

const sizeText = computed(() => fileSizeFormat(props.task.size || 0))
const progressText = computed(
  () => `${fileSizeFormat(props.task.loaded || 0)} / ${fileSizeFormat(props.task.size || 0)}`
)

const metaItems = computed<MetaItem[]>(() => {
  const task = props.task
  const items: MetaItem[] = []
  if (props.compact) {
    if (task.status === 'error' || task.status === 'conflict') {
      items.push({
        key: 'msg',
        text: task.msg || (task.status === 'error' ? '上传失败' : '目标文件已存在'),
        title: task.msg,
        className: 'zf-upload-task__msg',
      })
    }
    return items
  }

  if (task.status === 'error') {
    items.push({
      key: 'msg',
      text: errorOpen.value ? '上传失败，完整信息见下方' : errorText.value,
      title: errorText.value,
      className: 'zf-upload-task__msg',
    })
    return items
  }

  if (task.status === 'conflict') {
    items.push({
      key: 'msg',
      text: task.msg || '目标文件已存在，请选择处理方式',
      className: 'zf-upload-task__msg',
    })
  } else if (isRelay.value) {
    items.push({ key: 'size', text: sizeText.value, className: 'tabular-nums' })
    items.push({ key: 'relay', text: '上传完成，服务器中转中…' })
  } else if (task.status === 'uploading') {
    items.push({ key: 'bytes', text: progressText.value, className: 'tabular-nums' })
    if (isUploadOffline.value) {
      items.push({ key: 'rate', text: '等待网络', className: 'text-warning' })
    } else if (task.speed && task.speed !== '-') {
      const eta = getUploadTaskEta(task)
      const speed = /\/s$/i.test(task.speed) ? task.speed : `${task.speed}/s`
      items.push({
        key: 'rate',
        text: eta ? `${speed} · 剩余 ${eta}` : speed,
        className: 'tabular-nums text-zp',
      })
    }
  } else if (task.status === 'waiting') {
    if (isUserPaused.value) {
      items.push({ key: 'paused', text: '已暂停', className: 'text-warning' })
    }
    items.push({
      key: 'bytes',
      text: task.loaded ? progressText.value : sizeText.value,
      className: 'tabular-nums',
    })
  } else {
    items.push({ key: 'size', text: sizeText.value, className: 'tabular-nums' })
    if (task.skipped) {
      items.push({ key: 'msg', text: '目标已存在' })
    } else if (task.conflictStrategy === 'overwrite') {
      items.push({ key: 'msg', text: '已覆盖原文件' })
    } else if (task.conflictStrategy === 'rename' && task.name !== task.file?.name) {
      items.push({ key: 'msg', text: `已重命名，原名 ${task.file?.name}` })
    }
  }

  if (relativeDirText.value) {
    items.push({
      key: 'dir',
      text: relativeDirText.value,
      title: getUploadTaskRelativeDir(task),
      className: 'zf-upload-task__path',
    })
  }
  if (targetDirName.value) {
    items.push({
      key: 'target',
      text: `→ ${targetDirName.value}`,
      title: `上传到 ${getUploadTaskBaseDir(task)}`,
      className: 'zf-upload-task__target',
    })
  }
  return items
})

const barMode = computed<'' | 'relay' | 'active' | 'paused' | 'offline' | 'error'>(() => {
  const task = props.task
  if (isRelay.value) {
    return 'relay'
  }
  if (task.status === 'uploading') {
    return isUploadOffline.value ? 'offline' : 'active'
  }
  if (task.status === 'waiting' && task.loaded > 0) {
    if (isNetworkWaiting.value) {
      return 'offline'
    }
    return task.paused ? 'paused' : 'active'
  }
  if (task.status === 'error' && task.loaded > 0 && !props.compact) {
    return 'error'
  }
  return ''
})

const stateText = computed(() => {
  const task = props.task
  if (task.status === 'uploading') {
    return isRelay.value ? '中转中' : `${percent.value}%`
  }
  if (task.status === 'waiting') {
    if (isNetworkWaiting.value) {
      return '等待网络'
    }
    if (task.paused) {
      return props.compact ? `${percent.value}% · 已暂停` : `${percent.value}%`
    }
    if (task.loaded > 0) {
      return props.compact ? `${percent.value}% · 等待中` : `${percent.value}%`
    }
    return '等待中'
  }
  if (task.status === 'finished' && task.skipped) {
    return '已跳过'
  }
  return ''
})

const stateClass = computed(() => {
  const task = props.task
  if (task.status === 'uploading') {
    return isRelay.value ? 'text-zp' : 'font-medium text-primary'
  }
  if (isNetworkWaiting.value || isUserPaused.value) {
    return 'text-warning'
  }
  return ''
})

const hoverActions = computed<HoverAction[]>(() => {
  if (props.compact) {
    return []
  }
  const task = props.task
  const cancel: HoverAction = {
    key: 'cancel',
    title: task.status === 'error' ? '移除' : '取消',
    icon: IconXMark,
    run: () => (task.status === 'error' ? removeUploadFileByIndex(task.index) : cancelUpload(task)),
  }
  if (task.status === 'uploading') {
    if (isRelay.value) {
      return []
    }
    const actions: HoverAction[] = []
    if (task.isResumable) {
      actions.push({ key: 'toggle', title: '暂停', icon: IconPause, run: () => pauseUpload(task) })
    }
    return [...actions, cancel]
  }
  if (task.status === 'waiting') {
    if (task.paused) {
      return [
        { key: 'toggle', title: '继续', icon: IconPlay, run: () => resumeUpload(task) },
        cancel,
      ]
    }
    return [{ key: 'toggle', title: '暂停', icon: IconPause, run: () => pauseUpload(task) }, cancel]
  }
  if (task.status === 'error' || task.status === 'conflict') {
    return [cancel]
  }
  return []
})
</script>

<style scoped>
.zf-upload-task {
  @apply relative flex flex-wrap items-start gap-x-3 rounded-zf-md px-3 py-2.5;
}

.zf-upload-task:hover,
.zf-upload-task:focus-within,
.zf-upload-task--open {
  @apply bg-zf-hover;
}

.zf-upload-task--error {
  @apply bg-danger-soft;
}

.zf-upload-task--conflict {
  @apply bg-warning-soft;
}

.zf-upload-task--error:hover,
.zf-upload-task--error.zf-upload-task--open {
  @apply bg-danger/[0.12];
}

.zf-upload-task--conflict:hover,
.zf-upload-task--conflict.zf-upload-task--open {
  @apply bg-warning/[0.16];
}

.zf-upload-task__icon {
  @apply mt-0.5 h-7 w-7 shrink-0;
}

.zf-upload-task--skipped .zf-upload-task__icon {
  @apply opacity-50;
}

.zf-upload-task__body {
  @apply min-w-0 flex-1;
}

.zf-upload-task__name {
  @apply flex min-w-0 whitespace-nowrap text-sm leading-5 text-primary;
}

.zf-upload-task--skipped .zf-upload-task__name {
  @apply text-regular;
}

.zf-upload-task__meta {
  @apply mt-0.5 flex min-w-0 items-center gap-1.5 whitespace-nowrap text-xs leading-[18px] text-secondary;
}

.zf-upload-task__meta > * {
  @apply shrink-0;
}

.zf-upload-task__sep {
  @apply text-placeholder;
}

.zf-upload-task__meta > .zf-upload-task__msg,
.zf-upload-task__meta > .zf-upload-task__path,
.zf-upload-task__meta > .zf-upload-task__target {
  @apply min-w-0 shrink truncate;
}

.zf-upload-task__meta > .zf-upload-task__path,
.zf-upload-task__meta > .zf-upload-task__target {
  @apply min-w-[4em];
}

.zf-upload-task__path {
  @apply font-mono;
}

.zf-upload-task__target {
  @apply rounded-zf-sm bg-zf-hover px-1.5 text-regular;
}

.zf-upload-task:hover .zf-upload-task__target,
.zf-upload-task--open .zf-upload-task__target {
  @apply bg-surface;
}

.zf-upload-task--error .zf-upload-task__msg {
  @apply text-danger;
}

.zf-upload-task--conflict .zf-upload-task__msg {
  @apply text-warning;
}

.zf-upload-task__link {
  @apply px-0.5 text-zp hover:underline;
}

.zf-upload-task__bar {
  @apply relative mt-2 h-[3px] overflow-hidden rounded-full bg-border-light;
}

.zf-upload-task__bar > i {
  @apply block h-full rounded-full bg-zp;
  transition:
    width 0.3s linear,
    background-color 0.2s;
}

.zf-upload-task__bar--paused > i,
.zf-upload-task__bar--offline > i {
  @apply bg-warning;
}

.zf-upload-task__bar--error > i {
  @apply bg-danger;
}

.zf-upload-task__bar--relay > i {
  @apply zf-progress-indeterminate;
}

.zf-upload-task__side {
  @apply relative flex min-h-7 min-w-[76px] shrink-0 items-center justify-end gap-1 self-center text-xs text-secondary;
}

.zf-upload-task__state {
  @apply inline-flex min-w-[4ch] justify-end whitespace-nowrap tabular-nums;
}

.zf-upload-task__acts {
  @apply pointer-events-none flex gap-0.5 opacity-0;
}

.zf-upload-task:hover .zf-upload-task__acts,
.zf-upload-task:focus-within .zf-upload-task__acts,
.zf-upload-task--open .zf-upload-task__acts {
  @apply pointer-events-auto opacity-100;
}

.zf-upload-task--error .zf-upload-task__acts,
.zf-upload-task--conflict .zf-upload-task__acts {
  @apply absolute right-full top-1/2 mr-1 -translate-y-1/2;
}

.zf-upload-task--error .zf-upload-task__act,
.zf-upload-task--conflict .zf-upload-task__act {
  @apply bg-surface ring-1 ring-border-light;
}

.zf-upload-task__act {
  @apply hover:bg-surface hover:ring-1 hover:ring-border-light;
}

.zf-upload-task__act--danger:hover {
  @apply text-danger;
}

.zf-upload-task__error {
  @apply relative mb-0.5 ml-10 mt-2 max-h-32 w-[calc(100%_-_2.5rem)] overflow-y-auto break-all rounded-zf-md border border-danger/25 bg-surface py-2.5 pl-3 pr-16 font-mono text-[13px] leading-relaxed text-regular;
}

.zf-upload-task__copy {
  @apply absolute right-1.5 top-1.5 rounded-zf-sm border border-border-light bg-surface px-2 py-0.5 font-sans text-xs text-regular hover:bg-zf-hover hover:text-primary;
}

.zf-upload-task--compact {
  @apply gap-x-2.5 px-2 py-[7px];
}

.zf-upload-task--compact .zf-upload-task__icon {
  @apply mt-0 h-[22px] w-[22px];
}

.zf-upload-task--compact .zf-upload-task__name {
  @apply text-[13px];
}

.zf-upload-task--compact .zf-upload-task__bar {
  @apply mt-1.5;
}

.zf-upload-task--compact .zf-upload-task__side {
  @apply min-w-0;
}

@media (max-width: 767px) {
  .zf-upload-task:not(.zf-upload-task--compact) {
    @apply gap-x-2.5 px-2.5;
  }

  .zf-upload-task:not(.zf-upload-task--compact) .zf-upload-task__meta {
    @apply flex-wrap gap-y-0.5 whitespace-normal;
  }

  .zf-upload-task:not(.zf-upload-task--compact) .zf-upload-task__meta > * {
    @apply max-w-full whitespace-nowrap;
  }

  .zf-upload-task:not(.zf-upload-task--compact) .zf-upload-task__side {
    @apply min-w-[52px];
  }

  .zf-upload-task__acts {
    @apply hidden;
  }

  .zf-upload-task--open .zf-upload-task__acts,
  .zf-upload-task:focus-within .zf-upload-task__acts {
    @apply flex;
  }

  .zf-upload-task__act {
    @apply h-8 w-8;
  }

  .zf-upload-task__error {
    @apply ml-[38px] max-h-44 w-[calc(100%_-_38px)];
  }
}
</style>
