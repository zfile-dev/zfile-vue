<template>
  <ExtensionSlot v-if="!authorized" name="admin.permission.proxy-limit-locked" />
  <el-tooltip
    v-if="authorized && !canDownload && !canUpload"
    content="该存储源未启用代理下载/上传，限速配置不生效"
    placement="top"
  >
    <span class="zf-permission-limit-pill cursor-help border border-border-light text-placeholder">
      <i-heroicons-no-symbol class="h-3.5 w-3.5 shrink-0" />
      未启用代理
    </span>
  </el-tooltip>
  <el-popover
    v-if="authorized && (canDownload || canUpload)"
    trigger="click"
    :placement="isMobile ? 'bottom-end' : 'left'"
    width="min(320px, calc(100vw - 48px))"
  >
    <template #reference>
      <button
        type="button"
        class="zf-permission-limit-trigger"
        data-permission-limit-trigger
        :aria-label="`配置 ${targetName} 的代理限速`"
      >
        <span
          v-if="canDownload"
          class="zf-permission-limit-pill"
          :class="limitPillClass(downloadLimit)"
        >
          <i-heroicons-arrow-down class="h-3 w-3 shrink-0" />
          <span>{{ displayLimit(downloadLimit) }}</span>
        </span>
        <span
          v-if="canUpload"
          class="zf-permission-limit-pill"
          :class="limitPillClass(uploadLimit)"
        >
          <i-heroicons-arrow-up class="h-3 w-3 shrink-0" />
          <span>{{ displayLimit(uploadLimit) }}</span>
        </span>
      </button>
    </template>
    <div class="max-md:max-h-[calc(50dvh_-_4rem)] max-md:overflow-y-auto">
      <div class="flex min-w-0 items-center gap-1.5 border-b border-border-light pb-2.5">
        <i-heroicons-bolt class="h-4 w-4 shrink-0 text-zp" />
        <span class="shrink-0 text-sm font-medium text-primary">代理限速</span>
        <span class="truncate text-xs text-secondary">· {{ targetName }}</span>
      </div>
      <div class="pt-3">
        <SpeedLimitForm
          v-if="canDownload"
          v-model="downloadLimit"
          :storage-limit-speed="storageDownloadLimit"
          direction="download"
        />
        <div v-if="canDownload && canUpload" class="my-3 border-t border-border-light"></div>
        <SpeedLimitForm
          v-if="canUpload"
          v-model="uploadLimit"
          :storage-limit-speed="storageUploadLimit"
          direction="upload"
        />
      </div>
    </div>
  </el-popover>
</template>

<script setup lang="ts">
import { isMobile } from '~/utils'
import SpeedLimitForm from '~/components/admin/user/SpeedLimitForm.vue'
import ExtensionSlot from '~/components/common/ExtensionSlot.vue'

type SpeedLimit = number | null | undefined

withDefaults(
  defineProps<{
    authorized?: boolean
    canDownload: boolean
    canUpload: boolean
    storageDownloadLimit?: SpeedLimit
    storageUploadLimit?: SpeedLimit
    targetName: string
  }>(),
  {
    authorized: true,
    storageDownloadLimit: undefined,
    storageUploadLimit: undefined,
  }
)

const downloadLimit = defineModel<SpeedLimit>('downloadLimit')
const uploadLimit = defineModel<SpeedLimit>('uploadLimit')

const displayLimit = (value: SpeedLimit) => {
  if (value === null || value === undefined) return '继承'
  if (value === 0) return '不限速'
  if (value >= 1024 && value % 1024 === 0) return `${value / 1024} MB/s`
  return `${value} KB/s`
}

const limitPillClass = (value: SpeedLimit) => {
  if (value === null || value === undefined) return 'border border-border-light text-secondary'
  if (value === 0) return 'bg-success-soft text-success'
  return 'bg-zp/10 text-zp'
}
</script>
