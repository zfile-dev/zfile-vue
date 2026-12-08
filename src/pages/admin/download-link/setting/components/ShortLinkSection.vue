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
        v-model="expireOptions"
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
import type { LinkExpireTime } from '~/types/admin-setting'

export interface ShortLinkConfigModel {
  showShortLink: boolean
  linkExpireTimes: LinkExpireTime[]
}

const config = defineModel<ShortLinkConfigModel>('config', { required: true })
const changes = useLinkFieldChanges()

defineProps<{
  serverAddress: string
}>()

const expireOptions = computed<any[]>({
  get(): LinkExpireTime[] {
    const raw = config.value.linkExpireTimes as unknown
    if (Array.isArray(raw)) {
      return raw.map((item: any) => {
        if (typeof item === 'object' && item !== null && 'seconds' in item) {
          return item as LinkExpireTime
        }
        const sec = Number(item)
        if (sec === -1) {
          return { value: 1, unit: 'forever', seconds: -1 }
        }
        if (sec % 86400 === 0) {
          return { value: sec / 86400, unit: 'd', seconds: sec }
        }
        if (sec % 3600 === 0) {
          return { value: sec / 3600, unit: 'h', seconds: sec }
        }
        if (sec % 60 === 0) {
          return { value: sec / 60, unit: 'm', seconds: sec }
        }
        return { value: sec, unit: 's', seconds: sec }
      })
    }
    if (typeof raw === 'string' && (raw as string).trim()) {
      try {
        const parsed = JSON.parse(raw as string)
        if (Array.isArray(parsed)) return parsed
      } catch {
        return (raw as string).split(',').map((s) => {
          const sec = Number(s.trim())
          if (sec === -1) return { value: 1, unit: 'forever', seconds: -1 }
          if (sec % 86400 === 0) return { value: sec / 86400, unit: 'd', seconds: sec }
          if (sec % 3600 === 0) return { value: sec / 3600, unit: 'h', seconds: sec }
          if (sec % 60 === 0) return { value: sec / 60, unit: 'm', seconds: sec }
          return { value: sec, unit: 's', seconds: sec }
        })
      }
    }
    return [
      { value: 1, unit: 'd', seconds: 86400 },
      { value: 7, unit: 'd', seconds: 604800 },
      { value: 1, unit: 'forever', seconds: -1 },
    ]
  },
  set(val: LinkExpireTime[]) {
    config.value.linkExpireTimes = Array.isArray(val) ? val : []
  },
})
</script>
