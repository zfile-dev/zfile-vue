<template>
  <section
    class="zf-storage-rule-preview flex min-h-0 min-w-0 flex-col overflow-hidden rounded-zf-lg border border-zf-edge bg-surface shadow-zf-frame"
    data-testid="storage-rule-preview"
  >
    <RulePreviewToolbar
      v-model:user-id="userId"
      :title="`${storageName || '存储源'} · ${config.title}`"
      :users="userOptions"
      :time="time"
    />

    <RulePreviewBreadcrumb
      :current-path="currentPath"
      :root-path="result.rootPath"
      @navigate="loadPreview"
    />

    <div v-loading="loading || !loaded" class="min-h-0 flex-1 overflow-y-auto p-3">
      <div
        v-if="kind === 'password' && result.current && !result.exempt"
        class="mb-2 flex items-center gap-2 rounded-zf-md border border-border-light bg-zf-tile px-3 py-2 text-xs"
      >
        <span class="shrink-0 text-secondary">当前目录</span>
        <ElTag size="small" effect="light" :type="stateOf(result.current).tagType">
          {{ stateOf(result.current).label }}
        </ElTag>
        <span class="min-w-0 flex-1 truncate text-secondary" :title="reasonText(result.current)">
          {{ reasonText(result.current) }}
        </span>
        <ElButton
          v-if="result.current.matchedRuleIndex != null"
          text
          size="small"
          :icon="MagnifyingGlassIcon"
          aria-label="定位到命中的规则"
          title="定位到命中的规则"
          @click="emit('locateRule', result.current.matchedRuleIndex)"
        />
      </div>

      <StorageReadmeSnippet
        v-if="currentReadme && currentReadme.displayMode !== 'bottom'"
        class="mb-2"
        :text="currentReadme.readmeText"
        :display-mode="currentReadme.displayMode"
        :rule-name="currentReadmeName"
      >
        <template #actions>
          <ElButton
            text
            size="small"
            :icon="MagnifyingGlassIcon"
            aria-label="定位到命中的规则"
            title="定位到命中的规则"
            @click="emit('locateRule', currentReadmeIndex!)"
          />
        </template>
      </StorageReadmeSnippet>

      <div
        v-for="item in result.items"
        :key="item.visibleFullPath"
        class="mb-1 flex w-full items-center gap-3 rounded-zf-md px-3 py-2.5 transition-colors hover:bg-zf-hover"
        :data-path="item.visibleFullPath"
      >
        <button
          type="button"
          class="flex min-w-0 flex-1 items-center gap-3 rounded-zf-sm text-left"
          @click="loadPreview(item.visibleFullPath)"
        >
          <FileTypeIcon :name="folderIconName(item)" class="h-6 w-6 shrink-0" />
          <span class="min-w-0 flex-1 truncate text-sm font-medium text-regular">
            {{ item.name }}<span class="text-placeholder">/</span>
          </span>
        </button>
        <ElButton
          v-if="item.matchedRuleIndex != null"
          text
          size="small"
          :icon="MagnifyingGlassIcon"
          aria-label="定位到命中的规则"
          title="定位到命中的规则"
          @click.stop="emit('locateRule', item.matchedRuleIndex)"
        />
        <ElTag
          v-if="!result.exempt"
          size="small"
          effect="light"
          :type="stateOf(item).tagType"
          :title="reasonText(item)"
        >
          {{ stateOf(item).label }}
        </ElTag>
      </div>

      <StorageReadmeSnippet
        v-if="currentReadme && currentReadme.displayMode === 'bottom'"
        class="mt-2"
        :text="currentReadme.readmeText"
        :display-mode="currentReadme.displayMode"
        :rule-name="currentReadmeName"
      >
        <template #actions>
          <ElButton
            text
            size="small"
            :icon="MagnifyingGlassIcon"
            aria-label="定位到命中的规则"
            title="定位到命中的规则"
            @click="emit('locateRule', currentReadmeIndex!)"
          />
        </template>
      </StorageReadmeSnippet>

      <div
        v-if="loaded && !loading && !result.items.length"
        class="flex min-h-40 flex-col items-center justify-center text-center"
      >
        <template v-if="loadFailed">
          <p class="break-all text-sm text-secondary" role="alert">{{ loadError }}</p>
          <ElButton class="mt-3" size="small" @click="loadPreview()">重试</ElButton>
        </template>
        <p v-else class="text-sm text-secondary">没有子目录</p>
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
      当前目录内容过多，仅预览部分子目录
    </p>
    <p
      v-if="result.exempt"
      class="zf-tone--warning mx-4 mb-3 rounded-zf-md border px-3 py-2 text-xs leading-5"
    >
      {{ config.exemptText }}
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
  </section>
</template>

<script setup lang="ts">
import { useDebounceFn } from '@vueuse/core'
import MagnifyingGlassIcon from '~icons/heroicons/magnifying-glass'

import { previewStoragePasswordReq, previewStorageReadmeReq } from '~/api/admin/admin-storage'
import FileTypeIcon from '~/components/FileTypeIcon.vue'
import RulePreviewBreadcrumb from '~/components/admin/storage-rule/RulePreviewBreadcrumb.vue'
import RulePreviewToolbar from '~/components/admin/storage-rule/RulePreviewToolbar.vue'
import StorageReadmeSnippet from '~/components/admin/storage-rule/StorageReadmeSnippet.vue'
import useRulePreviewLoader from '~/composables/admin/storage/useRulePreviewLoader'
import useRulePreviewTime from '~/composables/admin/storage/useRulePreviewTime'
import useRulePreviewUsers from '~/composables/admin/storage/useRulePreviewUsers'
import type {
  FolderRulePreviewItem,
  FolderRulePreviewResult,
} from '~/types/admin/folder-rule-preview'
import { getFileIconName } from '~/utils'

interface PreviewRule {
  description?: string
  expression: string
  pathMode?: string
  displayMode?: string
  readmeText?: string
  effectiveStartTime?: string
  effectiveEndTime?: string
}

const DISPLAY_MODE_LABELS: Record<string, string> = {
  top: '顶部显示文档',
  bottom: '底部显示文档',
  dialog: '弹窗显示文档',
}

const props = defineProps<{
  kind: 'password' | 'readme'
  storageId: string
  storageName?: string
  rules: PreviewRule[]
  dirty: boolean
}>()

const emit = defineEmits<{
  locateRule: [index: number]
}>()

type TagType = 'info' | 'warning' | 'success' | 'primary'

const config = computed(() =>
  props.kind === 'password'
    ? {
        title: '密码保护预览',
        exemptText: '该用户拥有「忽略密码」权限，不受密码规则限制。',
        request: previewStoragePasswordReq,
      }
    : {
        title: '目录文档预览',
        exemptText: '',
        request: previewStorageReadmeReq,
      }
)

const { userId, options: userOptions } = useRulePreviewUsers()
const time = useRulePreviewTime(() => props.rules)

const requestRules = computed(() =>
  props.rules.map((rule) => ({
    expression: rule.expression,
    pathMode: rule.pathMode,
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
} = useRulePreviewLoader<FolderRulePreviewResult>({
  initial: () => ({ path: '/', rootPath: '/', truncated: false, exempt: false, items: [] }),
  ready: () => userId.value !== undefined,
  fetch: (path) =>
    config.value.request(props.storageId, {
      userId: userId.value,
      path,
      at: time.at.value || null,
      rules: requestRules.value,
    }),
})

const ruleName = (index: number) => {
  const rule = props.rules[index]
  if (!rule) return `第 ${index + 1} 条规则`
  return rule.description || rule.expression
}

const stateOf = (item: FolderRulePreviewItem): { label: string; tagType: TagType } => {
  const index = item.matchedRuleIndex
  if (props.kind === 'password') {
    return index == null
      ? { label: '无需密码', tagType: 'success' }
      : { label: '需要密码', tagType: 'warning' }
  }
  if (index == null) return { label: '无文档', tagType: 'info' }
  const mode = props.rules[index]?.displayMode ?? ''
  return { label: DISPLAY_MODE_LABELS[mode] ?? '显示文档', tagType: 'primary' }
}

const reasonText = (item: FolderRulePreviewItem) =>
  item.matchedRuleIndex == null ? '没有规则匹配' : `命中：${ruleName(item.matchedRuleIndex)}`

const folderIconName = (item: FolderRulePreviewItem) =>
  `file-type-${getFileIconName({ type: 'FOLDER', name: item.name })}`

const currentReadmeIndex = computed(() => {
  const index = result.value.current?.matchedRuleIndex
  return props.kind === 'readme' && index != null && !result.value.exempt ? index : undefined
})

const currentReadme = computed(() =>
  currentReadmeIndex.value === undefined ? undefined : props.rules[currentReadmeIndex.value]
)

const currentReadmeName = computed(() =>
  currentReadmeIndex.value === undefined ? '' : ruleName(currentReadmeIndex.value)
)

const reloadForChange = useDebounceFn(() => loadPreview(), 350)

watch(requestRules, () => void reloadForChange(), { deep: true })
watch(time.at, () => void loadPreview())
watch(userId, () => void loadPreview('/'))
</script>

<style scoped>
.zf-storage-rule-preview {
  height: min(720px, calc(100vh - 12rem));
  min-height: 480px;
}
</style>
