<template>
  <AdminSettingGroup
    id="link-setting-direct"
    variant="card"
    :hue="LINK_SECTION_HUES['link-setting-direct']"
    :icon="LinkIcon"
    title="直链"
    :changed-count="changes.sectionChanged('link-setting-direct')"
  >
    <AdminSettingRow
      title="允许使用路径直链"
      badge="全局"
      description="关闭后前台不提供直链，各存储源的直链设置不生效。"
      label-for="link-setting-show-path-link"
      control-width="auto"
      v-bind="changes.rowBinding('showPathLink')"
    >
      <el-switch
        id="link-setting-show-path-link"
        v-model="config.showPathLink"
        aria-label="允许使用路径直链"
      />
    </AdminSettingRow>

    <AdminSettingRow
      title="直链前缀"
      label-for="link-setting-direct-prefix"
      required
      control-width="lg"
      v-bind="changes.rowBinding('directLinkPrefix')"
      :error="prefixError"
    >
      <div class="w-full">
        <el-input
          id="link-setting-direct-prefix"
          ref="prefixInputRef"
          v-model.trim="config.directLinkPrefix"
          placeholder="例如 directlink 或 p"
          clearable
          :disabled="!config.showPathLink"
        />
      </div>
      <template #sub>
        <LinkFormatPreview
          :base="serverAddress"
          :highlight="config.directLinkPrefix || '前缀'"
          rest="/存储源别名/文件路径"
        />
      </template>
    </AdminSettingRow>
  </AdminSettingGroup>
</template>

<script setup lang="ts">
import type { InputInstance } from 'element-plus'
import LinkIcon from '~icons/heroicons/link'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import LinkFormatPreview from './LinkFormatPreview.vue'
import { LINK_SECTION_HUES, useLinkFieldChanges } from '../link-fields'
import { existStorageKeyReq } from '~/api/admin/admin-storage'
import { getStorageKeyFormatError } from '~/composables/admin/storage/storage-key-rule'

import type { LinkSettingFields } from '~/types/admin-setting'

const config = defineModel<LinkSettingFields>('config', { required: true })
const changes = useLinkFieldChanges()

const props = defineProps<{
  saved: LinkSettingFields | null
  serverAddress: string
}>()

const prefixError = ref('')
const prefixInputRef = ref<InputInstance>()

const needsCheck = computed(
  () =>
    config.value.showPathLink &&
    (!props.saved?.showPathLink || config.value.directLinkPrefix !== props.saved.directLinkPrefix)
)
let revision = 0
let timer: ReturnType<typeof setTimeout> | undefined
const invalidate = () => {
  revision++
  clearTimeout(timer)
  prefixError.value = ''
}
const checkPrefix = async () => {
  invalidate()
  if (!needsCheck.value) return true
  const current = revision
  const value = config.value.directLinkPrefix
  const formatError = value
    ? getStorageKeyFormatError(value, { label: '直链前缀', allowedSystemNames: ['directlink'] })
    : '直链前缀不能为空'
  if (formatError) {
    prefixError.value = formatError
    return false
  }
  try {
    const res = await existStorageKeyReq({ storageKey: value })
    if (current !== revision) return false
    prefixError.value = res.data ? '不可与已有存储源别名重复，请更换' : ''
  } catch {
    if (current !== revision) return false
    prefixError.value = '暂时无法校验前缀是否可用，请稍后重试'
  }
  return !prefixError.value
}

const validate = async () => {
  if (await checkPrefix()) return true
  prefixInputRef.value?.input?.scrollIntoView({ block: 'center' })
  prefixInputRef.value?.focus()
  return false
}

const errorCount = computed(() => (prefixError.value ? 1 : 0))

defineExpose({ validate, errorCount })

watch(
  () => [config.value.directLinkPrefix, config.value.showPathLink, props.saved],
  () => {
    invalidate()
    if (!config.value.showPathLink && props.saved)
      config.value.directLinkPrefix = props.saved.directLinkPrefix
    if (needsCheck.value) timer = setTimeout(checkPrefix, 300)
  }
)
onScopeDispose(invalidate)
</script>
