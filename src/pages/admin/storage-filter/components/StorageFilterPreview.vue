<template>
  <aside
    class="zf-storage-filter-preview flex min-h-0 min-w-0 flex-col overflow-hidden rounded-zf-lg border border-zf-edge bg-surface shadow-zf-frame"
    data-testid="storage-filter-preview"
  >
    <RulePreviewToolbar
      v-model:user-id="userId"
      v-model:mode="mode"
      :title="`${storageName || '存储源'} · 过滤效果预览`"
      :users="userOptions"
      :time="time"
      mode-switchable
      time-test-id="storage-filter-preview-time"
    />

    <RulePreviewBreadcrumb
      :current-path="currentPath"
      :root-path="result.rootPath"
      @navigate="loadPreview"
    />

    <div v-loading="loading || !loaded" class="min-h-0 flex-1 overflow-y-auto p-3">
      <p
        v-if="currentNotice"
        class="zf-tone--warning mb-2 rounded-zf-md border px-3 py-2 text-xs leading-5"
        role="status"
      >
        {{ currentNotice }}
      </p>
      <template v-if="!(mode === 'preview' && currentBlocked)">
        <div
          v-for="item in visibleItems"
          :key="`${item.type}:${item.visibleFullPath}`"
          class="group mb-1 flex w-full items-center gap-3 rounded-zf-md px-3 py-2.5 transition-colors hover:bg-zf-hover"
          :data-path="item.visibleFullPath"
          :data-file-type="item.type"
        >
          <component
            :is="item.type === 'FOLDER' ? 'button' : 'div'"
            :type="item.type === 'FOLDER' ? 'button' : undefined"
            class="flex min-w-0 flex-1 items-center gap-3 rounded-zf-sm text-left"
            @click="openItem(item)"
          >
            <FileTypeIcon
              :name="itemIconName(item)"
              class="h-6 w-6 shrink-0"
              :class="{ 'opacity-60': mode === 'inspect' && item.hidden }"
            />
            <span
              class="min-w-0 flex-1 truncate text-sm font-medium"
              :class="
                mode === 'inspect' && item.hidden ? 'text-secondary line-through' : 'text-regular'
              "
            >
              {{ item.name }}<span v-if="item.type === 'FOLDER'" class="text-placeholder">/</span>
            </span>
          </component>
          <ElButton
            v-if="mode === 'inspect' && primaryRuleIndex(item) !== undefined"
            text
            size="small"
            :icon="MagnifyingGlassIcon"
            title="定位到决定此结果的规则"
            aria-label="定位到决定此结果的规则"
            @click.stop="emit('locateRule', primaryRuleIndex(item)!)"
          />
          <ElTag
            v-if="mode === 'inspect' || itemState(item).showInPreview"
            size="small"
            effect="light"
            :type="itemState(item).tagType"
            :title="reasonText(item)"
          >
            {{ itemState(item).label }}
          </ElTag>
        </div>
      </template>

      <div
        v-if="
          loaded && !loading && (!visibleItems.length || (mode === 'preview' && currentBlocked))
        "
        class="flex min-h-52 flex-col items-center justify-center text-center"
      >
        <template v-if="loadFailed">
          <p class="break-all text-sm text-secondary" role="alert">{{ loadError }}</p>
          <ElButton class="mt-3" @click="loadPreview()">重试</ElButton>
        </template>
        <p v-else-if="mode === 'preview' && currentBlocked" class="text-sm text-secondary">
          当前身份打不开这个目录
        </p>
        <p v-else class="text-sm text-secondary">
          {{
            mode === 'preview' && result.items.length ? '当前身份看不到这个目录里的内容' : '空目录'
          }}
        </p>
      </div>
    </div>

    <p
      v-if="result.truncated"
      class="mx-4 mb-3 flex items-center justify-center gap-1.5 text-xs leading-5 text-secondary"
    >
      <i-heroicons-exclamation-triangle
        class="h-3.5 w-3.5 shrink-0 text-warning"
        aria-hidden="true"
      />
      当前目录超过 500 项，仅预览前 500 项
    </p>
    <p
      v-if="result.exempt"
      class="zf-tone--warning mx-4 mb-3 rounded-zf-md border px-3 py-2 text-xs leading-5"
    >
      该用户拥有「忽略隐藏」权限，不受过滤规则限制。
    </p>
    <p
      v-else-if="time.atLabel.value"
      class="mx-4 mb-3 rounded-zf-md border border-border-light bg-zf-tile px-3 py-2 text-xs leading-5 text-regular"
    >
      按 {{ time.atLabel.value }} 的规则状态预览
    </p>
    <p
      v-if="dirty && !result.exempt"
      class="zf-tone--primary mx-4 mb-3 rounded-zf-md border px-3 py-2 text-xs leading-5"
    >
      预览已包含未保存的修改
    </p>
  </aside>
</template>

<script setup lang="ts">
import { useDebounceFn } from '@vueuse/core'
import MagnifyingGlassIcon from '~icons/heroicons/magnifying-glass'

import { previewStorageFilterReq } from '~/api/admin/admin-storage'
import FileTypeIcon from '~/components/FileTypeIcon.vue'
import RulePreviewBreadcrumb from '~/components/admin/storage-rule/RulePreviewBreadcrumb.vue'
import RulePreviewToolbar from '~/components/admin/storage-rule/RulePreviewToolbar.vue'
import type { StorageFilterRule } from '~/composables/admin/storage/storage-filter'
import useRulePreviewLoader from '~/composables/admin/storage/useRulePreviewLoader'
import useRulePreviewTime from '~/composables/admin/storage/useRulePreviewTime'
import useRulePreviewUsers from '~/composables/admin/storage/useRulePreviewUsers'
import type { RulePreviewMode } from '~/types/admin/rule-preview'
import type {
  StorageFilterPreviewItem,
  StorageFilterPreviewResult,
} from '~/types/admin/storage-filter'
import { getFileIconName } from '~/utils'
import { describeFilterRuleTarget } from '~/pages/admin/storage-filter/components/storage-filter-rule'

const props = defineProps<{
  storageId: string
  storageName?: string
  rules: StorageFilterRule[]
  dirty: boolean
}>()

const emit = defineEmits<{
  locateRule: [index: number]
}>()

type TagType = 'info' | 'warning' | 'danger' | 'success'

const ruleLabel = (rule: StorageFilterRule) => rule.description || describeFilterRuleTarget(rule)

const { userId, options: userOptions } = useRulePreviewUsers()
const mode = ref<RulePreviewMode>('inspect')
const time = useRulePreviewTime(() => props.rules, ruleLabel)

const requestRules = computed(() =>
  props.rules.map((rule) => ({
    expression: rule.expression,
    mode: rule.mode,
    effectiveStartTime: rule.effectiveStartTime || null,
    effectiveEndTime: rule.effectiveEndTime || null,
  }))
)

const {
  loading,
  loaded,
  loadFailed,
  loadError,
  currentPath,
  result,
  load: loadPreview,
} = useRulePreviewLoader<StorageFilterPreviewResult>({
  initial: () => ({ path: '/', rootPath: '/', truncated: false, exempt: false, items: [] }),
  ready: () => userId.value !== undefined,
  fetch: (path) =>
    previewStorageFilterReq(props.storageId, {
      userId: userId.value,
      path,
      at: time.at.value || null,
      rules: requestRules.value,
    }),
})

const visibleItems = computed(() =>
  mode.value === 'preview' ? result.value.items.filter((item) => !item.hidden) : result.value.items
)

const currentBlocked = computed(() => Boolean(result.value.current?.accessDenied))

const currentNotice = computed(() => {
  const current = result.value.current
  if (!current || result.value.exempt) return ''
  if (current.accessDenied) {
    return mode.value === 'inspect' ? '当前身份打不开这个目录，下面是它实际包含的内容。' : ''
  }
  if (current.hidden) return '这个目录在上级列表中不可见，知道地址仍能打开。'
  return ''
})

const ruleModeOf = (index: number) => props.rules[index]?.mode

const itemState = (
  item: StorageFilterPreviewItem
): { label: string; tagType: TagType; showInPreview: boolean } => {
  const modes = item.matchedRuleIndexes.map(ruleModeOf)
  if (item.type === 'FOLDER') {
    if (item.accessDenied) return { label: '禁止访问', tagType: 'danger', showInPreview: false }
    if (item.hidden) return { label: '隐藏', tagType: 'info', showInPreview: false }
    return { label: '显示', tagType: 'success', showInPreview: false }
  }
  if (modes.includes('inaccessible')) {
    return { label: '禁止访问', tagType: 'danger', showInPreview: false }
  }
  if (item.downloadDenied) {
    return item.hidden
      ? { label: '禁止下载', tagType: 'warning', showInPreview: false }
      : { label: '显示 · 禁止下载', tagType: 'warning', showInPreview: true }
  }
  if (item.hidden) return { label: '隐藏', tagType: 'info', showInPreview: false }
  return { label: '显示', tagType: 'success', showInPreview: false }
}

const MODE_RANK: Record<string, number> = { inaccessible: 3, disable_download: 2, hidden: 1 }

const primaryRuleIndex = (item: StorageFilterPreviewItem) => {
  const ranked = [...item.matchedRuleIndexes].sort(
    (a, b) => (MODE_RANK[ruleModeOf(b) ?? ''] ?? 0) - (MODE_RANK[ruleModeOf(a) ?? ''] ?? 0)
  )
  return ranked[0] ?? item.parentDownloadRuleIndexes[0]
}

const ruleName = (index: number) => {
  const rule = props.rules[index]
  return rule ? ruleLabel(rule) : `第 ${index + 1} 条规则`
}

const reasonText = (item: StorageFilterPreviewItem) => {
  const parts: string[] = []
  if (item.matchedRuleIndexes.length) {
    parts.push(`命中：${item.matchedRuleIndexes.map(ruleName).join('、')}`)
  }
  if (item.parentDownloadRuleIndexes.length) {
    parts.push(`所在目录禁止下载：${item.parentDownloadRuleIndexes.map(ruleName).join('、')}`)
  }
  return parts.join('；') || '没有规则匹配'
}

const itemIconName = (item: StorageFilterPreviewItem) =>
  `file-type-${getFileIconName({ type: item.type, name: item.name })}`

function openItem(item: StorageFilterPreviewItem) {
  if (item.type !== 'FOLDER') return
  void loadPreview(item.visibleFullPath)
}

const reloadForChange = useDebounceFn(() => loadPreview(), 350)

watch(requestRules, () => void reloadForChange(), { deep: true })
watch(time.at, () => void loadPreview())
watch(userId, () => void loadPreview('/'))
</script>

<style scoped>
.zf-storage-filter-preview {
  min-height: 600px;
  contain: size;
}
</style>
