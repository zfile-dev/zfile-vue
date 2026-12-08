<template>
  <div class="fixed inset-0 z-[3000]" :class="{ 'pointer-events-none': !locked }">
    <Transition name="zf-blocking-task-fade">
      <div
        v-if="current"
        class="absolute inset-0"
        :class="current.variant === 'card' ? 'bg-black/20 backdrop-blur-[1.5px]' : 'bg-black/5'"
      ></div>
    </Transition>

    <Transition name="zf-blocking-task-fade">
      <div
        v-if="current && current.variant === 'pill'"
        class="zf-blocking-task__bar absolute inset-x-0 top-0 h-0.5"
      ></div>
    </Transition>

    <Transition name="zf-blocking-task-fade">
      <div
        v-if="current && current.variant === 'pill'"
        class="absolute left-1/2 top-16 flex max-w-[calc(100vw_-_2rem)] -translate-x-1/2 items-center gap-2.5 rounded-full border border-border bg-surface py-1.5 pl-3 pr-4 text-sm shadow-lg"
        role="status"
      >
        <i-mdi-loading class="h-4 w-4 shrink-0 animate-spin text-zp" />
        <span class="truncate font-medium text-primary">{{ current.text }}</span>
        <span v-if="current.elapsed >= 2" class="text-xs tabular-nums text-secondary">
          {{ formatClock(current.elapsed) }}
        </span>
      </div>
    </Transition>

    <Transition name="zf-blocking-task-fade">
      <div
        v-if="current && current.variant === 'card'"
        class="absolute left-1/2 top-1/2 w-[min(320px,calc(100vw_-_2rem))] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-zf-lg border border-border bg-surface shadow-xl"
        role="status"
      >
        <div class="flex items-start gap-3 px-4 pt-4">
          <i-mdi-loading class="mt-0.5 h-5 w-5 shrink-0 animate-spin text-zp" />
          <div class="min-w-0">
            <div class="text-sm font-medium text-primary">{{ current.text }}</div>
            <div v-if="current.hint" class="mt-0.5 text-xs text-secondary">
              {{ current.hint }}
            </div>
          </div>
        </div>
        <div class="mt-3 flex items-center justify-between px-4 text-xs text-secondary">
          <span>完成后自动开始下载</span>
          <span class="tabular-nums">已用时 {{ formatClock(current.elapsed) }}</span>
        </div>
        <div class="zf-blocking-task__bar relative mt-3 h-0.5"></div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import useBlockingTask from '~/composables/useBlockingTask'
import { formatClock } from '~/utils'

const { current, locked } = useBlockingTask()
</script>

<style scoped>
.zf-blocking-task__bar {
  overflow: hidden;
  background: rgb(var(--zf-border-rgb) / 0.4);
}

.zf-blocking-task__bar::after {
  @apply zf-progress-indeterminate;
  content: '';
}

.zf-blocking-task-fade-enter-active,
.zf-blocking-task-fade-leave-active {
  transition: opacity 0.2s ease;
}

.zf-blocking-task-fade-enter-from,
.zf-blocking-task-fade-leave-to {
  opacity: 0;
}
</style>
