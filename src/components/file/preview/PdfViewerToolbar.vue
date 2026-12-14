<template>
  <div
    class="zf-pdf-viewer__toolbar flex min-w-0 flex-wrap items-center justify-between gap-y-1 text-sm sm:flex-nowrap sm:justify-start sm:gap-x-1"
    @mousedown.stop
  >
    <button
      type="button"
      class="zf-btn-action zf-pdf-viewer__toolbar-btn"
      :class="{ 'bg-zp/10 text-zp': navigationOpen }"
      :disabled="isLoading"
      :aria-expanded="navigationOpen"
      aria-label="切换文档导航"
      title="缩略图与目录"
      @click="emit('toggle-navigation', $event)"
    >
      <i-lucide-panel-left class="h-4 w-4" />
    </button>
    <div class="flex shrink-0 items-center">
      <button
        type="button"
        class="zf-btn-action zf-pdf-viewer__toolbar-btn"
        :disabled="isLoading || page <= 1"
        aria-label="上一页"
        title="上一页 (←)"
        @click="goPrevPage"
      >
        <i-lucide-chevron-left class="h-4 w-4" />
      </button>

      <div class="mx-0.5 flex items-center">
        <input
          v-model.number="tempPageModel"
          type="text"
          class="w-6 border-b border-border-dark bg-transparent px-0 py-0.5 text-center text-sm font-medium tabular-nums text-regular transition-colors focus:border-zp focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:w-8"
          :disabled="isLoading"
          aria-label="当前页码"
          @blur="emit('jump-to-page')"
          @keydown.enter="emit('jump-to-page')"
        />
        <span class="ml-1 select-none whitespace-nowrap text-xs text-placeholder">
          / {{ pageCount }}
        </span>
      </div>

      <button
        type="button"
        class="zf-btn-action zf-pdf-viewer__toolbar-btn"
        :disabled="isLoading || page >= pageCount"
        aria-label="下一页"
        title="下一页 (→)"
        @click="goNextPage"
      >
        <i-lucide-chevron-right class="h-4 w-4" />
      </button>
    </div>

    <span class="mx-1 hidden h-5 w-px shrink-0 bg-border-light sm:block" aria-hidden="true"></span>

    <div class="flex shrink-0 items-center">
      <button
        type="button"
        class="zf-btn-action zf-pdf-viewer__toolbar-btn"
        :disabled="isLoading"
        aria-label="缩小"
        title="缩小 (-)"
        @click="emit('update-zoom', -10)"
      >
        <i-lucide-minus class="h-4 w-4" />
      </button>
      <div class="flex items-center px-0.5">
        <input
          v-model.number="tempZoomPercent"
          type="text"
          class="w-8 border-b border-border-dark bg-transparent px-0 py-0.5 text-center text-sm font-medium tabular-nums text-regular transition-colors focus:border-zp focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:w-10"
          :disabled="isLoading"
          aria-label="缩放百分比"
          @blur="applyZoomPercent"
          @keydown.enter.prevent="applyZoomPercent"
        />
        <span class="ml-0.5 select-none text-xs font-medium text-secondary">%</span>
      </div>
      <button
        type="button"
        class="zf-btn-action zf-pdf-viewer__toolbar-btn"
        :disabled="isLoading"
        aria-label="放大"
        title="放大 (+)"
        @click="emit('update-zoom', 10)"
      >
        <i-lucide-plus class="h-4 w-4" />
      </button>
    </div>

    <span class="mx-1 hidden h-5 w-px shrink-0 bg-border-light sm:block" aria-hidden="true"></span>

    <div class="ml-auto flex shrink-0 items-center gap-1 sm:ml-0">
      <ZFilterSegment
        v-model="layoutMode"
        :options="layoutOptions"
        :responsive="false"
        aria-label="显示方式"
      />

      <div class="hidden sm:flex">
        <el-popover
          v-model:visible="shortcutVisible"
          placement="bottom-end"
          :width="232"
          trigger="click"
        >
          <template #reference>
            <button
              type="button"
              class="zf-btn-action zf-pdf-viewer__toolbar-btn"
              :class="{ 'bg-zf-hover text-primary': shortcutVisible }"
              :aria-expanded="shortcutVisible"
              aria-label="键盘快捷键"
              title="键盘快捷键"
            >
              <i-lucide-keyboard class="h-4 w-4" />
            </button>
          </template>

          <div class="p-1">
            <div class="mb-3 text-sm font-semibold text-primary">键盘快捷键</div>
            <div class="space-y-2 text-xs text-secondary">
              <div
                v-for="shortcut in shortcutList"
                :key="shortcut.label"
                class="flex items-center gap-3"
              >
                <span class="flex w-14 shrink-0 gap-1" :class="{ 'opacity-40': shortcut.dimmed }">
                  <kbd v-for="key in shortcut.keys" :key="key" class="zf-pdf-viewer__kbd">
                    {{ key }}
                  </kbd>
                </span>
                <span>{{ shortcut.label }}</span>
              </div>
            </div>
          </div>
        </el-popover>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import ZFilterSegment, { type ZFilterSegmentOption } from '~/components/ZFilterSegment.vue'

const props = defineProps({
  navigationOpen: { type: Boolean, default: false },
  isLoading: {
    type: Boolean,
    default: true,
  },
  showAllPages: {
    type: Boolean,
    default: true,
  },
  page: {
    type: Number,
    default: 1,
  },
  pageCount: {
    type: Number,
    default: 1,
  },
  tempPage: {
    type: Number,
    default: 1,
  },
  zoomPercent: {
    type: Number,
    default: 100,
  },
})

const emit = defineEmits([
  'toggle-navigation',
  'update:showAllPages',
  'update:tempPage',
  'update:page',
  'jump-to-page',
  'update-zoom',
  'set-zoom',
])

const showAllPagesModel = computed({
  get: () => props.showAllPages,
  set: (value) => emit('update:showAllPages', value),
})

const layoutOptions: ZFilterSegmentOption[] = [
  { label: '连续', value: 'continuous' },
  { label: '单页', value: 'single' },
]

const layoutMode = computed({
  get: () => (props.showAllPages ? 'continuous' : 'single'),
  set: (value) => {
    showAllPagesModel.value = value === 'continuous'
    nextTick(() => {
      const activeElement = document.activeElement
      if (
        activeElement instanceof HTMLElement &&
        activeElement.closest('.zf-pdf-viewer__toolbar')
      ) {
        activeElement.blur()
      }
    })
  },
})

const shortcutVisible = ref(false)

const shortcutList = computed(() => [
  { label: '滚动', keys: ['↑', '↓'], dimmed: false },
  {
    label: props.showAllPages ? '翻页（单页时）' : '翻页',
    keys: ['←', '→'],
    dimmed: props.showAllPages,
  },
  { label: '缩放', keys: ['+', '−'], dimmed: false },
])

const tempPageModel = computed({
  get: () => props.tempPage,
  set: (value) => emit('update:tempPage', value),
})

const tempZoomPercent = ref(props.zoomPercent)

const applyZoomPercent = () => {
  const zoomNumber = Number.parseInt(String(tempZoomPercent.value ?? ''), 10)
  if (Number.isNaN(zoomNumber)) {
    tempZoomPercent.value = props.zoomPercent
    return
  }
  emit('set-zoom', zoomNumber)
}

watch(
  () => props.zoomPercent,
  (value) => {
    tempZoomPercent.value = value
  }
)

const goPrevPage = () => {
  if (props.page <= 1) {
    return
  }
  emit('update:page', props.page - 1)
}

const goNextPage = () => {
  if (props.page >= props.pageCount) {
    return
  }
  emit('update:page', props.page + 1)
}
</script>

<style scoped>
.zf-pdf-viewer__toolbar-btn {
  @apply flex h-7 w-7 shrink-0 items-center justify-center rounded-zf-sm text-secondary transition-colors hover:bg-zf-hover hover:text-primary focus-visible:bg-zf-hover focus-visible:text-primary focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent sm:h-8 sm:w-8;
}

.zf-pdf-viewer__kbd {
  @apply inline-flex h-6 min-w-6 items-center justify-center rounded-zf-sm border border-b-2 border-border bg-surface px-1.5 font-sans text-xs font-medium text-regular;
}
</style>
