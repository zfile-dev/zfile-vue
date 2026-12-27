<template>
  <DefineCategory>
    <div class="zf-icon-category flex shrink-0 items-center gap-1">
      <el-dropdown
        trigger="click"
        placement="bottom-end"
        :disabled="busy"
        max-height="min(25rem, 60vh)"
        @command="assigned = $event"
      >
        <button
          type="button"
          class="zf-icon-btn h-7 min-w-7 gap-1 px-1 text-xs"
          :disabled="busy"
          :title="categoryLabel"
          :aria-label="categoryLabel"
        >
          <i-heroicons-folder class="size-4 shrink-0" aria-hidden="true" />
          <span class="zf-icon-category-name truncate">{{ iconFamilies[parentKey] }}</span>
          <i-heroicons-chevron-down
            class="zf-icon-category-arrow size-3 shrink-0"
            aria-hidden="true"
          />
        </button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item
              v-for="(item, index) in categories"
              :key="item.value"
              :command="item.value"
              :divided="index === 1"
            >
              <span
                class="flex min-w-36 items-center justify-between gap-3"
                :class="{ 'text-zp': item.value === assigned }"
              >
                {{ item.label }}
                <i-heroicons-check
                  v-if="item.value === assigned"
                  class="size-4"
                  aria-label="已选中"
                />
              </span>
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
      <slot name="suffix-action" />
    </div>
  </DefineCategory>
  <DefineContent>
    <div
      ref="form"
      class="zf-icon-form flex flex-col gap-3"
      :class="{ 'zf-icon-form--inline': inline, 'zf-icon-form--dual': independent }"
    >
      <div v-if="slots.heading" class="flex min-w-0 items-center gap-2">
        <slot name="heading" />
        <CategoryMenu v-if="isExtension" class="ml-auto" />
        <slot v-else name="actions" />
      </div>
      <div v-if="!row" class="zf-icon-suffix flex flex-wrap items-end gap-x-4 gap-y-2">
        <div class="min-w-0 flex-1 space-y-1 max-sm:basis-full">
          <div class="flex flex-wrap items-baseline justify-between gap-x-3">
            <label class="text-sm font-medium text-primary" for="file-icon-suffix">文件后缀</label>
            <span
              id="suffix-help"
              aria-live="polite"
              class="break-all text-xs leading-5"
              :class="suffixError ? 'text-danger' : 'text-secondary'"
            >
              {{ suffixError || '逗号、空格或回车添加' }}
            </span>
          </div>
          <el-input-tag
            id="file-icon-suffix"
            :model-value="suffixes"
            :disabled="busy"
            :delimiter="separator"
            :aria-invalid="!!suffixError"
            aria-describedby="suffix-help"
            aria-label="文件后缀"
            placeholder="例如 psd, psb"
            class="zf-icon-suffix-input"
            clearable
            save-on-blur
            @update:model-value="updateSuffixes"
            @input="onSuffixInput"
            @add-tag="pending = ''"
            @clear="pending = ''"
          >
            <template #tag="{ value }">
              <span :class="invalidSuffix(value) ? 'text-danger' : 'text-regular'">{{
                value
              }}</span>
            </template>
          </el-input-tag>
        </div>
        <div class="flex min-w-0 items-center gap-2">
          <span class="shrink-0 text-sm font-medium text-primary">所属分类</span>
          <el-select v-model="assigned" class="!w-44" :disabled="busy" aria-label="所属分类">
            <el-option
              v-for="item in categories"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </div>
      </div>

      <div
        class="zf-icon-options flex flex-wrap items-end gap-x-5 gap-y-2"
        :class="{ 'zf-icon-options--extension': inline && isExtension && !slots.heading }"
      >
        <div class="zf-icon-option">
          <div class="flex shrink-0 items-center gap-1">
            <span>图标来源</span>
            <slot name="source-help" />
          </div>
          <ZFilterSegment
            v-model="source"
            :disabled="busy"
            :options="sourceOptions"
            :responsive="false"
            aria-label="图标来源"
            @change="pickSource"
          />
        </div>
        <p
          v-if="source === 'inherit' && !parentKey && keys.length"
          class="self-center text-xs text-secondary"
        >
          请选择要跟随的分类
        </p>
        <div v-if="source !== 'inherit'" class="zf-icon-option">
          <span>夜间模式</span>
          <ZFilterSegment
            v-model="night"
            :disabled="busy"
            :options="nightOptions"
            :responsive="false"
            aria-label="夜间模式"
            @change="pickNight"
          />
        </div>
        <template v-if="!slots.heading">
          <CategoryMenu v-if="isExtension && inline" class="mb-1" />
          <slot v-else name="actions" />
        </template>
      </div>

      <div class="zf-icon-body">
        <div class="zf-icon-preview">
          <FileIconSamples
            :sample="inline ? row?.sample : undefined"
            :target="previewTarget"
            :modes="samples"
            :paired="independent"
          />
        </div>

        <div
          v-if="source === 'builtin'"
          class="zf-icon-content flex min-h-0 min-w-0 flex-1 flex-col gap-2"
        >
          <div class="zf-icon-grid-title flex items-center gap-2">
            <span class="text-sm font-medium text-primary">系统图标</span>
            <span class="text-xs text-secondary">{{ choices.length }}</span>
          </div>
          <div class="zf-icon-choices" role="group" aria-label="选择系统图标">
            <button
              v-for="item in choices"
              :key="item.key"
              type="button"
              class="zf-btn-action flex items-center justify-center rounded-zf-md border"
              :class="
                builtin === item.key
                  ? 'border-zp bg-zp/10'
                  : 'border-transparent bg-zf-tile hover:border-zp/50 hover:bg-zf-hover'
              "
              :disabled="busy"
              :title="item.title"
              :aria-label="item.title"
              :aria-pressed="builtin === item.key"
              @click="builtin = item.key"
            >
              <FileTypeIcon class="size-7" :name="'file-type-' + item.key" />
            </button>
          </div>
        </div>
        <div
          v-for="{ mode, label, error, ignored, size } in panels"
          :key="mode"
          class="zf-icon-panel flex min-h-0 min-w-0 flex-1 flex-col gap-2"
          :aria-invalid="!!error"
        >
          <div class="zf-icon-toolbar flex items-center gap-2">
            <span class="text-sm font-medium text-primary">{{ label }} 源码</span>
            <span v-if="independent" class="zf-icon-bytes text-xs tabular-nums text-secondary">{{
              size
            }}</span>
            <el-button
              size="small"
              class="ml-auto"
              :aria-label="'上传' + label"
              :disabled="busy"
              @click="chooseFile(mode)"
              >上传 SVG</el-button
            >
          </div>
          <FileIconCode
            v-model="code[mode]"
            class="zf-icon-code"
            :label="label + ' 源码'"
            :disabled="busy"
          />
          <div
            v-if="error || ignored || !independent"
            class="flex items-center justify-between gap-2 text-xs leading-5 text-secondary"
          >
            <p v-if="error" role="alert" class="truncate text-danger" :title="error">{{ error }}</p>
            <span v-else-if="ignored" class="truncate" :title="ignored">{{ ignored }}</span>
            <span v-else-if="code[mode].trim()" class="flex items-center gap-1"
              ><i-heroicons-check-circle class="size-4 text-success" />静态 SVG 校验通过</span
            >
            <span v-else>请输入或上传静态 SVG</span>
            <span v-if="!independent" class="shrink-0 tabular-nums">{{ size }} / 256 KiB</span>
          </div>
        </div>
        <input
          v-if="panels.length"
          ref="input"
          type="file"
          accept=".svg,image/svg+xml"
          hidden
          @change="selectFile"
        />
      </div>
      <p v-if="notice" role="alert" class="text-xs text-warning">{{ notice }}</p>
    </div>
  </DefineContent>
  <EditorContent v-if="inline" />
  <ZDialog
    v-else
    v-model="visible"
    :title="row ? '编辑' + row.title : '添加后缀规则'"
    append-to-body
    destroy-on-close
    size="lg"
    :form-data="formState"
    :form-loading="initializing"
    dialog-class="zf-dialog-max-h-90 zf-dialog-body-scroll"
  >
    <EditorContent />
    <template #footer="{ close }">
      <CategoryMenu v-if="isExtension" class="zf-icon-category--footer mr-auto" />
      <el-button @click="close">取消</el-button>
      <el-button type="primary" :loading="busy" :disabled="!canApply" @click="apply">{{
        row ? '完成' : '添加规则'
      }}</el-button>
    </template>
  </ZDialog>
</template>
<script setup lang="ts">
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import ZFilterSegment from '~/components/ZFilterSegment.vue'
import { createReusableTemplate } from '@vueuse/core'
import FileIconSamples from './FileIconSamples.vue'
import FileTypeIcon from '~/components/FileTypeIcon.vue'
import useGlobalConfigStore from '~/stores/global-config'
import { useToast } from '~/composables/useToast'
import type { FileIconRule } from '~/types/file-icon'
import {
  builtinSource,
  choices,
  modes,
  totalBytes,
  suffixIconKey,
  type IconRow,
} from '../file-icon-catalog'
import { parseIcon, byteSize, formatSize, readIcon, fetchAsset } from '../file-icon-assets'
import { iconFamilies, iconParent, resolveFileIcon } from '~/utils/file-icons'
import { iconRowId, useIconDrafts } from '../file-icon-drafts'
import { validSuffix } from '../file-icon-pack'

const slots = useSlots()
const props = defineProps<{
  inline?: boolean
  sizes?: Record<string, number>
  row?: IconRow
  existing: string[]
  parents?: IconRow[]
  types?: Record<string, string[]>
}>()
const emit = defineEmits<{ apply: [keys: string[], rule?: FileIconRule] }>()
const visible = defineModel<boolean>({ required: true })
const [DefineContent, EditorContent] = createReusableTemplate()
const [DefineCategory, CategoryMenu] = createReusableTemplate()
const isExtension = computed(() => props.row?.group === 'extensions')
const FileIconCode = defineAsyncComponent(() => import('./FileIconCode.vue'))
const drafts = useIconDrafts()
const global = useGlobalConfigStore()
const toast = useToast()
const sources = [
  { value: 'builtin', label: '系统图标' },
  { value: 'svg', label: '自定义 SVG' },
]
const nightOptions = [
  { value: 'same', label: '跟随图标' },
  { value: 'dark', label: '独立 SVG' },
]
type Mode = 'light' | 'dark'
const separator = /[,，\s]+/
const suffixes = ref<string[]>([])
const pending = ref('')
function normalizeSuffix(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/^\.(?=[^.]+$)/, '')
}
function updateSuffixes(values?: string[]) {
  suffixes.value = Array.from(new Set((values ?? []).map(normalizeSuffix).filter(Boolean)))
}
function onSuffixInput(value: string) {
  // 分隔时 ElInputTag 已提交标签，随后 input 事件仍会带上提交前的文本。
  pending.value = separator.test(value) ? '' : normalizeSuffix(value)
}
const keys = computed(() => Array.from(new Set([...suffixes.value, pending.value].filter(Boolean))))
function invalidSuffix(key: string) {
  if (key.length > 32) return '每个后缀最多 32 位'
  if (key.includes('.')) return '只填最后一段后缀，例如 tar.gz 填 gz'
  if (!/^[a-z0-9]/.test(key)) return '请以英文字母或数字开头'
  if (!validSuffix(key)) return '仅支持英文字母、数字和 + - _'
  if (visible.value && props.existing.includes(key)) return '已有 .' + key + ' 规则，请直接编辑'
  return ''
}
const suffixError = computed(() => {
  if (!visible.value || props.row) return ''
  for (const key of keys.value) {
    const error = invalidSuffix(key)
    if (error) return error
  }
  if (keys.value.length + props.existing.length > 256) return '最多可配置 256 个后缀'
  return ''
})
const assigned = ref('auto')
const sourceOptions = computed(() =>
  props.row && !props.row.parent ? sources : [{ value: 'inherit', label: '跟随上级' }, ...sources]
)
const suffixIcons = computed(() => keys.value.map((ext) => suffixIconKey(ext, props.types)))
const baseName = computed(() => {
  const name = props.row?.name || suffixIcons.value[0]
  return !name || name === 'text' ? 'file' : name
})
const naturalParents = computed(() => {
  if (props.row) return [props.row.naturalParent || props.row.parent || 'file']
  return Array.from(new Set(suffixIcons.value.map((name) => iconParent(name) || name)))
})
const autoTitle = computed(() =>
  naturalParents.value.length === 1 ? iconFamilies[naturalParents.value[0]] : ''
)
const parentKey = computed(() =>
  assigned.value !== 'auto'
    ? assigned.value
    : naturalParents.value.length === 1
      ? naturalParents.value[0]
      : ''
)
const categories = computed(() => [
  { value: 'auto', label: autoTitle.value ? '自动归类 · ' + autoTitle.value : '自动归类' },
  ...Object.entries(iconFamilies).map(([value, label]) => ({ value, label })),
])
const categoryLabel = computed(
  () =>
    '所属分类 · ' +
    (assigned.value === 'auto' ? categories.value[0].label : iconFamilies[assigned.value])
)
const parentTarget = computed(
  () => props.parents?.find((item) => item.key === parentKey.value)?.target
)
const source = ref('builtin')
const builtin = ref('file')
const night = ref('same')
const independent = computed(() => source.value !== 'inherit' && night.value === 'dark')
const dayLabel = computed(() => (independent.value ? '白天 SVG' : '通用 SVG'))
const code = reactive({ light: '', dark: '' })
let initialRule: FileIconRule | undefined
const busy = ref(false)
const notice = ref('')
const input = useTemplateRef('input')
const form = useTemplateRef('form')
const formState = computed(() => ({
  source: source.value,
  builtin: builtin.value,
  night: night.value,
  assigned: assigned.value,
  light: code.light,
  dark: code.dark,
  keys: keys.value,
}))
const baseline = shallowRef<typeof formState.value>()
const initializing = ref(false)
const dirty = computed(
  () =>
    !!baseline.value &&
    !initializing.value &&
    Object.entries(formState.value).some(([key, value]) => {
      const old = baseline.value![key as keyof typeof formState.value]
      return Array.isArray(value) ? String(value) !== String(old) : value !== old
    })
)
const previewTarget = computed<IconRow['target']>(() => {
  if (!dirty.value && props.row) return props.row.target
  if (source.value === 'inherit' && parentTarget.value) return parentTarget.value
  return { name: baseName.value, rule: { builtin: builtin.value } }
})
function preview(mode: Mode) {
  if (source.value === 'inherit') return {}
  if (mode === 'light' ? source.value !== 'svg' : night.value !== 'dark') return {}
  try {
    const result = parseIcon(code[mode])
    const url = (s: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s)
    return {
      light: url(result.light),
      dark: url(result.dark),
      ignored: result.ignored,
      bytes: byteSize(result.source),
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : '无法解析 SVG' }
  }
}
const light = computed(() => preview('light'))
const dark = computed(() => preview('dark'))
const panels = computed(() => {
  const panel = (mode: Mode, label: string, parsed: ReturnType<typeof preview>) => ({
    mode,
    label,
    error: code[mode].trim() || (props.inline && dirty.value) ? parsed.error : undefined,
    ignored: parsed.ignored?.length ? '已忽略属性 ' + parsed.ignored.join('、') : '',
    size: formatSize(parsed.bytes ?? byteSize(code[mode])),
  })
  return [
    ...(source.value === 'svg' ? [panel('light', dayLabel.value, light.value)] : []),
    ...(independent.value ? [panel('dark', '夜间 SVG', dark.value)] : []),
  ]
})
const canApply = computed(
  () =>
    (props.row || keys.value.length > 0) &&
    (source.value !== 'inherit' || !!parentTarget.value) &&
    !suffixError.value &&
    !light.value.error &&
    !dark.value.error
)

const samples = computed(() =>
  modes.map((mode) => {
    const useDark = mode.dark && independent.value
    const label = useDark ? '夜间 SVG' : dayLabel.value
    const parsed = useDark ? dark.value : light.value
    const sourceText = useDark ? code.dark : code.light
    const originalAsset = props.row && !dirty.value
    const url = originalAsset ? undefined : mode.dark ? parsed.dark : parsed.light
    const target = previewTarget.value
    const { builtin: key, hash } = resolveFileIcon(target.name, target.rule, mode.dark)
    const bytes = url
      ? parsed.bytes!
      : totalBytes([hash || 'builtin:' + (key === 'mount' ? 'folder' : key)], props.sizes || {})
    return {
      ...mode,
      url,
      size: bytes === null ? '' : formatSize(bytes),
      issue:
        !originalAsset && parsed.error
          ? sourceText.trim()
            ? { error: parsed.error, message: label + ' 有误' }
            : { message: '待添加' + label }
          : undefined,
    }
  })
)
let generation = 0
watch(
  () => props.inline || visible.value,
  (open) => {
    if (open) initialize()
    else generation++
  },
  { immediate: true }
)
async function initialize() {
  const id = ++generation
  initializing.value = true
  const rule = props.row?.rule
  initialRule = rule
  suffixes.value = []
  pending.value = ''
  builtin.value = rule?.builtin || props.row?.name || 'file'
  assigned.value = rule?.parent || 'auto'
  source.value = rule?.inherit || props.row?.implicit ? 'inherit' : rule?.light ? 'svg' : 'builtin'
  night.value = rule?.dark ? 'dark' : 'same'
  notice.value = ''
  code.light = code.dark = ''
  busy.value = true
  try {
    for (const mode of ['light', 'dark'] as const) {
      const hash = rule?.[mode]
      if (!hash) continue
      const local = drafts.get(hash)
      if (local) {
        code[mode] = local.source
        continue
      }
      const blob = await fetchAsset(global.serverAddress, hash)
      const text = await blob.text()
      if (id !== generation) return
      code[mode] = text
    }
  } catch {
    if (id === generation) notice.value = '原图标读取失败，请重新打开或提供替代 SVG。'
  } finally {
    if (id === generation) {
      baseline.value = formState.value
      initializing.value = false
      busy.value = false
      const previous = props.row && drafts.invalid.get(iconRowId(props.row))
      if (previous) {
        assigned.value = previous.assigned
        source.value = previous.source
        builtin.value = previous.builtin
        night.value = previous.night
        code.light = previous.light
        code.dark = previous.dark
        revealError()
      }
    }
  }
}
onBeforeUnmount(() => {
  generation++
})
function pickSource(value: string | number) {
  if (value === 'svg' && !code.light && props.row) seedSource('light')
}
function pickNight(value: string | number) {
  if (value === 'dark' && !code.dark && props.row) {
    if (source.value === 'svg' && code.light) code.dark = code.light
    else seedSource('dark')
  }
}
function seedSource(mode: Mode) {
  const palette = form.value?.querySelector('.zf-icon-preview-dark')
  if (palette) code[mode] = builtinSource(builtin.value, getComputedStyle(palette))
}
let uploadMode: Mode = 'light'
function chooseFile(mode: Mode) {
  uploadMode = mode
  input.value?.click()
}
async function selectFile() {
  const el = input.value
  const file = el?.files?.[0]
  if (!el || !file) return
  el.value = ''
  const id = generation
  const mode = uploadMode
  try {
    const text = await readIcon(file)
    if (id === generation) code[mode] = text
  } catch (e) {
    toast.error(e instanceof Error ? e.message : '读取失败')
  }
}

function buildRule(): FileIconRule {
  if (source.value === 'inherit') {
    const rule: FileIconRule = { inherit: true }
    if (!props.row || props.row.group === 'extensions') rule.parent = parentKey.value
    return rule
  }
  function useAsset(mode: Mode) {
    const old = initialRule?.[mode]
    if (old && !old.startsWith('draft-') && baseline.value?.[mode] === code[mode]) return old
    return drafts.stage(code[mode])
  }
  const rule: FileIconRule =
    source.value === 'builtin' ? { builtin: builtin.value } : { light: useAsset('light') }
  if (assigned.value !== 'auto') rule.parent = assigned.value
  if (night.value === 'dark') rule.dark = useAsset('dark')
  return rule
}
function apply() {
  if (busy.value || !canApply.value) return
  const rule = buildRule()
  if (props.row) drafts.invalid.delete(iconRowId(props.row))
  emit('apply', keys.value, rule)
}
watch(formState, () => {
  if (!props.inline || !props.row || initializing.value || !baseline.value) return
  const id = iconRowId(props.row)
  if (!dirty.value) {
    drafts.invalid.delete(id)
    if (props.row.rule === initialRule) return
    const rule = initialRule && { ...initialRule }
    for (const mode of ['light', 'dark'] as const) {
      if (rule?.[mode]?.startsWith('draft-')) rule[mode] = drafts.stage(code[mode])
    }
    emit('apply', [], rule)
  } else if (canApply.value) apply()
  else drafts.invalid.set(id, formState.value)
})
function revealError() {
  nextTick(() =>
    form.value
      ?.querySelector<HTMLElement>('.zf-icon-panel[aria-invalid="true"] .cm-content')
      ?.focus()
  )
}
defineExpose({ dirty, initialize, revealError })
</script>
<style scoped>
.zf-icon-suffix-input {
  max-height: 5rem;
  overflow-y: auto;
}
.zf-icon-suffix-input :deep(input::placeholder) {
  @apply text-regular;
}
.zf-icon-suffix-input :deep(.el-tag__content) {
  @apply truncate;
}

.zf-icon-body {
  display: contents;
}
.zf-icon-form--dual .zf-icon-body {
  @apply grid min-h-0 flex-1 gap-3;
  grid-template-columns: minmax(0, 1fr) clamp(5rem, 29%, 22rem);
  grid-template-rows: repeat(2, minmax(0, 1fr));
}
.zf-icon-form--dual .zf-icon-preview {
  display: grid;
  grid-column: 2;
  grid-row: 1 / -1;
  grid-template-rows: subgrid;
}
.zf-icon-form--dual .zf-icon-panel {
  @apply gap-1.5;
}
.zf-icon-form:not(.zf-icon-form--inline).zf-icon-form--dual .zf-icon-body {
  height: clamp(17rem, 43vh, 25rem);
  flex: none;
}
.zf-icon-code {
  height: 9rem;
}
.zf-icon-form--inline {
  @apply relative h-full min-h-0 gap-4 p-4;
}
.zf-icon-form--dual .zf-icon-code,
.zf-icon-form--inline .zf-icon-code {
  height: auto;
  flex: 1;
}
.zf-icon-panel {
  container: icon-panel / inline-size;
}
@container icon-panel (max-width: 255px) {
  .zf-icon-toolbar {
    @apply gap-1;
  }
  .zf-icon-toolbar > span:first-child {
    @apply text-xs;
  }
  .zf-icon-bytes {
    display: none;
  }
}
.zf-icon-form--dual .zf-icon-content,
.zf-icon-form--inline .zf-icon-content {
  container: icon-content / size;
}
.zf-icon-option {
  @apply flex flex-col items-start gap-1.5 text-sm font-medium text-primary;
}
.zf-icon-choices {
  @apply grid gap-1.5;
  grid-template-columns: repeat(auto-fit, minmax(2.5rem, 1fr));
}
.zf-icon-choices button {
  @apply h-10;
}
@container icon-detail (min-width: 680px) {
  .zf-icon-form--inline.zf-icon-form--dual .zf-icon-body {
    @apply gap-x-6;
  }
  .zf-icon-form--inline:not(.zf-icon-form--dual) {
    --preview-width: clamp(14rem, 30cqw, 22rem);
    padding-right: calc(var(--preview-width) + 2.5rem);
  }
  .zf-icon-form--inline:not(.zf-icon-form--dual) .zf-icon-preview {
    position: absolute;
    inset: 1rem 1rem 1rem auto;
    width: var(--preview-width);
  }
}
@container icon-detail (max-width: 860px) {
  .zf-icon-form--inline {
    @apply gap-3;
  }
  .zf-icon-form--inline .zf-icon-option :deep(.el-segmented__item) {
    @apply px-2;
  }
}
@container icon-detail (min-width: 680px) and (max-width: 710px) {
  .zf-icon-form--inline .zf-icon-options {
    @apply gap-x-2;
  }
}
@container icon-detail (max-width: 679px) {
  .zf-icon-form--inline .zf-icon-preview {
    order: 2;
  }
  .zf-icon-form--inline .zf-icon-options {
    @apply gap-x-4;
  }
  .zf-icon-form--inline .zf-icon-option {
    @apply flex-col items-start gap-1;
  }
}
@container icon-detail (max-height: 540px) {
  .zf-icon-form--inline {
    @apply gap-2 py-3;
  }
}
@container icon-content (min-width:650px) and (min-height:340px) {
  .zf-icon-choices {
    @apply gap-2;
    grid-template-columns: repeat(auto-fit, minmax(3rem, 1fr));
  }
  .zf-icon-choices button {
    @apply h-12;
  }
}
@container icon-content (max-width:540px) or (max-height:285px) {
  .zf-icon-choices {
    @apply gap-1;
    grid-template-columns: repeat(auto-fit, minmax(2.125rem, 1fr));
  }
  .zf-icon-choices button {
    @apply h-9;
  }
}
@container icon-content (max-height:239px) {
  .zf-icon-choices {
    @apply gap-0.5;
    grid-template-columns: repeat(auto-fit, minmax(1.875rem, 1fr));
  }
  .zf-icon-choices button {
    @apply h-8;
  }
  .zf-icon-choices button :deep(svg) {
    @apply size-6;
  }
}
@container icon-detail (max-height:470px) {
  .zf-icon-form--inline .zf-icon-options {
    @apply gap-y-1;
  }
  .zf-icon-form--inline .zf-icon-option {
    @apply gap-1;
  }
  .zf-icon-form--inline .zf-icon-content {
    @apply gap-1;
  }
}
@container icon-content (max-height:185px) {
  .zf-icon-choices {
    grid-template-columns: repeat(auto-fit, minmax(1.75rem, 1fr));
  }
  .zf-icon-choices button {
    @apply h-7;
  }
  .zf-icon-choices button :deep(svg) {
    @apply size-5;
  }
}
@container icon-detail (max-width:456px) {
  .zf-icon-form--inline {
    @apply gap-2 px-3;
  }
  .zf-icon-form--inline .zf-icon-option {
    @apply w-full flex-row items-center justify-between gap-1 text-xs;
  }
  .zf-icon-form--inline .zf-icon-choices {
    grid-template-columns: repeat(8, minmax(0, 1fr));
    grid-template-rows: repeat(6, minmax(0, 1fr));
    @apply min-h-0 flex-1 gap-1;
  }
  .zf-icon-form--inline .zf-icon-choices button {
    height: auto;
    min-height: 0;
    max-height: 3.25rem;
  }
  .zf-icon-form--inline .zf-icon-choices button :deep(svg) {
    @apply max-h-full max-w-full;
  }
}
@container icon-detail (max-width: 320px) {
  .zf-icon-form--inline .zf-icon-option :deep(.el-segmented__item) {
    @apply px-0.5;
  }
}
@media (max-width: 639px) {
  .zf-icon-form {
    @apply gap-2;
  }
  .zf-icon-option {
    @apply w-full flex-row flex-wrap items-center justify-between;
  }
  .zf-icon-choices {
    @apply gap-1;
    grid-template-columns: repeat(auto-fit, minmax(2.25rem, 1fr));
  }
  .zf-icon-choices button {
    @apply h-9;
  }
  .zf-icon-suffix-input :deep(input) {
    @apply text-base;
  }
}
.zf-icon-form--dual .zf-icon-content {
  @apply gap-1;
}
.zf-icon-form--dual .zf-icon-choices {
  @apply min-h-0 flex-1 gap-1;
  grid-template-columns: repeat(auto-fit, minmax(min(11.5%, 2.25rem), 1fr));
  grid-template-rows: none;
  grid-auto-rows: minmax(0, 1fr);
}
.zf-icon-form--dual .zf-icon-choices button {
  @apply h-auto max-h-12 min-h-0;
}
.zf-icon-form--dual .zf-icon-choices button :deep(svg) {
  @apply max-h-full max-w-full;
}
@container icon-content (max-height: 145px) {
  .zf-icon-form--dual .zf-icon-grid-title {
    display: none;
  }
  .zf-icon-form--dual .zf-icon-choices {
    @apply gap-0.5;
    grid-template-columns: repeat(auto-fit, minmax(min(11.5%, 1.875rem), 1fr));
  }
}
@container icon-detail (min-width: 570px) {
  .zf-icon-form--dual .zf-icon-options {
    @apply gap-x-5;
  }
}
@container icon-detail (max-width: 520px) {
  .zf-icon-form--dual .zf-icon-body {
    @apply gap-2;
    grid-template-columns: minmax(0, 1fr) 5.5rem;
  }
}
.zf-icon-form .zf-icon-options--extension {
  @apply flex-nowrap gap-x-3;
  container: icon-options / inline-size;
}
@container icon-options (max-width: 445px) {
  .zf-icon-form--inline .zf-icon-option :deep(.el-segmented__item) {
    @apply px-1;
  }
}
.zf-icon-options--extension .zf-icon-category {
  @apply min-w-0 flex-1 justify-end;
  container: icon-category / inline-size;
}
.zf-icon-category :deep(.el-dropdown) {
  min-width: 0;
}
@container icon-category (max-width: 110px) {
  .zf-icon-category-arrow {
    display: none;
  }
}
@container icon-category (max-width: 90px) {
  .zf-icon-category-name {
    display: none;
  }
}
@media (max-width: 480px) {
  .zf-icon-category--footer .zf-icon-category-name,
  .zf-icon-category--footer .zf-icon-category-arrow {
    display: none;
  }
}
</style>
