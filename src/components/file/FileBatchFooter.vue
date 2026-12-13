<template>
  <div ref="footer" class="zf-file-batch flex items-center justify-center py-3.5 tabular-nums">
    <el-button
      v-if="loaded < total"
      ref="loadButton"
      type="primary"
      text
      bg
      round
      class="zf-file-batch__button"
      :disabled="!nextCount"
      :aria-label="`${actionLabel}，已显示 ${loaded} 项，共 ${total} 项`"
      @click="loadMore"
    >
      <span class="zf-file-batch__content inline-flex items-center gap-2">
        <span class="inline-flex items-center gap-2">
          <i-heroicons-chevron-down class="size-4 stroke-2" aria-hidden="true" />
          {{ actionLabel }}
        </span>
        <span
          class="zf-file-batch__count ml-1.5 inline-flex items-center gap-2 border-l border-zp/20 pl-3.5 font-normal text-regular"
        >
          <span
            class="zf-file-batch__ring size-4 rounded-full text-zp"
            :style="{ '--progress': (loaded / total) * 100 + '%' }"
            aria-hidden="true"
          />
          {{ loaded }} / {{ total }}
        </span>
      </span>
    </el-button>
    <div v-else class="flex flex-wrap items-center justify-center gap-x-3 text-sm">
      <span role="status" class="inline-flex items-center gap-1.5 text-secondary">
        <i-heroicons-check class="size-4 text-success" aria-hidden="true" />
        已显示全部 {{ total }} 项
      </span>
      <el-button v-if="viewport !== null" type="primary" link class="min-h-11" @click="scrollToTop">
        回到顶部
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ButtonInstance } from 'element-plus'
import useAutoLoadMore from '~/composables/file/useAutoLoadMore'

const props = defineProps<{
  total: number
  loaded: number
  batchSize: number
  autoLoadMore?: boolean
  viewport?: HTMLElement | null
}>()
const emit = defineEmits<{ load: [count: number] }>()
const footer = useTemplateRef('footer')
const loadButton = useTemplateRef<ButtonInstance>('loadButton')
const nextCount = computed(() => Math.min(props.batchSize, props.total - props.loaded))
const actionLabel = computed(() =>
  nextCount.value > 0 ? `再显示 ${nextCount.value} 项` : '加载更多'
)

function loadMore() {
  if (nextCount.value > 0) emit('load', nextCount.value)
}

const { scrollToTop } = useAutoLoadMore(
  () => props.autoLoadMore && nextCount.value > 0,
  () => (props.viewport === undefined ? { footer: footer.value } : { viewport: props.viewport }),
  loadMore
)

defineExpose({
  focus: () => loadButton.value?.ref?.focus({ preventScroll: true }),
  loadMore,
})
</script>

<style scoped>
.zf-file-batch {
  container-type: inline-size;
}

.zf-file-batch__button {
  @apply h-auto min-h-11 max-w-full rounded-full px-4 py-3 text-sm;
  --el-fill-color-light: var(--el-button-bg-color);
  --el-fill-color: var(--el-button-hover-bg-color);
  --el-fill-color-dark: var(--el-button-active-bg-color);
  transition-property: background-color, color;
}

.zf-file-batch__count {
  font-size: 0.8125rem;
}

.zf-file-batch__ring {
  background: conic-gradient(currentColor var(--progress), var(--zf-btn-primary-plain-border) 0);
  mask: radial-gradient(circle, transparent 44%, black 48%);
}

@container (width < 20rem) {
  .zf-file-batch__button {
    @apply px-3;
  }

  .zf-file-batch__content {
    @apply flex-wrap justify-center gap-1.5;
  }

  .zf-file-batch__count {
    @apply ml-0 gap-1.5 pl-2 text-xs;
  }
}
</style>
