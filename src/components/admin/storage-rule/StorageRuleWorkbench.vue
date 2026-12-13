<template>
  <div class="rule-workbench">
    <div v-if="addButtonPosition === 'top'" class="rule-workbench__toolbar">
      <h2 class="flex min-w-0 items-center gap-2 text-sm font-semibold text-primary">
        <span
          v-if="ruleIcon"
          class="inline-flex size-8 shrink-0 items-center justify-center rounded-zf-md bg-zp/10 text-zp"
          ><component :is="ruleIcon" class="size-4" aria-hidden="true"
        /></span>
        {{ ruleTitle }}
        <span
          v-if="ruleCount !== null"
          class="rounded-zf-sm bg-zf-tile px-1.5 py-0.5 text-xs font-normal tabular-nums text-secondary"
          >{{ ruleCount }}</span
        >
      </h2>
      <div class="rule-workbench__toolbar-left">
        <slot name="toolbar-left">
          <el-button type="primary" :icon="addButtonIcon" @click="$emit('add')">
            {{ addButtonText }}
          </el-button>
        </slot>
      </div>
      <div v-if="$slots['toolbar-right']" class="rule-workbench__toolbar-right">
        <slot name="toolbar-right" />
      </div>
    </div>

    <template v-if="isPc">
      <slot name="pc-table"></slot>
    </template>
    <template v-else>
      <div class="admin-rule-cards" data-storage-rule-cards>
        <slot name="mobile-cards"></slot>
        <ZEmptyState v-if="!hasData" illustration="rule" :label="emptyText" compact />
      </div>
    </template>

    <div v-if="addButtonPosition === 'bottom'" class="mt-4">
      <el-button
        type="primary"
        plain
        class="storage-rule-add-button w-full"
        :icon="addButtonIcon"
        @click="$emit('add')"
      >
        {{ addButtonText }}
      </el-button>
    </div>
  </div>

  <ZDialog
    :model-value="dialogVisible"
    :size="dialogSize"
    top="6vh"
    :title="dialogTitle"
    :form-data="dialogFormData"
    append-to-body
    destroy-on-close
    dialog-class="zf-dialog-max-h-90"
    @update:model-value="$emit('update:dialogVisible', $event)"
    @opened="$emit('dialogOpened')"
  >
    <template v-if="$slots['dialog-header']" #header>
      <slot name="dialog-header"></slot>
    </template>

    <div v-if="dialogBodyVisible">
      <slot name="dialog-help"></slot>
      <slot name="dialog-body"></slot>
    </div>

    <template #footer="{ close }">
      <div class="flex justify-end gap-2.5">
        <el-button @click="close">取消</el-button>
        <el-button type="primary" @click="$emit('save')">
          {{ confirmText || `确认${isEditMode ? '修改' : '添加'}` }}
        </el-button>
      </div>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import type { DialogSize } from '~/components/common/dialog/types'
import PlusIcon from '~icons/heroicons/plus'

withDefaults(
  defineProps<{
    isPc: boolean
    hasData: boolean
    dialogVisible: boolean
    dialogFormData?: unknown
    dialogBodyVisible: boolean
    dialogTitle: string
    dialogSize?: DialogSize
    confirmText?: string
    isEditMode: boolean
    emptyText?: string
    addButtonText?: string
    addButtonIcon?: Component
    addButtonPosition?: 'top' | 'bottom'
    ruleTitle: string
    ruleIcon?: Component
    ruleCount?: number | null
  }>(),
  {
    dialogSize: 'md',
    confirmText: undefined,
    emptyText: '暂无规则',
    addButtonText: '新增规则',
    addButtonIcon: PlusIcon,
    addButtonPosition: 'bottom',
    ruleCount: null,
    ruleIcon: undefined,
    dialogFormData: undefined,
  }
)

defineEmits<{
  (_e: 'dialogOpened'): void
  (_e: 'add'): void
  (_e: 'save'): void
  (_e: 'update:dialogVisible', _value: boolean): void
}>()
</script>

<style scoped lang="scss">
.rule-workbench {
  @apply bg-transparent;
}

.rule-workbench__toolbar {
  @apply mb-4 flex items-center justify-between gap-3;
}

.rule-workbench__toolbar-left {
  @apply flex items-center gap-2 text-sm text-secondary;
}

.rule-workbench__toolbar-right {
  @apply flex items-center gap-2;
}

.admin-rule-cards {
  @apply divide-y divide-border-light overflow-hidden rounded-zf-lg border border-zf-edge bg-surface shadow-zf-frame;
}

.storage-rule-add-button {
  position: relative;
  min-height: 56px;
  border: 1.5px dashed var(--el-color-primary-light-5);
  background: var(--el-color-primary-light-9);
  font-weight: 500;
  letter-spacing: 0.02em;
  @apply text-zp;
  transition:
    background-color 0.25s ease,
    border-color 0.25s ease,
    color 0.25s ease,
    box-shadow 0.25s ease,
    transform 0.25s ease;

  :deep(.el-icon) {
    transition: transform 0.25s ease;
  }

  &:hover,
  &:focus {
    border-style: solid;
    background: var(--el-color-primary-light-8);
    @apply border-zp text-zp;
    transform: translateY(-1px);
    box-shadow: 0 6px 16px -8px rgb(var(--zfile-primary-rgb) / 0.45);

    :deep(.el-icon) {
      transform: rotate(90deg) scale(1.1);
    }
  }

  &:active {
    transform: translateY(0);
    box-shadow: 0 2px 6px -4px rgb(var(--zfile-primary-rgb) / 0.35);
  }
}
</style>
