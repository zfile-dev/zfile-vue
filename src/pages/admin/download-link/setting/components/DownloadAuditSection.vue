<template>
  <AdminSettingGroup
    id="link-setting-download-log"
    variant="card"
    :hue="LINK_SECTION_HUES['link-setting-download-log']"
    :icon="ClipboardDocumentListIcon"
    title="下载日志"
    :changed-count="changes.sectionChanged('link-setting-download-log')"
  >
    <AdminSettingRow title="记录哪些下载" block v-bind="changes.rowBinding('recordLogs')">
      <template #description>
        已开启 {{ selected.length }} / {{ logOptions.length }} 项 ·
        <el-button
          link
          type="primary"
          :disabled="selected.length === logOptions.length"
          @click="selected = logOptions.map((option) => option.value)"
        >
          全选
        </el-button>
        <el-button link type="primary" :disabled="!selected.length" @click="selected = []">
          全不选
        </el-button>
      </template>
      <AdminCheckCardGroup
        v-model="selected"
        :options="logOptions"
        label="记录哪些下载"
        class="sm:grid-cols-2 lg:grid-cols-3"
        test-id-prefix="admin-link-record-log"
      />
    </AdminSettingRow>

    <AdminSettingRow title="查看日志" control-width="auto">
      <router-link to="/admin/download-link/log" class="link inline-flex items-center text-sm">
        前往直/短链日志
        <i-heroicons-arrow-right class="ml-1 h-4 w-4" aria-hidden="true" />
      </router-link>
    </AdminSettingRow>
  </AdminSettingGroup>
</template>

<script setup lang="ts">
import ClipboardDocumentListIcon from '~icons/heroicons/clipboard-document-list'
import LinkIcon from '~icons/heroicons/link'
import QrCodeIcon from '~icons/heroicons/qr-code'
import ArrowsRightLeftIcon from '~icons/heroicons/arrows-right-left'
import ComputerDesktopIcon from '~icons/heroicons/computer-desktop'
import EyeIcon from '~icons/heroicons/eye'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import AdminCheckCardGroup from '~/components/admin/shared/AdminCheckCardGroup.vue'
import type { AdminCheckCardOption } from '~/types/admin/check-card'
import { RECORD_LOG_SWITCHES, type LogConfigKey } from '~/composables/admin/recordLogSwitches'
import { LINK_SECTION_HUES, useLinkFieldChanges } from '../link-fields'

import type { LinkSettingFields } from '~/types/admin-setting'
const config = defineModel<LinkSettingFields>('config', { required: true })
const changes = useLinkFieldChanges()

const LOG_CARD_DETAILS: Record<LogConfigKey, { description: string; icon: Component }> = {
  recordDirectLinkDownloadLog: { description: '通过路径直链下载文件时记录', icon: LinkIcon },
  recordShortLinkDownloadLog: { description: '通过短链下载文件时记录', icon: QrCodeIcon },
  recordProxyDownloadLog: {
    description: '由 ZFile 代理 S3、OneDrive 等存储源下载时记录',
    icon: ArrowsRightLeftIcon,
  },
  recordFrontendDownloadLog: {
    description: '在文件列表或分享页点击下载时记录',
    icon: ComputerDesktopIcon,
  },
  recordPreviewLog: { description: '在线预览图片、视频、文档时记录', icon: EyeIcon },
}

const logOptions: AdminCheckCardOption<LogConfigKey>[] = RECORD_LOG_SWITCHES.map((meta) => ({
  value: meta.key,
  title: meta.shortLabel,
  ...LOG_CARD_DETAILS[meta.key],
}))

const selected = computed<LogConfigKey[]>({
  get: () => logOptions.filter((option) => config.value[option.value]).map((o) => o.value),
  set: (keys) => {
    logOptions.forEach((option) => {
      config.value[option.value] = keys.includes(option.value)
    })
  },
})
</script>
