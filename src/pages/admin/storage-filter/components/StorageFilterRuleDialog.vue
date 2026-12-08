<template>
  <ZDialog
    v-model="visible"
    size="md"
    top="6vh"
    :title="dialogTitle"
    :form-data="draft"
    append-to-body
    dialog-class="zf-dialog-max-h-90"
    data-testid="storage-filter-rule-dialog"
    @opened="focusFirstInput"
  >
    <template #header>
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-2">
          <h3 class="text-base font-semibold leading-6 text-primary">{{ dialogTitle }}</h3>
          <ElTag type="primary" size="small" effect="light">文件过滤</ElTag>
        </div>
        <p v-if="storageName" class="mt-0.5 truncate text-xs text-secondary">
          存储源：{{ storageName }}
        </p>
      </div>
    </template>

    <div v-if="draft" class="space-y-4">
      <section class="space-y-2">
        <div class="zf-dialog-form__label">规则类型</div>
        <ZFilterSegment
          :model-value="kind"
          :options="kindOptions"
          :responsive="false"
          block
          aria-label="规则类型"
          @update:model-value="changeKind($event as StorageFilterRuleKind)"
        />
      </section>

      <section class="space-y-2">
        <div class="flex items-center justify-between gap-2">
          <label class="zf-dialog-form__label" for="storage-filter-rule-target">{{
            targetLabel
          }}</label>
          <span class="text-xs text-secondary">{{ targetSideHint }}</span>
        </div>
        <div class="flex gap-2">
          <ElInput
            id="storage-filter-rule-target"
            ref="targetInputRef"
            v-model="draft.matchTarget"
            :placeholder="targetPlaceholder"
            :class="{ 'font-mono': kind === 'path' || kind === 'glob' }"
          >
            <template v-if="kind === 'extension'" #prepend>.</template>
          </ElInput>
          <ElButton v-if="kind === 'path'" :icon="FolderOpenIcon" @click="pickerVisible = true">
            选择
          </ElButton>
        </div>
        <div v-if="kind === 'extension'" class="flex flex-wrap items-center gap-1.5">
          <span class="text-xs text-secondary">常见扩展名：</span>
          <button
            v-for="ext in EXTENSION_PRESETS"
            :key="ext"
            type="button"
            class="zf-filter-preset-chip"
            :class="{ 'zf-filter-preset-chip--active': isExtensionActive(ext) }"
            @click="draft.matchTarget = ext"
          >
            .{{ ext }}
          </button>
        </div>
        <p v-if="targetError" class="text-xs text-danger" role="alert">{{ targetError }}</p>
        <p v-else-if="kind === 'glob'" class="text-xs leading-5 text-secondary">
          <code class="code">*</code> 匹配一层，<code class="code">**</code> 匹配任意层，<code
            class="code"
            >{a,b}</code
          >
          匹配其一，例如 <code class="code select-all">/{,**/}*.log</code>
        </p>
      </section>

      <section v-if="kind === 'path'" class="space-y-2">
        <div class="zf-dialog-form__label">匹配范围</div>
        <ZFilterSegment
          :model-value="currentPathScope"
          :options="pathScopeOptions"
          :responsive="false"
          block
          aria-label="匹配范围"
          @update:model-value="draft.matchMode = $event as StorageFilterPathScope"
        />
        <p
          class="flex min-w-0 items-baseline gap-1 text-xs leading-5"
          :class="scopeProbeClass"
          :title="scopeProbeTitle"
        >
          <span class="min-w-0 truncate">{{ scopeProbeLead }}</span>
          <span v-if="showDeepHit(currentPathScope)" class="shrink-0 whitespace-nowrap font-medium">
            ；更深层级同样命中
          </span>
        </p>
      </section>

      <section class="space-y-2">
        <div class="zf-dialog-form__label">过滤效果</div>
        <div class="grid grid-cols-1 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="过滤效果">
          <button
            v-for="item in EFFECT_CARDS"
            :key="item.value"
            type="button"
            role="radio"
            :aria-checked="draft.mode === item.value"
            class="flex items-start gap-2.5 rounded-zf-md border p-2.5 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
            :class="effectCardClass(item.value)"
            @click="draft.mode = item.value"
          >
            <span
              class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-zf-sm transition-colors"
              :class="effectIconClass(item.value)"
              aria-hidden="true"
            >
              <component :is="item.icon" class="h-4 w-4" />
            </span>
            <span class="min-w-0">
              <span class="block text-sm font-medium leading-5 text-primary">{{ item.title }}</span>
              <span class="mt-0.5 block text-xs leading-4 text-secondary">{{ item.desc }}</span>
            </span>
          </button>
        </div>
        <p
          v-if="scopeWarning.length"
          class="zf-tone--warning rounded-zf-md border px-3 py-2 text-xs leading-5"
          role="status"
        >
          <span class="block">
            <template v-for="(segment, index) in scopeWarning" :key="index">
              <code v-if="segment.code" class="code">{{ segment.text }}</code>
              <template v-else>{{ segment.text }}</template>
            </template>
          </span>
          <ElButton
            link
            type="primary"
            size="small"
            class="mt-1"
            @click="draft.matchMode = 'FOLDER_AND_DESCENDANTS'"
          >
            改为「此目录 + 所有下层」
          </ElButton>
        </p>
      </section>

      <div class="overflow-hidden rounded-zf-md border border-border-light bg-surface">
        <button
          type="button"
          class="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-zf-hover focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-zp"
          :aria-expanded="advancedOpen"
          @click="advancedOpen = !advancedOpen"
        >
          <span class="flex items-center gap-2 text-xs font-medium text-regular">
            <AdjustmentsHorizontalIcon class="h-4 w-4 text-secondary" aria-hidden="true" />
            <span>更多设置</span>
          </span>
          <span class="flex min-w-0 items-center gap-2">
            <span
              class="truncate text-xs"
              :class="
                hasAdvancedValues
                  ? 'rounded-zf-sm bg-zp/10 px-1.5 py-0.5 font-medium text-zp'
                  : 'text-secondary'
              "
            >
              {{ advancedSummary }}
            </span>
            <ChevronDownIcon
              class="h-4 w-4 shrink-0 text-secondary transition-transform duration-200"
              :class="{ 'rotate-180': advancedOpen }"
              aria-hidden="true"
            />
          </span>
        </button>

        <div
          v-if="advancedOpen"
          class="bg-zf-tile/40 space-y-4 border-t border-border-light px-3.5 py-3"
        >
          <section class="space-y-2">
            <div class="zf-dialog-form__label">生效时间</div>
            <RuleEffectiveTimeFields
              v-model:start="draft.effectiveStartTime"
              v-model:end="draft.effectiveEndTime"
              variant="segment"
              show-presets
            />
          </section>

          <section class="space-y-2">
            <div class="flex items-center justify-between gap-2">
              <label class="zf-dialog-form__label" for="storage-filter-rule-description"
                >备注</label
              >
              <span class="text-xs text-secondary">选填</span>
            </div>
            <ElInput
              id="storage-filter-rule-description"
              v-model="draft.description"
              placeholder="例如：隐藏临时文件"
            />
          </section>
        </div>
      </div>

      <div
        class="flex items-start gap-2 rounded-zf-md border border-border-light bg-zf-tile px-3 py-2 text-xs leading-5 text-regular"
      >
        <span class="mt-1.5 h-2 w-2 shrink-0 rounded-full" :class="summaryDotClass" />
        <div class="min-w-0">
          <span>{{ summaryTimePrefix }}：</span>
          <template v-if="summaryTargetCode">
            <span>对 </span>
            <code class="code">{{ summaryTargetCode }}</code>
            <span v-if="summaryScopeSuffix">{{ summaryScopeSuffix }}</span>
            <span> 执行 </span>
          </template>
          <template v-else>
            <span>尚未填写匹配目标，匹配后将执行 </span>
          </template>
          <strong class="font-medium text-primary">{{ summaryModeText }}</strong>
          <span>。</span>
        </div>
      </div>
    </div>

    <template #footer="{ close }">
      <div class="flex justify-end gap-2.5">
        <ElButton @click="close">取消</ElButton>
        <ElButton type="primary" @click="confirm">{{ confirmButtonText }}</ElButton>
      </div>
    </template>
  </ZDialog>

  <StorageRuleTargetPickerDialog
    v-if="draft"
    v-model="pickerVisible"
    :storage-id="storageId"
    :init-path="normalizedTarget || '/'"
    :selection-mode="draft.matchMode === 'FOLDER_ONLY' ? 'FILE_OR_FOLDER' : 'FOLDER_ONLY'"
    path-coordinate="VISIBLE"
    title="选择过滤规则路径"
    @confirm="onPathPicked"
  />
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import type { InputInstance } from 'element-plus'
import { useDebounceFn } from '@vueuse/core'
import AdjustmentsHorizontalIcon from '~icons/heroicons/adjustments-horizontal'
import ChevronDownIcon from '~icons/heroicons/chevron-down'
import EyeSlashIcon from '~icons/heroicons/eye-slash'
import FolderOpenIcon from '~icons/heroicons/folder-open'
import LockClosedIcon from '~icons/heroicons/lock-closed'
import NoSymbolIcon from '~icons/heroicons/no-symbol'

import { browseStorageContentReq } from '~/api/admin/admin-storage'
import RuleEffectiveTimeFields from '~/components/admin/storage-rule/RuleEffectiveTimeFields.vue'
import StorageRuleTargetPickerDialog from '~/components/admin/storage-rule/StorageRuleTargetPickerDialog.vue'
import type { StorageFilterRule } from '~/composables/admin/storage/storage-filter'
import {
  buildStorageRuleExpression,
  isFileExtensionValid,
  isRuleKeywordValid,
  normalizeFileExtension,
  normalizeFolderPath,
} from '~/composables/admin/storage/storage-rule-match-mode'
import { useInputAutofocus } from '~/composables/useInputAutofocus'
import {
  STORAGE_FILTER_KIND_LABELS,
  STORAGE_FILTER_PATH_SCOPES,
  describePathScope,
  getFilterRuleKind,
  getPathScopeWarning,
  hasEffectiveTime,
  type StorageFilterPathScope,
  type StorageFilterRuleKind,
} from '~/pages/admin/storage-filter/components/storage-filter-rule'
import type { StorageFilterMode } from '~/types/admin/storage-filter'

const EXTENSION_PRESETS = ['log', 'tmp', 'bak', 'DS_Store'] as const

const EFFECT_CARDS: Array<{
  value: StorageFilterMode
  title: string
  desc: string
  icon: Component
}> = [
  {
    value: 'hidden',
    title: '仅隐藏',
    desc: '列表不显示，仍可直链访问',
    icon: EyeSlashIcon,
  },
  {
    value: 'disable_download',
    title: '禁止下载',
    desc: '隐藏且拦截文件下载',
    icon: NoSymbolIcon,
  },
  {
    value: 'inaccessible',
    title: '禁止访问',
    desc: '隐藏、目录打不开且禁下载',
    icon: LockClosedIcon,
  },
]

const props = defineProps<{
  rule?: StorageFilterRule
  isNew: boolean
  isCopy?: boolean
  storageId: string
  storageName?: string
}>()

const emit = defineEmits<{
  confirm: [rule: StorageFilterRule]
}>()

const visible = defineModel<boolean>({ required: true })

const targetInputRef = ref<InputInstance>()
const focusFirstInput = useInputAutofocus(
  () => targetInputRef.value,
  () => visible.value
)

const draft = ref<StorageFilterRule>()
const submitted = ref(false)
const pickerVisible = ref(false)
const advancedOpen = ref(false)
const children = ref<{ names: string[]; count: number; truncated: boolean } | null>(null)
const childrenState = ref<'idle' | 'loading' | 'missing'>('idle')
let browseSequence = 0

const KIND_MATCH_MODE: Record<StorageFilterRuleKind, StorageFilterRule['matchMode']> = {
  path: 'FOLDER_AND_DESCENDANTS',
  extension: 'FILE_EXTENSION',
  name: 'FOLDER_NAME_CONTAINS',
  glob: 'CUSTOM_GLOB',
}

const dialogTitle = computed(() =>
  props.isCopy ? '复制过滤规则' : props.isNew ? '新增过滤规则' : '编辑过滤规则'
)

const confirmButtonText = computed(() =>
  props.isCopy ? '添加规则' : props.isNew ? '添加规则' : '应用修改'
)

const kindOptions = (Object.keys(STORAGE_FILTER_KIND_LABELS) as StorageFilterRuleKind[]).map(
  (value) => ({ value, label: STORAGE_FILTER_KIND_LABELS[value] })
)

const pathScopeOptions = STORAGE_FILTER_PATH_SCOPES.map((scope) => ({
  value: scope.value,
  label: scope.label,
}))

watch(
  () => [visible.value, props.rule] as const,
  ([open, rule]) => {
    if (!open || !rule) return
    draft.value = {
      ...rule,
      matchTarget:
        getFilterRuleKind(rule) === 'glob'
          ? rule.expression || rule.matchTarget || ''
          : rule.matchTarget || '',
    }
    submitted.value = false
    advancedOpen.value = Boolean(
      rule.effectiveStartTime || rule.effectiveEndTime || (rule.description || '').trim()
    )
  },
  { immediate: true }
)

const kind = computed(() => (draft.value ? getFilterRuleKind(draft.value) : 'path'))

const currentPathScope = computed<StorageFilterPathScope>(() => {
  const mode = draft.value?.matchMode
  if (
    mode === 'FOLDER_ONLY' ||
    mode === 'FOLDER_AND_CHILDREN' ||
    mode === 'FOLDER_AND_DESCENDANTS'
  ) {
    return mode
  }
  return 'FOLDER_AND_DESCENDANTS'
})

const normalizedTarget = computed(() => {
  const target = (draft.value?.matchTarget || '').trim()
  return target ? normalizeFolderPath(target) : ''
})

const targetLabel = computed(
  () =>
    ({
      path: '目标路径',
      extension: '文件扩展名',
      name: '名称关键词',
      glob: 'Glob 表达式',
    })[kind.value]
)

const targetSideHint = computed(
  () =>
    ({
      path: '支持按层级控制范围',
      extension: '对存储源所有目录生效',
      name: '对存储源所有目录生效',
      glob: '* 一层 / ** 任意层',
    })[kind.value]
)

const targetPlaceholder = computed(
  () =>
    ({
      path: '例如：/private',
      extension: '例如：log',
      name: '例如：tmp',
      glob: '例如：/影视/**/*.iso',
    })[kind.value]
)

const isExtensionActive = (ext: string) =>
  normalizeFileExtension((draft.value?.matchTarget || '').trim()) === ext

const targetError = computed(() => {
  if (!submitted.value || !draft.value) return ''
  const target = (draft.value.matchTarget || '').trim()
  if (kind.value === 'path') return target ? '' : '请输入或选择路径'
  if (kind.value === 'extension') {
    if (!target) return '请输入扩展名'
    return isFileExtensionValid(target) ? '' : '扩展名不能包含特殊字符或点号'
  }
  if (kind.value === 'name') {
    if (!target) return '请输入名称包含的文字'
    return isRuleKeywordValid(target) ? '' : '不能包含 /、*、?、{、}、[、]'
  }
  return target ? '' : '请输入 Glob 表达式'
})

const hasInvalidTimeRange = computed(() => {
  if (!draft.value?.effectiveStartTime || !draft.value?.effectiveEndTime) return false
  return (
    new Date(draft.value.effectiveStartTime).getTime() >
    new Date(draft.value.effectiveEndTime).getTime()
  )
})

const scopeWarning = computed(() => (draft.value ? getPathScopeWarning(draft.value) : []))

const changeKind = (next: StorageFilterRuleKind) => {
  if (!draft.value || next === kind.value) return
  draft.value.matchMode = KIND_MATCH_MODE[next]
  draft.value.matchTarget = ''
  submitted.value = false
}

const showDeepHit = (scope: StorageFilterPathScope) =>
  scope === 'FOLDER_AND_DESCENDANTS' && Boolean(normalizedTarget.value)

const scopeHitText = (scope: StorageFilterPathScope) => {
  if (!normalizedTarget.value || scope === 'FOLDER_ONLY') return ''
  if (childrenState.value === 'loading') return '正在读取目录内容…'
  if (childrenState.value === 'missing' || !children.value) return '当前存储里没有这个目录'
  const { names, count, truncated } = children.value
  if (!count) return '该目录下没有内容'
  const countText = truncated ? `${count} 项以上` : `${count} 项`
  const sample = `${names.join('、')}${count > names.length ? ' …' : ''}`
  return `下一层 ${countText}：${sample}`
}

const scopeProbeLead = computed(() => {
  const hit = scopeHitText(currentPathScope.value)
  if (hit) return `实时探测 · ${hit}`
  return describePathScope(currentPathScope.value, normalizedTarget.value)
})

const scopeProbeTitle = computed(() =>
  showDeepHit(currentPathScope.value)
    ? `${scopeProbeLead.value}；更深层级同样命中`
    : scopeProbeLead.value
)

const scopeProbeClass = computed(() => {
  if (childrenState.value === 'missing' && currentPathScope.value !== 'FOLDER_ONLY') {
    return 'text-warning'
  }
  if (currentPathScope.value === 'FOLDER_AND_DESCENDANTS' && normalizedTarget.value) {
    return 'text-zp'
  }
  return 'text-secondary'
})

const effectCardClass = (mode: StorageFilterMode) => {
  const active = draft.value?.mode === mode
  if (!active) return 'border-border bg-surface hover:border-border-dark'
  if (mode === 'inaccessible') return 'border-danger bg-danger-soft'
  if (mode === 'disable_download') return 'border-warning bg-warning-soft'
  return 'border-zp bg-zp/5'
}

const effectIconClass = (mode: StorageFilterMode) => {
  const active = draft.value?.mode === mode
  if (!active) return 'bg-zf-tile text-secondary'
  if (mode === 'inaccessible') return 'bg-surface text-danger'
  if (mode === 'disable_download') return 'bg-surface text-warning'
  return 'bg-zp/10 text-zp'
}

const hasAdvancedValues = computed(() =>
  Boolean(
    draft.value &&
    (hasEffectiveTime(draft.value) || Boolean((draft.value.description || '').trim()))
  )
)

const advancedSummary = computed(() => {
  if (!draft.value) return ''
  const timePart = hasEffectiveTime(draft.value) ? '限时生效' : '永久有效'
  const descPart = (draft.value.description || '').trim() ? '含备注' : '无备注'
  return `${timePart} · ${descPart}`
})

const summaryDotClass = computed(() => {
  const mode = draft.value?.mode
  if (mode === 'inaccessible') return 'bg-danger'
  if (mode === 'disable_download') return 'bg-warning'
  return 'bg-zp'
})

const summaryTimePrefix = computed(() =>
  draft.value && hasEffectiveTime(draft.value) ? '限时生效' : '永久有效'
)

const summaryTargetCode = computed(() => {
  const target = (draft.value?.matchTarget || '').trim()
  if (!target) return ''
  if (kind.value === 'path') return normalizedTarget.value
  if (kind.value === 'extension') return `*.${normalizeFileExtension(target)}`
  if (kind.value === 'name') return `*${target}*`
  return target
})

const summaryScopeSuffix = computed(() => {
  if (kind.value === 'path') {
    if (currentPathScope.value === 'FOLDER_ONLY') return '（仅此路径）'
    if (currentPathScope.value === 'FOLDER_AND_CHILDREN') return '（含下一层）'
    return '（含所有下层）'
  }
  if (kind.value === 'extension' || kind.value === 'name') return '（全部目录）'
  return ''
})

const summaryModeText = computed(() => {
  const mode = draft.value?.mode
  if (mode === 'inaccessible') return '隐藏并禁止访问'
  if (mode === 'disable_download') return '隐藏并禁止下载'
  return '仅列表隐藏'
})

const loadChildren = useDebounceFn(async (path: string) => {
  const sequence = ++browseSequence
  if (!path || kind.value !== 'path') {
    children.value = null
    childrenState.value = 'idle'
    return
  }
  childrenState.value = 'loading'
  try {
    const res = await browseStorageContentReq(props.storageId, {
      path,
      rootPath: '/',
      includeFiles: true,
    })
    if (sequence !== browseSequence) return
    const items = (res.data?.items || []) as Array<{ name: string; type: string }>
    children.value = {
      names: items.slice(0, 3).map((item) => item.name + (item.type === 'FOLDER' ? '/' : '')),
      count: items.length,
      truncated: Boolean(res.data?.truncated),
    }
    childrenState.value = 'idle'
  } catch {
    if (sequence !== browseSequence) return
    children.value = null
    childrenState.value = 'missing'
  }
}, 350)

watch(
  () => [normalizedTarget.value, kind.value, visible.value] as const,
  ([path, , open]) => {
    if (open) void loadChildren(path)
  },
  { immediate: true }
)

const onPathPicked = (path: string) => {
  if (draft.value) draft.value.matchTarget = path
}

const confirm = () => {
  if (!draft.value) return
  submitted.value = true
  if (targetError.value) return
  if (hasInvalidTimeRange.value) {
    advancedOpen.value = true
    return
  }
  const rule = { ...draft.value }
  const target = (rule.matchTarget || '').trim()
  rule.matchTarget = kind.value === 'path' ? normalizeFolderPath(target) : target
  rule.expression = buildStorageRuleExpression(rule.matchMode, rule.matchTarget, target)
  rule.effectiveStartTime = rule.effectiveStartTime || undefined
  rule.effectiveEndTime = rule.effectiveEndTime || undefined
  emit('confirm', rule)
  visible.value = false
}
</script>

<style scoped>
.zf-filter-preset-chip {
  @apply rounded-full border border-dashed border-border bg-transparent px-2 py-0.5 font-mono text-xs leading-5 text-secondary transition-colors hover:border-solid hover:border-zp hover:bg-zp/10 hover:text-zp focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}

.zf-filter-preset-chip--active {
  @apply border-solid border-zp bg-zp/10 text-zp;
}
</style>
