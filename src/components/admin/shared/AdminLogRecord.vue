<template>
  <div class="flex items-start gap-3">
    <el-checkbox :model-value="selected" aria-label="选中此条记录" @change="emit('toggle')" />
    <div class="min-w-0 flex-1 space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="min-w-0 flex-1 basis-28"><slot name="identity" /></div>
        <slot name="result" />
      </div>
      <div class="flex items-center justify-between gap-2">
        <div class="flex min-w-0 flex-wrap gap-x-3 gap-y-1 text-xs tabular-nums text-secondary">
          <time>{{ row.createTime }}</time>
          <span class="break-all font-mono">{{ row.ip || '无 IP' }}</span>
        </div>
        <slot name="actions" />
      </div>
      <dl
        class="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 py-1 text-xs text-secondary"
      >
        <dt>设备</dt>
        <dd><AdminUserAgentCell :value="row.userAgent" /></dd>
        <dt>来源</dt>
        <dd><AdminRefererCell :value="row.referer" /></dd>
        <slot name="fields" />
      </dl>
    </div>
  </div>
</template>
<script setup lang="ts">
import AdminUserAgentCell from './AdminUserAgentCell.vue'
import AdminRefererCell from './AdminRefererCell.vue'
defineProps<{
  row: { createTime: string; ip?: string; userAgent?: string; referer?: string }
  selected: boolean
}>()
const emit = defineEmits<{ toggle: [] }>()
</script>
