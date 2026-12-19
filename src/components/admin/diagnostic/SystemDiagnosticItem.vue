<template>
  <details
    class="zf-admin-diagnostic-item"
    :data-state="item.state"
    :data-testid="`diagnostic-item-${item.key}`"
    :open="expanded"
  >
    <summary
      class="zf-admin-diagnostic-item__summary"
      :aria-disabled="!isFinished"
      @click.prevent="isFinished && $emit('toggle', item.key)"
    >
      <span class="zf-admin-diagnostic-item__status" :class="statusToneClass">
        <i-heroicons-arrow-path
          v-if="item.state === 'RUNNING'"
          class="zf-admin-diagnostic-item__spinner"
          aria-hidden="true"
        />
        <i-heroicons-clock v-else-if="item.state === 'PENDING'" aria-hidden="true" />
        <component :is="statusMeta.icon" v-else-if="statusMeta" aria-hidden="true" />
        {{ statusLabel }}
      </span>
      <h3 class="zf-admin-diagnostic-item__name">{{ item.name }}</h3>
      <p class="zf-admin-diagnostic-item__message">
        <template v-if="item.message">{{ item.message }}</template>
        <template v-else-if="item.state === 'RUNNING'">正在检查，请稍候…</template>
        <template v-else-if="item.state === 'PENDING'">等待开始检测</template>
      </p>
      <span class="zf-admin-diagnostic-item__cost font-mono">{{
        isFinished && item.costMs > 0 ? formatCost(item.costMs) : '—'
      }}</span>
      <i-heroicons-chevron-down
        class="zf-admin-diagnostic-item__chevron"
        :class="{ 'rotate-180': expanded, invisible: !isFinished }"
        aria-hidden="true"
      />
    </summary>
    <div v-if="isFinished" class="zf-admin-diagnostic-item__details">
      <dl v-if="hasDetails" class="zf-admin-diagnostic-item__details-grid">
        <template v-for="(value, name) in item.details" :key="name">
          <dt>{{ name }}</dt>
          <dd>{{ value }}</dd>
        </template>
      </dl>
      <div class="zf-admin-diagnostic-item__actions">
        <button
          type="button"
          class="zf-btn-action zf-admin-diagnostic-item__action"
          @click="$emit('copy', item)"
        >
          <i-heroicons-document-duplicate aria-hidden="true" />复制此项
        </button>
        <button
          v-if="retryable"
          type="button"
          class="zf-btn-action zf-admin-diagnostic-item__action"
          :disabled="retryDisabled"
          @click="$emit('retry', item)"
        >
          <i-heroicons-arrow-path aria-hidden="true" />重新检测此项
        </button>
        <button
          v-if="diagnosticAction"
          type="button"
          class="zf-btn-action zf-admin-diagnostic-item__action"
          @click="$emit('navigate', diagnosticAction)"
        >
          <i-heroicons-arrow-up-right aria-hidden="true" />{{ diagnosticAction.label }}
        </button>
      </div>
    </div>
  </details>
</template>

<script setup lang="ts">
import type { DiagnosticItemResult } from '~/api/admin/admin-diagnostic'
import {
  formatCost,
  isRetryableStatus,
  resolveDiagnosticAction,
  STATUS_META,
  type DiagnosticAction,
} from '~/components/admin/diagnostic/diagnostic-view'

const props = defineProps<{
  item: DiagnosticItemResult
  expanded: boolean
  retryDisabled?: boolean
}>()

defineEmits<{
  toggle: [_key: string]
  copy: [_item: DiagnosticItemResult]
  retry: [_item: DiagnosticItemResult]
  navigate: [_action: DiagnosticAction]
}>()

const isFinished = computed(() => props.item.state === 'FINISHED')
const retryable = computed(() => isFinished.value && isRetryableStatus(props.item.status))
const diagnosticAction = computed(() => resolveDiagnosticAction(props.item))
const statusMeta = computed(() =>
  isFinished.value && props.item.status ? STATUS_META[props.item.status] : null
)
const hasDetails = computed(() => Object.keys(props.item.details).length > 0)
const statusToneClass = computed(() => {
  if (props.item.state === 'RUNNING') return 'zf-admin-diagnostic-item__status--running'
  return statusMeta.value ? statusMeta.value.iconClass : 'text-secondary'
})
const statusLabel = computed(() => {
  if (props.item.state === 'RUNNING') return '检测中'
  if (props.item.state === 'PENDING') return '等待中'
  return statusMeta.value?.label
})
</script>

<style scoped>
.zf-admin-diagnostic-item {
  border-bottom: 1px solid var(--el-border-color-lighter);
  overflow-wrap: anywhere;
  transition: background-color 240ms ease-out;
}
.zf-admin-diagnostic-item[data-state='RUNNING'] {
  background: color-mix(in srgb, var(--zfile-primary) 5%, transparent);
}
.zf-admin-diagnostic-item__summary {
  @apply grid items-center gap-x-3;
  grid-template-columns: var(--zf-diagnostic-columns);
  padding: 11px 0;
  cursor: pointer;
  list-style: none;
}
.zf-admin-diagnostic-item__summary::-webkit-details-marker {
  display: none;
}
.zf-admin-diagnostic-item__summary[aria-disabled='true'] {
  cursor: default;
}
.zf-admin-diagnostic-item__status {
  @apply inline-flex items-center whitespace-nowrap font-medium;
  gap: 5px;
  font-size: 12px;
}
.zf-admin-diagnostic-item__status svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}
.zf-admin-diagnostic-item__status--running {
  color: var(--zfile-primary);
}
.zf-admin-diagnostic-item__name {
  @apply min-w-0 font-medium;
  font-size: 13px;
}
.zf-admin-diagnostic-item__message {
  @apply min-w-0 text-regular;
  font-size: 12px;
}
.zf-admin-diagnostic-item__cost {
  @apply text-right text-secondary;
  font-size: 12px;
}
.zf-admin-diagnostic-item__chevron {
  @apply h-4 w-4 text-secondary;
  transition: transform 200ms;
}
.zf-admin-diagnostic-item__details {
  padding: 2px 0 16px 80px;
}
.zf-admin-diagnostic-item__details-grid {
  display: grid;
  grid-template-columns: 90px minmax(0, 1fr);
  gap: 6px 16px;
  padding-block: 10px;
  font-size: 13px;
}
.zf-admin-diagnostic-item__details-grid dt {
  color: var(--el-text-color-secondary);
}
.zf-admin-diagnostic-item__details-grid dd {
  overflow-wrap: anywhere;
}
.zf-admin-diagnostic-item__actions {
  @apply flex flex-wrap items-center gap-2;
  margin-top: 5px;
}
.zf-admin-diagnostic-item__action {
  @apply inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-medium;
  min-height: 34px;
  padding: 4px 6px;
  border-radius: var(--zf-radius-md);
  color: var(--zfile-primary);
  font-size: 13px;
}
.zf-admin-diagnostic-item__action svg {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}
.zf-admin-diagnostic-item__action:disabled {
  @apply cursor-not-allowed opacity-40;
}
.zf-admin-diagnostic-item__spinner {
  @apply animate-spin motion-reduce:animate-none;
}
@media (max-width: 768px) {
  .zf-admin-diagnostic-item__summary {
    grid-template-columns: minmax(0, 1fr) auto 16px;
    row-gap: 6px;
    column-gap: 8px;
    padding-block: 14px;
  }
  .zf-admin-diagnostic-item__name {
    grid-area: 1 / 1 / 2 / 3;
    font-size: 14px;
  }
  .zf-admin-diagnostic-item__status {
    grid-area: 2 / 1;
  }
  .zf-admin-diagnostic-item__cost {
    grid-area: 2 / 2;
  }
  .zf-admin-diagnostic-item__message {
    grid-area: 3 / 1 / 4 / -1;
    font-size: 13px;
  }
  .zf-admin-diagnostic-item__chevron {
    grid-area: 1 / 3;
  }
  .zf-admin-diagnostic-item__details {
    padding: 0 0 14px;
  }
  .zf-admin-diagnostic-item__action {
    min-height: 44px;
  }
}
@media (max-width: 640px) {
  .zf-admin-diagnostic-item__details-grid {
    grid-template-columns: 68px minmax(0, 1fr);
    gap: 8px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .zf-admin-diagnostic-item,
  .zf-admin-diagnostic-item__chevron {
    transition: none;
  }
}
</style>
