<template>
  <AdminSettingGroup
    id="link-setting-referer"
    variant="card"
    :hue="LINK_SECTION_HUES['link-setting-referer']"
    :icon="ShieldCheckIcon"
    title="Referer 防盗链"
    :changed-count="changes.sectionChanged('link-setting-referer')"
  >
    <AdminSettingRow
      title="防盗链模式"
      block
      data-admin-search-keywords="白名单 黑名单"
      v-bind="changes.rowBinding('refererType')"
    >
      <AdminRadioCardGroup
        v-model="config.refererType"
        :options="modeOptions"
        label="防盗链模式"
        test-id-prefix="admin-link-referer-mode"
        class="grid-cols-1 gap-2.5 sm:grid-cols-3"
      />
    </AdminSettingRow>

    <template v-if="config.refererType !== 'off'">
      <AdminSettingRow
        title="允许 Referer 为空"
        description="直接打开链接或用下载工具下载时，Referer 通常为空。"
        label-for="link-setting-referer-allow-empty"
        control-width="auto"
        child
        v-bind="changes.rowBinding('refererAllowEmpty')"
      >
        <el-switch
          id="link-setting-referer-allow-empty"
          v-model="config.refererAllowEmpty"
          aria-label="允许 Referer 为空"
        />
      </AdminSettingRow>

      <AdminSettingRow
        title="来源规则"
        description="一行一条，需带协议头，支持 * 和 ** 通配符。"
        label-for="link-setting-referer-rules"
        control-width="lg"
        child
        v-bind="changes.rowBinding('refererValue')"
      >
        <el-input
          id="link-setting-referer-rules"
          v-model="config.refererValue"
          type="textarea"
          :rows="5"
          class="font-mono"
          placeholder="http://*example.com/**&#10;https://*example.com/**&#10;*://*.mysite.com/**"
        />
        <div class="flex w-full flex-wrap items-center gap-x-4 gap-y-1 text-sm sm:justify-end">
          <span class="text-secondary">快速添加</span>
          <el-button link type="primary" @click="applySiteDomainPreset">本站域名</el-button>
          <el-button
            link
            type="primary"
            @click="appendPreset('*://*.baidu.com/**\n*://*.google.com/**\n*://*.bing.com/**')"
          >
            主流搜索引擎
          </el-button>
          <el-button link type="primary" @click="appendPreset('*://*example.com/**')">
            泛域名示例
          </el-button>
          <span class="text-xs text-secondary" aria-live="polite">{{ quickHint }}</span>
        </div>
        <div class="flex w-full sm:justify-end">
          <RefererTestPopover :rules="config.refererValue || ''" :mode="config.refererType" />
        </div>
      </AdminSettingRow>
    </template>
  </AdminSettingGroup>
</template>

<script setup lang="ts">
import ShieldCheckIcon from '~icons/heroicons/shield-check'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import AdminRadioCardGroup from '~/components/admin/shared/AdminRadioCardGroup.vue'
import RefererTestPopover from './RefererTestPopover.vue'
import { LINK_SECTION_HUES, useLinkFieldChanges } from '../link-fields'
import useInlineHint from '~/composables/admin/useInlineHint'

export interface RefererConfigModel {
  refererType: 'off' | 'white_list' | 'black_list'
  refererAllowEmpty: boolean
  refererValue: string
}

const config = defineModel<RefererConfigModel>('config', { required: true })
const changes = useLinkFieldChanges()

const props = defineProps<{
  serverAddress: string
}>()

const { hint: quickHint, show: showQuickHint } = useInlineHint()

const modeOptions = [
  { value: 'off', title: '关闭', description: '任何网页都可以直接引用直链。' },
  { value: 'white_list', title: '白名单', description: '只允许规则中的来源下载。' },
  { value: 'black_list', title: '黑名单', description: '拒绝规则中的来源下载。' },
] as const

const splitLines = (value: string) =>
  value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

const appendPreset = (presets: string) => {
  const rules = new Set(splitLines(config.value.refererValue || ''))
  const originalSize = rules.size
  splitLines(presets).forEach((rule) => rules.add(rule))
  const added = rules.size - originalSize
  if (!added) {
    showQuickHint('已包含这些规则')
    return
  }
  config.value.refererValue = Array.from(rules).join('\n')
  showQuickHint(`已追加 ${added} 条`)
}

const applySiteDomainPreset = () => {
  try {
    const url = new URL(props.serverAddress)
    const hostname = url.hostname
    const preset = `*://${hostname}/**`
    appendPreset(preset)
  } catch (_e) {
    appendPreset('*://localhost/**')
  }
}
</script>
