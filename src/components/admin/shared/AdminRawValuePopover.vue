<template>
  <el-popover
    trigger="click"
    placement="bottom-start"
    width="min(360px, calc(100vw - 32px))"
    :persistent="false"
    popper-class="zf-admin-raw-popover"
  >
    <template #reference>
      <button type="button" class="zf-admin-cell-trigger" :title="`查看${title}`">
        <slot></slot>
      </button>
    </template>
    <div class="zf-admin-raw">
      <div class="zf-admin-raw__head">
        <span>{{ title }}</span>
        <ZCopyButton :text="value" :label="copyLabel" bordered />
      </div>
      <div class="zf-admin-raw__value">{{ value }}</div>
      <dl v-if="rows.length" class="zf-admin-raw__rows">
        <template v-for="row in rows" :key="row.label">
          <dt>{{ row.label }}</dt>
          <dd>{{ row.value || '—' }}</dd>
        </template>
      </dl>
    </div>
  </el-popover>
</template>

<script setup lang="ts">
import ZCopyButton from '~/components/ZCopyButton.vue'

export interface AdminRawValueRow {
  label: string
  value: string
}

withDefaults(
  defineProps<{
    title: string
    value: string
    copyLabel: string
    rows?: AdminRawValueRow[]
  }>(),
  {
    rows: () => [],
  }
)
</script>

<style scoped>
.zf-admin-raw__head {
  @apply mb-2.5 flex items-center justify-between gap-2 text-sm font-semibold text-primary;
}

.zf-admin-raw__value {
  @apply max-h-32 select-all overflow-auto break-all rounded-zf-md border border-border-light bg-zf-tile px-2.5 py-2 font-mono text-xs leading-relaxed text-primary;
}

.zf-admin-raw__rows {
  @apply m-0 mt-3 grid grid-cols-[56px_1fr] gap-x-2.5 gap-y-1.5 text-xs;

  dt {
    @apply text-placeholder;
  }

  dd {
    @apply m-0 break-all text-regular;
  }
}
</style>
