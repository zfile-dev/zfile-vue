<template>
  <el-table-column label="顺序" width="74" align="center">
    <template #default="{ $index }">
      <div class="flex items-center justify-center gap-1.5">
        <div
          data-storage-rule-drag-handle
          class="zf-storage-rule-handle"
          role="button"
          aria-label="拖拽调整优先级"
          title="拖拽调整优先级"
        >
          <Bars3Icon class="h-4 w-4" />
        </div>
        <span class="zf-rule-priority">{{ formatRulePriority($index) }}</span>
      </div>
    </template>
  </el-table-column>

  <el-table-column label="匹配规则与路径" min-width="165">
    <template #default="{ row, $index }">
      <div class="flex min-w-0 flex-wrap items-center gap-1.5">
        <span
          v-if="row.description"
          class="truncate font-medium text-regular"
          :title="row.description"
        >
          {{ row.description }}
        </span>
        <slot name="mode" :index="$index" />
        <RuleStatusBadge
          :start="row.effectiveStartTime"
          :end="row.effectiveEndTime"
          size="sm"
          class="shrink-0"
        />
      </div>
      <div class="mt-1 min-w-0 truncate text-xs text-secondary">
        <slot name="path" :index="$index" />
      </div>
    </template>
  </el-table-column>

  <slot></slot>

  <el-table-column label="操作" :width="actionsWidth" align="center">
    <template #default="{ row, $index }">
      <div class="zf-storage-rule-actions flex items-center justify-center gap-3">
        <StorageRuleRowActions
          @edit="emit('edit', $index)"
          @copy="emit('copy', $index)"
          @delete="emit('delete', $index)"
        >
          <template v-if="$slots['actions-before']" #before>
            <slot name="actions-before" :row="row" :index="$index"></slot>
          </template>
        </StorageRuleRowActions>
      </div>
    </template>
  </el-table-column>
</template>

<script setup lang="ts">
import RuleStatusBadge from '~/components/admin/storage-rule/RuleStatusBadge.vue'
import StorageRuleRowActions from '~/components/admin/storage-rule/StorageRuleRowActions.vue'
import { formatRulePriority } from '~/composables/admin/storage/useStorageRulePage'
import Bars3Icon from '~icons/heroicons/bars-3'

withDefaults(defineProps<{ actionsWidth?: number | string }>(), { actionsWidth: 170 })

const emit = defineEmits<{
  edit: [index: number]
  copy: [index: number]
  delete: [index: number]
}>()
</script>

<style scoped>
.zf-storage-rule-actions :deep(.el-button) {
  @apply m-0 px-0 text-[13px];
}
</style>
