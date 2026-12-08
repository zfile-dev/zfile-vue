<template>
  <div :class="['zf-admin-rule-card', matchClass, { 'is-dimmed': dimmed }]">
    <div class="match-indicator" />

    <div v-if="draggable && !isMobile" class="zf-drag-handle">
      <Bars3Icon class="h-4 w-4" />
    </div>

    <div class="card-body">
      <div class="card-header">
        <div class="header-content">
          <slot name="header" />
        </div>
        <div class="card-actions">
          <template v-if="isMobile">
            <el-button
              v-if="!isFirst"
              type="primary"
              size="small"
              :icon="ArrowUpIcon"
              aria-label="上移"
              @click="$emit('move-up')"
            />
            <el-button
              v-if="!isLast"
              type="primary"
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
                <el-button type="danger" size="small" :icon="TrashIcon" aria-label="删除规则" />
              </template>
            </el-popconfirm>
          </slot>
        </div>
      </div>
      <div class="card-content">
        <slot />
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
  @apply relative flex overflow-hidden rounded-zf-lg border border-zf-edge bg-surface shadow-zf-card transition-[border-color,box-shadow] duration-300;

  &:hover {
    @apply border-border-dark shadow-zf-card-hover;
  }

  .match-indicator {
    @apply w-1.5 shrink-0 bg-zf-tile transition-colors duration-200;
  }

  &.matched .match-indicator {
    @apply bg-success;
  }

  &.unmatched .match-indicator {
    @apply bg-border-dark;
  }

  .zf-drag-handle {
    @apply flex w-8 shrink-0 cursor-grab items-center justify-center border-r border-border-light bg-zf-tile text-placeholder hover:text-regular;

    &:active {
      @apply cursor-grabbing;
    }
  }

  .card-body {
    @apply min-w-0 flex-1 p-4;
  }

  .card-header {
    @apply mb-3 flex items-start justify-between gap-3;
  }

  .header-content {
    @apply min-w-0 flex-1;
  }

  .card-actions {
    @apply flex shrink-0 items-center gap-1;
  }

  .card-content {
    @apply space-y-3;
  }

  &.is-dimmed .card-content {
    @apply opacity-60;
  }
}

:global(.admin-rule-cards) {
  @apply space-y-3;
}

:global(.sortable-ghost) {
  @apply opacity-50;
}

:global(.sortable-drag) {
  @apply shadow-xl ring-2 ring-zp;
}
</style>
