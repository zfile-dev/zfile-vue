<template>
  <div :class="['zf-admin-rule-card', matchClass, { 'is-dimmed': dimmed }]">
    <div v-if="draggable && !isMobile" class="zf-drag-handle">
      <Bars3Icon class="h-4 w-4" />
    </div>

    <div class="card-body">
      <div class="card-header">
        <div class="header-content">
          <slot name="header" />
        </div>
      </div>
      <div class="card-content"><slot /></div>
      <div class="zf-admin-rule-card__result"><slot name="result" /></div>
      <div class="card-actions">
        <template v-if="isMobile">
          <el-button
            v-if="!isFirst"
            link
            size="small"
            :icon="ArrowUpIcon"
            aria-label="上移"
            @click="$emit('move-up')"
          />
          <el-button
            v-if="!isLast"
            link
            size="small"
            :icon="ArrowDownIcon"
            aria-label="下移"
            @click="$emit('move-down')"
          />
        </template>
        <slot name="actions">
          <el-popconfirm
            title="确定删除该规则？"
            confirm-button-text="删除"
            confirm-button-type="danger"
            cancel-button-text="取消"
            @confirm="$emit('delete')"
          >
            <template #reference>
              <button
                type="button"
                class="zf-btn-action zf-admin-row-action zf-admin-row-action--danger"
                aria-label="删除规则"
              >
                <TrashIcon aria-hidden="true" />删除
              </button>
            </template>
          </el-popconfirm>
        </slot>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { isMobile } from '~/utils'

import Bars3Icon from '~icons/heroicons/bars-3'
import TrashIcon from '~icons/heroicons/trash'
import ArrowUpIcon from '~icons/heroicons/arrow-up'
import ArrowDownIcon from '~icons/heroicons/arrow-down'
const props = defineProps({
  matched: {
    type: Boolean,
    default: null,
  },
  draggable: {
    type: Boolean,
    default: true,
  },
  dimmed: {
    type: Boolean,
    default: false,
  },
  isFirst: {
    type: Boolean,
    default: false,
  },
  isLast: {
    type: Boolean,
    default: false,
  },
})

defineEmits(['delete', 'move-up', 'move-down'])

const matchClass = computed(() => {
  if (props.matched === true) return 'matched'
  if (props.matched === false) return 'unmatched'
  return ''
})
</script>

<style scoped lang="scss">
.zf-admin-rule-card {
  @apply relative flex transition-colors;
  &.matched {
    @apply bg-zp/10;
  }

  .zf-drag-handle {
    @apply flex w-8 shrink-0 cursor-grab items-center justify-center border-r border-border-light bg-zf-tile text-placeholder hover:text-regular;

    &:active {
      @apply cursor-grabbing;
    }
  }

  .card-body {
    @apply grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] gap-x-2 px-3.5 pb-2 pt-3.5;
  }

  .zf-admin-rule-card__result {
    @apply col-start-2 row-span-2 row-start-1 flex max-w-28 flex-col items-end gap-1.5;
  }
  .card-header {
    @apply mb-2 flex items-start justify-between gap-3;
  }

  .header-content {
    @apply min-w-0 flex-1;
  }

  .card-actions {
    @apply col-span-full mt-2 flex flex-wrap items-center justify-end gap-1;

    :deep(.el-button) {
      @apply m-0 min-h-9 min-w-7 text-[13px];
    }
  }

  .card-content {
    @apply min-w-0;
  }

  &.is-dimmed .card-content,
  &.is-dimmed .zf-admin-rule-card__result {
    @apply opacity-60;
  }
}

:global(.sortable-ghost) {
  @apply opacity-50;
}

:global(.sortable-drag) {
  @apply shadow-xl ring-2 ring-zp;
}
</style>
