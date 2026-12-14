<template>
  <div ref="listRef" class="zf-upload-list zf-scrollbar" data-upload-task-list>
    <div v-if="dropActive" class="zf-upload-list__drop-slot" role="status">
      <span class="zf-upload-list__drop-icon"><i-heroicons-plus class="h-4 w-4" /></span>
      <div class="min-w-0">
        <div class="truncate text-sm font-semibold">
          {{ dragCount > 0 ? `${dragCount} 个项目将加入队列` : '松开后加入上传队列' }}
        </div>
        <div class="truncate text-xs text-regular">松开后上传到 {{ targetName }}</div>
      </div>
    </div>

    <template v-if="groups.attention.length">
      <div class="zf-upload-list__head zf-upload-list__head--attention">
        <span class="zf-upload-list__title">需要处理</span>
        <span class="tabular-nums">{{ groups.attention.length }}</span>
        <span class="flex-1" />
        <button
          v-if="counts.error"
          type="button"
          class="zf-btn-action zf-upload-list__link"
          @click="retryAllErrorUploads"
        >
          全部重试
        </button>
        <button
          v-if="counts.conflict"
          type="button"
          class="zf-btn-action zf-upload-list__link"
          @click="resolveAllConflictUploads"
        >
          处理 {{ counts.conflict }} 个同名冲突
        </button>
      </div>
      <div class="space-y-1">
        <UploadTaskItem
          v-for="task in groups.attention"
          :key="task.index"
          :task="task"
          :current-dir="currentDir"
        />
      </div>
    </template>

    <template v-if="groups.uploading.length">
      <div class="zf-upload-list__head">
        <span class="zf-upload-list__title">正在上传</span>
        <span class="tabular-nums">{{ groups.uploading.length }}</span>
      </div>
      <UploadTaskItem
        v-for="task in groups.uploading"
        :key="task.index"
        :task="task"
        :current-dir="currentDir"
      />
    </template>

    <template v-if="groups.paused.length">
      <div class="zf-upload-list__head">
        <span class="zf-upload-list__title">已暂停</span>
        <span class="tabular-nums">{{ formatCount(groups.paused.length) }}</span>
        <span class="flex-1" />
        <button
          type="button"
          class="zf-btn-action zf-upload-list__link"
          @click="resumeAllUploadTask"
        >
          全部继续
        </button>
      </div>
      <UploadTaskItem
        v-for="task in visiblePaused"
        :key="task.index"
        :task="task"
        :current-dir="currentDir"
      />
      <div v-if="groups.paused.length > visiblePaused.length" class="zf-upload-list__more">
        <span>还有 {{ formatCount(groups.paused.length - visiblePaused.length) }} 项</span>
        <button type="button" class="zf-btn-action" @click="pausedShown += PAGE_SIZE">
          再显示 {{ Math.min(PAGE_SIZE, groups.paused.length - visiblePaused.length) }} 项
        </button>
      </div>
    </template>

    <template v-if="groups.queued.length">
      <div class="zf-upload-list__head">
        <span class="zf-upload-list__title">排队中</span>
        <span class="tabular-nums">{{ formatCount(groups.queued.length) }}</span>
      </div>
      <UploadTaskItem
        v-for="task in visibleQueued"
        :key="task.index"
        :task="task"
        :current-dir="currentDir"
      />
      <div
        v-if="groups.queued.length > visibleQueued.length || queuedShown > QUEUE_PREVIEW"
        class="zf-upload-list__more"
      >
        <template v-if="groups.queued.length > visibleQueued.length">
          <span>还有 {{ formatCount(groups.queued.length - visibleQueued.length) }} 项</span>
          <button type="button" class="zf-btn-action" @click="showMoreQueued">
            {{
              queuedShown === QUEUE_PREVIEW
                ? '展开'
                : `再显示 ${Math.min(PAGE_SIZE, groups.queued.length - visibleQueued.length)} 项`
            }}
          </button>
        </template>
        <button
          v-if="queuedShown > QUEUE_PREVIEW"
          type="button"
          class="zf-btn-action"
          @click="queuedShown = QUEUE_PREVIEW"
        >
          收起
        </button>
      </div>
    </template>

    <template v-if="groups.finished.length">
      <div
        class="zf-upload-list__head"
        :class="{ 'zf-upload-list__head--toggle': !finishedForcedOpen }"
        :role="finishedForcedOpen ? undefined : 'button'"
        :tabindex="finishedForcedOpen ? undefined : 0"
        :aria-expanded="finishedOpen"
        @click="toggleFinished"
        @keydown.enter.prevent="toggleFinished"
        @keydown.space.prevent="toggleFinished"
      >
        <span class="zf-upload-list__title">已完成</span>
        <span class="tabular-nums">
          {{ formatCount(groups.finished.length) }}
          <template v-if="counts.skipped">（{{ counts.skipped }} 项已跳过）</template>
        </span>
        <i-heroicons-chevron-down
          v-if="!finishedForcedOpen"
          class="zf-upload-list__chevron"
          :class="{ 'zf-upload-list__chevron--open': finishedOpen }"
        />
        <span class="flex-1" />
        <button
          type="button"
          class="zf-btn-action zf-upload-list__link zf-upload-list__link--muted"
          @click.stop="clearALlFinishedUploadFile"
        >
          清除
        </button>
      </div>
      <template v-if="finishedOpen">
        <UploadTaskItem
          v-for="task in visibleFinished"
          :key="task.index"
          :task="task"
          :current-dir="currentDir"
        />
        <div v-if="groups.finished.length > visibleFinished.length" class="zf-upload-list__more">
          <span>还有 {{ formatCount(groups.finished.length - visibleFinished.length) }} 项</span>
          <button type="button" class="zf-btn-action" @click="finishedShown += PAGE_SIZE">
            再显示 {{ Math.min(PAGE_SIZE, groups.finished.length - visibleFinished.length) }} 项
          </button>
        </div>
      </template>
    </template>
  </div>
</template>

<script setup lang="ts">
import { getScrollBehavior } from '~/utils/motion'
import type { UploadTask } from '~/services/upload/types'
import { formatCount } from '~/composables/file/upload/formatCount'
import useFileUpload from '~/composables/file/upload/useFileUpload'
import useUploadPresentation from '~/composables/file/upload/useUploadPresentation'
import UploadTaskItem from './UploadTaskItem.vue'

const QUEUE_PREVIEW = 3
const PAUSED_PREVIEW = 8
const FINISHED_PREVIEW = 50
const PAGE_SIZE = 100

const props = withDefaults(
  defineProps<{
    dropActive?: boolean
    dragCount?: number
    targetName?: string
  }>(),
  {
    dropActive: false,
    dragCount: 0,
    targetName: '',
  }
)

const {
  retryAllErrorUploads,
  resolveAllConflictUploads,
  resumeAllUploadTask,
  clearALlFinishedUploadFile,
} = useFileUpload()
const { groups, counts, phase, currentDir } = useUploadPresentation()

const listRef = ref<HTMLElement | null>(null)
const queuedShown = ref(QUEUE_PREVIEW)
const pausedShown = ref(PAUSED_PREVIEW)
const finishedShown = ref(FINISHED_PREVIEW)
const finishedExpanded = ref(false)

const finishedForcedOpen = computed(() => phase.value === 'done')
const finishedOpen = computed(() => finishedForcedOpen.value || finishedExpanded.value)

const visibleQueued = computed(() => groups.value.queued.slice(0, queuedShown.value))
const visiblePaused = computed(() => groups.value.paused.slice(0, pausedShown.value))
const visibleFinished = computed(() => groups.value.finished.slice(0, finishedShown.value))

watch(groups, async ({ queued, paused }) => {
  const action = document.activeElement
  if (!(action instanceof HTMLButtonElement) || !listRef.value?.contains(action)) return

  const actionKey = action.dataset.uploadAction
  const taskIndex = action.closest<HTMLElement>('[data-upload-task-index]')?.dataset.uploadTaskIndex
  if (!actionKey || !taskIndex) return

  const matchesTask = (task: UploadTask) => task.index === Number(taskIndex)
  pausedShown.value = Math.max(pausedShown.value, paused.findIndex(matchesTask) + 1)
  queuedShown.value = Math.max(queuedShown.value, queued.findIndex(matchesTask) + 1)
  await nextTick()
  if (action.isConnected || document.activeElement !== document.body) return

  const row = listRef.value?.querySelector<HTMLElement>(`[data-upload-task-index="${taskIndex}"]`)
  const replacement = row?.querySelector<HTMLButtonElement>(`[data-upload-action="${actionKey}"]`)
  if (replacement && !replacement.offsetWidth) row?.focus()
  replacement?.focus()
})

const showMoreQueued = () => {
  queuedShown.value =
    queuedShown.value === QUEUE_PREVIEW ? PAGE_SIZE : queuedShown.value + PAGE_SIZE
}

const toggleFinished = () => {
  if (finishedForcedOpen.value) {
    return
  }
  finishedExpanded.value = !finishedExpanded.value
}

const scrollToTop = () => {
  listRef.value?.scrollTo({ top: 0, behavior: getScrollBehavior() })
}

watch(
  () => props.dropActive,
  (active) => {
    if (active) {
      scrollToTop()
    }
  }
)

defineExpose({ scrollToTop })
</script>

<style scoped>
.zf-upload-list {
  @apply min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-2 pb-2 pt-1;
}

.zf-upload-list__head {
  @apply sticky top-0 z-[2] flex items-center gap-2 bg-surface px-3 pb-1.5 pt-3 text-xs text-secondary;
}

.zf-upload-list__title {
  @apply font-semibold text-regular;
}

.zf-upload-list__head--attention .zf-upload-list__title {
  @apply text-danger;
}

.zf-upload-list__head--toggle {
  @apply cursor-pointer;
}

.zf-upload-list__head--toggle:hover .zf-upload-list__title {
  @apply text-primary;
}

.zf-upload-list__chevron {
  @apply h-3.5 w-3.5 text-placeholder transition-transform duration-200;
}

.zf-upload-list__chevron--open {
  @apply rotate-180;
}

.zf-upload-list__link {
  @apply rounded-zf-sm px-1.5 py-0.5 text-xs text-zp hover:underline;
}

.zf-upload-list__link--muted {
  @apply text-secondary;
}

.zf-upload-list__more {
  @apply flex w-full flex-wrap items-center gap-2.5 py-2 pl-[52px] pr-3 text-xs text-secondary;
}

.zf-upload-list__more button {
  @apply text-zp hover:underline;
}

.zf-upload-list__drop-slot {
  @apply mx-1 mb-1 mt-1.5 flex h-14 items-center gap-3 rounded-zf-md border-[1.5px] border-dashed border-zp/40 bg-zp/10 px-3.5 text-zp;
  animation: zf-upload-slot-breathe 1.6s ease-in-out infinite;
}

.zf-upload-list__drop-icon {
  @apply grid h-7 w-7 shrink-0 place-items-center rounded-zf-md bg-surface;
}

@keyframes zf-upload-slot-breathe {
  50% {
    border-color: rgb(var(--zfile-primary-rgb));
    background-color: rgb(var(--zfile-primary-rgb) / 14%);
  }
}

@media (max-width: 767px) {
  .zf-upload-list {
    @apply px-1;
  }

  .zf-upload-list__more {
    @apply pl-[50px];
  }
}

@media (prefers-reduced-motion: reduce) {
  .zf-upload-list__drop-slot {
    animation: none;
  }
}
</style>
