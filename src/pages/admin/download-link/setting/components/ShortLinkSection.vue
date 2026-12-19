<template>
  <AdminSettingGroup
    id="link-setting-short"
    variant="card"
    :hue="LINK_SECTION_HUES['link-setting-short']"
    :icon="QrCodeIcon"
    title="短链"
    :changed-count="changes.sectionChanged('link-setting-short')"
  >
    <AdminSettingRow
      title="允许生成与访问短链"
      badge="全局"
      description="关闭后前台不提供短链，已有短链失效，各存储源的短链设置不生效。"
      label-for="link-setting-show-short-link"
      control-width="auto"
      v-bind="changes.rowBinding('showShortLink')"
    >
      <el-switch
        id="link-setting-show-short-link"
        v-model="config.showShortLink"
        aria-label="允许生成与访问短链"
      />
      <template #sub>
        <LinkFormatPreview :base="serverAddress" highlight="s/" rest="短链 Key" />
      </template>
    </AdminSettingRow>

    <AdminSettingRow
      title="有效期选项"
      description="点击设为默认，拖拽调整顺序。"
      control-width="lg"
      v-bind="changes.rowBinding('linkExpireTimes')"
    >
      <ExpireOptionEditor
        v-model="config.linkExpireTimes"
        value-mode="seconds"
        align="end"
        aria-label="短链有效期选项"
      />
    </AdminSettingRow>
  </AdminSettingGroup>
</template>

<script setup lang="ts">
import QrCodeIcon from '~icons/heroicons/qr-code'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import LinkFormatPreview from './LinkFormatPreview.vue'
import ExpireOptionEditor from '~/components/ExpireOptionEditor.vue'
import { LINK_SECTION_HUES, useLinkFieldChanges } from '../link-fields'

import type { LinkSettingFields } from '~/types/admin-setting'

const config = defineModel<LinkSettingFields>('config', { required: true })
const changes = useLinkFieldChanges()

defineProps<{
  serverAddress: string
}>()
</script>
