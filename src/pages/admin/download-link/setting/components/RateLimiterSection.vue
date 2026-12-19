<template>
  <AdminSettingGroup
    id="link-setting-rate-limit"
    variant="card"
    :hue="LINK_SECTION_HUES['link-setting-rate-limit']"
    :icon="ClockIcon"
    title="下载限流"
    :changed-count="changes.sectionChanged('link-setting-rate-limit')"
  >
    <AdminSettingRow
      title="单 IP 请求频率"
      description="直链和短链合并计数，包括失败的请求。任一值为 0 时不限频。"
      control-width="auto"
      v-bind="changes.rowBinding('rateLimit')"
    >
      <div class="flex flex-wrap items-center gap-2 text-sm text-regular">
        <span>每</span>
        <el-input-number
          v-model="config.linkLimitSecond"
          :min="0"
          :max="2147483647"
          :precision="0"
          :controls="false"
          align="left"
          class="!w-28"
          aria-label="统计时长（秒）"
        >
          <template #suffix>秒</template>
        </el-input-number>
        <span>最多</span>
        <el-input-number
          v-model="config.linkDownloadLimit"
          :min="0"
          :max="2147483647"
          :precision="0"
          :controls="false"
          align="left"
          class="!w-32"
          aria-label="最多请求次数"
        >
          <template #suffix>次</template>
        </el-input-number>
      </div>
      <template #sub>
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-secondary">
          <span>
            你的 IP
            <code class="font-mono text-primary">{{ clientIp || '检测中…' }}</code>
          </span>
          <span aria-hidden="true">·</span>
          <router-link to="/admin/access-setting" class="text-zp hover:underline">
            配置真实 IP 识别
          </router-link>
          <span aria-hidden="true">·</span>
          <el-button link type="primary" class="!text-xs" @click="emit('openStats')">
            查看实时统计
          </el-button>
        </div>
      </template>
    </AdminSettingRow>
  </AdminSettingGroup>
</template>

<script setup lang="ts">
import ClockIcon from '~icons/heroicons/clock'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import { LINK_SECTION_HUES, useLinkFieldChanges } from '../link-fields'

import type { LinkSettingFields } from '~/types/admin-setting'

const config = defineModel<LinkSettingFields>('config', { required: true })
const changes = useLinkFieldChanges()

defineProps<{
  clientIp: string
}>()

const emit = defineEmits<{
  (e: 'openStats'): void
}>()
</script>
