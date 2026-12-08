<template>
  <el-form-item :prop="compactProp">
    <template #label>
      <div class="flex w-full items-center justify-between gap-2">
        <span>{{ compactLabel }}</span>
        <button
          v-if="compactKind === 'folder'"
          type="button"
          class="zf-match-compact-shortcut"
          @click="applyRootShortcut"
        >
          {{ rootShortcutLabel }}
        </button>
        <ElPopover
          v-else-if="compactKind === 'glob' && globRules?.length"
          trigger="click"
          placement="bottom-end"
          :width="520"
          :popper-style="{ maxWidth: 'calc(100vw - 32px)' }"
        >
          <template #reference>
            <button
              type="button"
              class="zf-match-compact-shortcut"
              aria-label="Glob 表达式规则说明"
            >
              Glob 语法说明
            </button>
          </template>
          <div class="mb-2 text-sm font-medium text-primary">Glob 表达式规则说明</div>
          <GlobRuleDescription :rules="globRules" pattern-label="规则" :show-links="false">
            <template #extra>
              <slot name="glob-extra"></slot>
            </template>
          </GlobRuleDescription>
        </ElPopover>
      </div>
    </template>

    <div class="w-full space-y-2">
      <ZFilterSegment
        :model-value="compactKind"
        :options="compactKindOptions"
        :responsive="false"
        block
        :aria-label="compactLabel"
        @update:model-value="changeCompactKind"
      />

      <div v-if="compactKind === 'folder'" class="flex gap-2">
        <el-input
          ref="compactInputRef"
          v-model="matchTarget"
          class="min-w-0 flex-1 font-mono"
          :placeholder="folderPlaceholder"
          @update:model-value="onCompactFolderInput"
        />
        <el-button
          v-if="showPathBrowser"
          :icon="FolderOpenIcon"
          aria-label="浏览存储源路径"
          data-testid="storage-rule-path-browse"
          @click="emit('browse-path')"
        >
          浏览
        </el-button>
      </div>

      <el-input
        v-else-if="compactKind === 'keyword'"
        ref="compactInputRef"
        v-model="matchTarget"
        :placeholder="keywordPlaceholder"
      />

      <el-input
        v-else
        ref="compactInputRef"
        v-model="expression"
        class="font-mono"
        :placeholder="customPlaceholder"
      />

      <ZFilterSegment
        v-if="compactKind === 'folder'"
        :model-value="compactFolderScope"
        :options="compactScopeOptions"
        :responsive="false"
        block
        aria-label="匹配范围"
        @update:model-value="changeCompactFolderScope"
      />

      <p v-else-if="compactKind === 'keyword'" class="text-xs leading-5 text-secondary">
        {{ keywordHelp }}
      </p>

      <p v-else class="text-xs leading-5 text-secondary">
        {{ customHelp }}
        <code v-if="customExample" class="code">{{ customExample }}</code>
      </p>
    </div>
  </el-form-item>

  <div v-if="!hideGlobPreview" class="glob-preview" :class="{ 'is-empty': !previewExpression }">
    <div class="glob-preview__label">
      <SparklesIcon class="h-3.5 w-3.5" />
      <span>等效 Glob</span>
    </div>
    <code class="glob-preview__code">
      <template v-if="!previewExpression">未生成</template>
      <template v-else>
        <span
          v-for="(seg, idx) in previewSegments"
          :key="idx"
          :class="seg.type ? `glob-preview__token glob-preview__token--${seg.type}` : null"
          >{{ seg.text }}</span
        >
      </template>
    </code>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { InputInstance } from 'element-plus'
import type { ZFilterSegmentOption } from '~/components/ZFilterSegment.vue'
import GlobRuleDescription, {
  type GlobRule,
} from '~/components/admin/storage-rule/GlobRuleDescription.vue'
import {
  buildGlobPreviewSegments,
  buildStorageRuleExpression,
  normalizeFolderPath,
  type StorageRuleMatchMode,
  type StorageRuleMatchModeOption,
} from '~/composables/admin/storage/storage-rule-match-mode'
import FolderOpenIcon from '~icons/heroicons/folder-open'
import SparklesIcon from '~icons/heroicons/sparkles'

const props = withDefaults(
  defineProps<{
    options?: StorageRuleMatchModeOption[]
    matchMode?: StorageRuleMatchMode
    matchTarget?: string
    expression?: string
    compact?: boolean
    hideGlobPreview?: boolean
    compactLabel?: string
    folderKindLabel?: string
    keywordKindLabel?: string
    rootShortcutLabel?: string
    scopeLabels?: [string, string, string]
    folderLabel?: string
    folderPlaceholder?: string
    keywordLabel?: string
    keywordPlaceholder?: string
    keywordHelp?: string
    customPlaceholder?: string
    customHelp?: string
    customExample?: string
    showPathBrowser?: boolean
    globRules?: GlobRule[]
  }>(),
  {
    options: () => [],
    matchMode: undefined,
    matchTarget: '',
    expression: '',
    compact: true,
    hideGlobPreview: false,
    compactLabel: '匹配位置',
    folderKindLabel: '指定目录',
    keywordKindLabel: '名称包含',
    rootShortcutLabel: '设为根目录 /',
    scopeLabels: () => ['仅此目录', '含一级子目录', '含所有子目录'],
    folderLabel: '目标路径',
    folderPlaceholder: '例如：/music 或 /music/pop',
    keywordLabel: '名称关键词',
    keywordPlaceholder: '例如：private',
    keywordHelp: '关键词不能包含 /、*、?、{、}、[、]',
    customPlaceholder: '请输入 Glob 表达式',
    customHelp: '高级模式会原样保存表达式，例如',
    customExample: '',
    showPathBrowser: false,
    globRules: undefined,
  }
)

const emit = defineEmits<{
  (_e: 'update:matchMode', _value: StorageRuleMatchMode): void
  (_e: 'update:matchTarget', _value: string): void
  (_e: 'update:expression', _value: string): void
  (_e: 'browse-path'): void
}>()

const compactInputRef = ref<InputInstance>()

const matchMode = computed({
  get: () => props.matchMode,
  set: (value) => {
    if (value) emit('update:matchMode', value)
  },
})

const matchTarget = computed({
  get: () => props.matchTarget || '',
  set: (value) => emit('update:matchTarget', value),
})

const expression = computed({
  get: () => props.expression || '',
  set: (value) => emit('update:expression', value),
})

const compactKind = computed<'folder' | 'keyword' | 'glob'>(() => {
  if (matchMode.value === 'FOLDER_NAME_CONTAINS') return 'keyword'
  if (matchMode.value === 'CUSTOM_GLOB') return 'glob'
  return 'folder'
})

const compactProp = computed(() => (compactKind.value === 'glob' ? 'expression' : 'matchTarget'))

const compactKindOptions = computed<ZFilterSegmentOption[]>(() => [
  { value: 'folder', label: props.folderKindLabel },
  { value: 'keyword', label: props.keywordKindLabel },
  { value: 'glob', label: '自定义 Glob' },
])

const compactScopeOptions = computed<ZFilterSegmentOption[]>(() => [
  { value: 'FOLDER_ONLY', label: props.scopeLabels[0] },
  { value: 'FOLDER_AND_CHILDREN', label: props.scopeLabels[1] },
  { value: 'FOLDER_AND_DESCENDANTS', label: props.scopeLabels[2] },
])

const compactFolderScope = computed<
  'FOLDER_ONLY' | 'FOLDER_AND_CHILDREN' | 'FOLDER_AND_DESCENDANTS'
>(() => {
  if (matchMode.value === 'FOLDER_AND_CHILDREN') return 'FOLDER_AND_CHILDREN'
  if (matchMode.value === 'FOLDER_AND_DESCENDANTS') return 'FOLDER_AND_DESCENDANTS'
  return 'FOLDER_ONLY'
})

const syncFolderMode = (
  scope: 'FOLDER_ONLY' | 'FOLDER_AND_CHILDREN' | 'FOLDER_AND_DESCENDANTS',
  target: string
) => {
  const normalized = target.trim() ? normalizeFolderPath(target) : ''
  if (scope === 'FOLDER_ONLY' && normalized === '/') {
    matchMode.value = 'ROOT_ONLY'
    return
  }
  matchMode.value = scope
}

const changeCompactKind = (next: string | number) => {
  if (next === compactKind.value) return
  if (next === 'keyword') {
    matchMode.value = 'FOLDER_NAME_CONTAINS'
    if (matchTarget.value === '/' || matchTarget.value.includes('/')) {
      matchTarget.value = ''
    }
    return
  }
  if (next === 'glob') {
    if (!expression.value && previewExpression.value) {
      expression.value = previewExpression.value
    }
    matchMode.value = 'CUSTOM_GLOB'
    return
  }
  const nextTarget = matchTarget.value.startsWith('/') ? matchTarget.value : '/'
  matchTarget.value = nextTarget
  syncFolderMode('FOLDER_AND_DESCENDANTS', nextTarget)
}

const changeCompactFolderScope = (next: string | number) => {
  if (
    next === 'FOLDER_ONLY' ||
    next === 'FOLDER_AND_CHILDREN' ||
    next === 'FOLDER_AND_DESCENDANTS'
  ) {
    syncFolderMode(next, matchTarget.value)
  }
}

const onCompactFolderInput = (value: string) => {
  if (compactKind.value !== 'folder') return
  syncFolderMode(compactFolderScope.value, value)
}

const applyRootShortcut = () => {
  matchTarget.value = '/'
  matchMode.value = 'ROOT_ONLY'
}

const previewExpression = computed(() =>
  buildStorageRuleExpression(matchMode.value, matchTarget.value, expression.value)
)
const previewSegments = computed(() => buildGlobPreviewSegments(previewExpression.value))

defineExpose({
  focus: () => compactInputRef.value?.focus(),
  getInput: () => compactInputRef.value,
})
</script>

<style scoped lang="scss">
.zf-match-compact-shortcut {
  @apply rounded-full border border-dashed border-border bg-transparent px-2 py-0.5 text-xs font-normal leading-5 text-secondary transition-colors hover:border-solid hover:border-zp hover:bg-zp/10 hover:text-zp focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}

.glob-preview {
  @apply flex items-center gap-2.5 rounded-zf-md border px-3 py-2.5;
  border-color: var(--el-border-color-light);
  background: var(--el-bg-color);
  transition: border-color 0.2s ease;

  &.is-empty {
    border-color: var(--el-border-color-light);
    background: var(--el-fill-color-light);
  }
}

.glob-preview__label {
  @apply inline-flex shrink-0 items-center gap-1 rounded-zf-sm bg-zp/10 px-2 py-0.5 text-xs font-medium text-zp;

  .is-empty & {
    color: var(--el-text-color-secondary);
    background: var(--el-fill-color);
  }
}

.glob-preview__code {
  @apply min-w-0 flex-1 break-all font-mono text-sm;
  color: var(--el-text-color-regular);

  .is-empty & {
    color: var(--el-text-color-placeholder);
    font-style: italic;
  }
}

.glob-preview__token {
  transition: color 0.15s ease;

  &--star {
    color: var(--el-color-warning);
    font-weight: 600;
  }

  &--slash {
    @apply text-zp;
    opacity: 0.75;
  }
}
</style>
