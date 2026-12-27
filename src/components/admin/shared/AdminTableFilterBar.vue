<template>
  <div ref="rootRef" class="zf-admin-filter-bar" @keydown.esc="onEscape">
    <div v-if="selectedCount > 0" class="zf-admin-filter-bar__row zf-btn-row">
      <span class="zf-admin-filter-bar__selected">
        已选 <b>{{ selectedCount }}</b> 项
      </span>
      <slot name="selection"></slot>
      <span class="zf-admin-filter-bar__spacer"></span>
      <el-button text @click="emit('clear-selection')">取消选择</el-button>
    </div>

    <div v-else class="zf-admin-filter-bar__row">
      <template v-if="$slots.lead">
        <div class="zf-admin-filter-bar__lead zf-btn-row"><slot name="lead"></slot></div>
        <span class="zf-admin-filter-bar__divider" aria-hidden="true"></span>
      </template>

      <div v-if="keywordProp || fields.length" class="zf-admin-filter-bar__query">
        <el-input
          v-if="keywordProp"
          v-model="keyword"
          class="zf-admin-filter-bar__search"
          clearable
          :placeholder="keywordPlaceholder"
          :aria-label="keywordPlaceholder"
          @keyup.enter="applyKeyword"
          @clear="applyKeyword"
        >
          <template #prefix>
            <MagnifyingGlassIcon class="h-4 w-4" aria-hidden="true" />
          </template>
          <template v-if="keywordPending" #suffix>
            <button
              type="button"
              class="zf-btn-action zf-admin-filter-bar__submit"
              title="按回车搜索"
              aria-label="搜索"
              @click="applyKeyword"
            >
              <EnterIcon class="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </template>
        </el-input>

        <el-button
          v-if="fields.length"
          ref="triggerRef"
          :class="{ 'is-active': panelVisible || activeFieldCount > 0 }"
          class="zf-admin-filter-bar__trigger"
          :aria-expanded="panelVisible"
          @click="togglePanel"
        >
          <FunnelIcon class="h-4 w-4" aria-hidden="true" />
          <span class="zf-admin-filter-bar__label">筛选</span>
          <span v-if="activeFieldCount" class="zf-admin-filter-bar__count">{{
            activeFieldCount
          }}</span>
        </el-button>
        <el-button
          v-if="inlineReset && hasAnyFilter"
          link
          class="zf-admin-filter-bar__reset"
          @click="resetAll"
        >
          重置
        </el-button>
      </div>

      <span
        v-for="chip in chips"
        :key="chip.prop"
        class="zf-admin-filter-bar__chip"
        :title="`${chip.label}：${chip.text}`"
      >
        <button type="button" class="zf-admin-filter-bar__chip-body" @click="openFilter(chip.prop)">
          <span class="zf-admin-filter-bar__chip-label">{{ chip.label }}：</span>
          <slot :name="`chip-${chip.prop}`" :text="chip.text" :value="chip.value">
            <span class="truncate">{{ chip.text }}</span>
          </slot>
        </button>
        <button
          type="button"
          class="zf-btn-action zf-admin-filter-bar__chip-remove"
          :aria-label="`移除条件 ${chip.label}`"
          @click="removeChip(chip.prop)"
        >
          <XMarkIcon class="h-3 w-3" aria-hidden="true" />
        </button>
      </span>

      <el-button
        v-if="hasAnyFilter && !inlineReset"
        link
        class="zf-admin-filter-bar__reset"
        @click="resetAll"
      >
        重置
      </el-button>

      <span class="zf-admin-filter-bar__spacer zf-admin-filter-bar__spacer--query"></span>

      <div v-if="dateProp && dateSegment" class="zf-admin-filter-bar__dates">
        <ZFilterSegment
          :model-value="dateSheetVisible ? 'custom' : dateRangeKey"
          :options="dateRangeOptions"
          :responsive="false"
          block
          aria-label="时间范围"
          @click="onDateRangeClick"
          @update:model-value="onDateRangeChange"
        />
      </div>
      <div v-if="$slots.tools" class="zf-admin-filter-bar__tools zf-btn-row">
        <slot name="tools"></slot>
      </div>
    </div>

    <DateRangeSheet
      v-if="dateProp && dateSegment && (preferPickerSheet || dateSheetVisible)"
      v-model="dateSheetVisible"
      :range="dateRange"
      v-bind="tableDatePicker"
      :default-time="defaultTime"
      @confirm="applyDateRange"
    />

    <ZDrawer
      v-if="preferPickerSheet"
      v-model="panelVisible"
      title="筛选条件"
      variant="sheet"
      close-on-click-modal
      append-to-body
      destroy-on-close
    >
      <el-form
        label-position="top"
        class="zf-dialog-form zf-admin-filter-bar__mobile-form"
        @submit.prevent
        @keyup.enter="applyPanel"
      >
        <slot name="filters" :draft="draft as T"></slot>
      </el-form>
      <template #footer="{ close }">
        <div class="zf-btn-row flex items-center gap-2">
          <el-button link @click="clearDraft">清空条件</el-button>
          <span class="zf-admin-filter-bar__spacer"></span>
          <el-button @click="close">取消</el-button>
          <el-button type="primary" :loading="loading" @click="applyPanel">查询</el-button>
        </div>
      </template>
    </ZDrawer>

    <el-popover
      v-else
      :visible="panelVisible"
      :virtual-ref="rootRef"
      virtual-triggering
      :placement="panelPlacement"
      :offset="8"
      width="min(560px, calc(100vw - 32px))"
      :show-arrow="false"
      :persistent="false"
      :popper-options="{
        strategy: 'fixed',
        modifiers: [
          { name: 'preventOverflow', options: { padding: 16, altAxis: false, tether: false } },
          { name: 'flip', enabled: false },
        ],
      }"
      :popper-style="{ padding: '0' }"
    >
      <div
        v-if="panelVisible"
        ref="panelRef"
        class="zf-admin-filter-bar__panel"
        :style="{ maxHeight: `${panelMaxHeight}px` }"
        role="dialog"
        aria-label="筛选条件"
        tabindex="-1"
        @keydown.esc.capture="onEscape"
      >
        <el-form
          label-position="top"
          class="zf-dialog-form zf-admin-filter-bar__form"
          @submit.prevent
          @keyup.enter="applyPanel"
        >
          <slot name="filters" :draft="draft as T"></slot>
        </el-form>
        <div class="zf-admin-filter-bar__panel-footer zf-btn-row">
          <el-button link @click="clearDraft">清空条件</el-button>
          <span class="zf-admin-filter-bar__spacer"></span>
          <el-button @click="closePanel">取消</el-button>
          <el-button type="primary" :loading="loading" @click="applyPanel">查询</el-button>
        </div>
      </div>
    </el-popover>
  </div>
</template>

<script setup lang="ts" generic="T extends AdminTableFilterValues">
import DateRangeSheet from '~/components/date-picker/DateRangeSheet.vue'
import { defaultTime } from '~/utils'
import ZFilterSegment from '~/components/ZFilterSegment.vue'
import type { ButtonInstance } from 'element-plus'
import { useModalLayerRegistration } from '~/composables/useModalLayer'
import ZDrawer from '~/components/common/dialog/ZDrawer.vue'
import { preferPickerSheet } from '~/utils/models/window'
import type { ZFilterSegmentOption } from '~/components/ZFilterSegment.vue'
import {
  buildDateRange,
  detectDateRangeKey,
  emptyFilterValue,
  formatDateRangeFilter,
  isFilterValueEmpty,
  tableDatePicker,
} from '~/composables/admin/useAdminTableFilter'
import type {
  AdminTableDateRangeKey,
  AdminTableFilterField,
  AdminTableFilterValues,
} from '~/types/admin/table-filter'
import FunnelIcon from '~icons/heroicons/funnel'
import EnterIcon from '~icons/heroicons/arrow-turn-down-left'
import MagnifyingGlassIcon from '~icons/heroicons/magnifying-glass'
import XMarkIcon from '~icons/heroicons/x-mark'

const props = withDefaults(
  defineProps<{
    values: T
    fields?: AdminTableFilterField[]
    keywordProp?: string
    keywordPlaceholder?: string
    dateProp?: string
    dateSegment?: boolean
    inlineReset?: boolean
    selectedCount?: number
    loading?: boolean
  }>(),
  {
    fields: () => [],
    keywordProp: '',
    keywordPlaceholder: '搜索',
    dateProp: '',
    dateSegment: false,
    inlineReset: false,
    selectedCount: 0,
    loading: false,
  }
)

const emit = defineEmits<{
  (_e: 'apply', _patch: Partial<T>): void
  (_e: 'clear-selection'): void
  (_e: 'keyword-pending', _pending: boolean): void
}>()

defineSlots<{
  [name: `chip-${string}`]: ((_props: { text: string; value: unknown }) => unknown) | undefined
  lead?: () => unknown
  tools?: () => unknown
  selection?: () => unknown
  filters?: (_props: { draft: T }) => unknown
}>()

const rootRef = ref<HTMLElement>()
const { top: filterTop, bottom: filterBottom } = useElementBounding(rootRef)
const { height: viewportHeight } = useWindowSize()
const spaceAbove = computed(() => Math.max(0, filterTop.value - 26))
const spaceBelow = computed(() => Math.max(0, viewportHeight.value - filterBottom.value - 26))
const panelPlacement = computed(() =>
  spaceBelow.value >= spaceAbove.value ? 'bottom-start' : 'top-start'
)
const panelMaxHeight = computed(() =>
  Math.min(viewportHeight.value * 0.7, Math.max(spaceAbove.value, spaceBelow.value))
)
const triggerRef = ref<ButtonInstance>()
const panelRef = ref<HTMLElement>()
const panelVisible = ref(false)
const draft = reactive({}) as T
const draftRecord = draft as AdminTableFilterValues

const cloneValue = (value: unknown) => (Array.isArray(value) ? [...value] : value)

const valueOf = (prop: string) => (props.values as AdminTableFilterValues)[prop]

const keyword = ref('')
watch(
  () => (props.keywordProp ? valueOf(props.keywordProp) : ''),
  (value) => {
    keyword.value = String(value ?? '')
  },
  { immediate: true }
)

const keywordPending = computed(
  () => !!props.keywordProp && keyword.value.trim() !== String(valueOf(props.keywordProp) ?? '')
)

watch(keywordPending, (pending) => emit('keyword-pending', pending))

const submitFilters = (patch: AdminTableFilterValues = {}) => {
  if (props.keywordProp) patch[props.keywordProp] = keyword.value.trim()
  emit('apply', patch as Partial<T>)
}

const applyKeyword = () => {
  if (props.keywordProp) submitFilters()
}

const dateRangeOptions: ZFilterSegmentOption[] = [
  { label: '全部', value: 'all' },
  { label: '今日', value: 'today' },
  { label: '近 7 天', value: '7d' },
  { label: '近 30 天', value: '30d' },
  { label: '自定义', value: 'custom' },
]

const dateSheetVisible = ref(false)
const dateRange = computed(() => {
  const range = valueOf(props.dateProp)
  return Array.isArray(range) ? range : []
})
const dateRangeKey = computed(() => detectDateRangeKey(dateRange.value))

const applyDateRange = (range: string[]) => {
  submitFilters({ [props.dateProp]: range })
}

const openFilter = (prop: string) => {
  if (preferPickerSheet.value && props.dateSegment && prop === props.dateProp) {
    dateSheetVisible.value = true
  } else {
    openPanel()
  }
}

// 已选中的单选项再次点击时不会触发 change，仍需允许修改自定义日期。
const onDateRangeClick = (event: MouseEvent) => {
  if (dateRangeKey.value !== 'custom' || !(event.target instanceof HTMLInputElement)) return
  if (event.target.labels?.[0]?.querySelector('[data-segment-value="custom"]')) {
    openFilter(props.dateProp)
  }
}

const onDateRangeChange = (value: string | number) => {
  const key = value as AdminTableDateRangeKey
  if (key === 'custom') {
    openFilter(props.dateProp)
    return
  }
  applyDateRange(buildDateRange(key))
}

const isDateChipHidden = (prop: string) =>
  props.dateSegment && prop === props.dateProp && dateRangeKey.value !== 'custom'

const chips = computed(() =>
  props.fields
    .filter((field) => !isFilterValueEmpty(valueOf(field.prop), field.empty))
    .filter((field) => !isDateChipHidden(field.prop))
    .map((field) => {
      const value = valueOf(field.prop)
      const text = field.format
        ? field.format(value)
        : Array.isArray(value)
          ? formatDateRangeFilter(value)
          : String(value)
      return { prop: field.prop, label: field.label, value, text }
    })
)

const activeFieldCount = computed(() => chips.value.length)

const hasAnyFilter = computed(
  () =>
    chips.value.length > 0 ||
    (!!props.keywordProp && !isFilterValueEmpty(valueOf(props.keywordProp))) ||
    (!!props.dateProp && dateRangeKey.value !== 'all')
)

const fillDraft = () => {
  Object.keys(draftRecord).forEach((key) => delete draftRecord[key])
  props.fields.forEach((field) => {
    draftRecord[field.prop] = cloneValue(valueOf(field.prop))
  })
  if (props.dateProp && !(props.dateProp in draftRecord)) {
    draftRecord[props.dateProp] = cloneValue(valueOf(props.dateProp))
  }
}

const openPanel = () => {
  fillDraft()
  panelVisible.value = true
  if (!preferPickerSheet.value) nextTick(() => panelRef.value?.focus({ preventScroll: true }))
}

const closePanel = () => {
  panelVisible.value = false
}

const togglePanel = () => {
  if (panelVisible.value) closePanel()
  else openPanel()
}

const applyPanel = () => {
  submitFilters({ ...draftRecord })
  closePanel()
}

const clearDraft = () => {
  Object.keys(draftRecord).forEach((key) => {
    const field = props.fields.find((item) => item.prop === key)
    const current = draftRecord[key]
    draftRecord[key] = field ? emptyFilterValue(field, current) : Array.isArray(current) ? [] : ''
  })
}

const removeChip = (prop: string) => {
  const field = props.fields.find((item) => item.prop === prop)
  if (!field) return
  submitFilters({ [prop]: emptyFilterValue(field, valueOf(prop)) })
}

const resetAll = () => {
  const patch: AdminTableFilterValues = {}
  props.fields.forEach((field) => {
    patch[field.prop] = emptyFilterValue(field, valueOf(field.prop))
  })
  if (props.keywordProp) {
    keyword.value = ''
    patch[props.keywordProp] = ''
  }
  if (props.dateProp) patch[props.dateProp] = []
  closePanel()
  emit('apply', patch as Partial<T>)
}

const onDocumentPointerDown = (event: PointerEvent) => {
  if (preferPickerSheet.value || !panelVisible.value) return
  const target = event.target as HTMLElement | null
  if (!target) return
  if (rootRef.value?.contains(target) || panelRef.value?.contains(target)) return
  if (target.closest('.el-popper')) return
  const overlay = target.closest('.el-overlay')
  if (overlay && rootRef.value && !overlay.contains(rootRef.value)) return
  closePanel()
}

const onEscape = (event: KeyboardEvent) => {
  if (preferPickerSheet.value || !panelVisible.value || event.defaultPrevented || event.isComposing)
    return
  const target = event.target instanceof Element ? event.target : null
  if (target && panelRef.value?.contains(target) && target.closest('[aria-expanded="true"]')) return
  event.preventDefault()
  event.stopPropagation()
  closePanel()
  triggerRef.value?.ref?.focus({ preventScroll: true })
}

useModalLayerRegistration(() => panelVisible.value && !preferPickerSheet.value, {
  source: 'table-filter',
  blocksFileInteraction: false,
  blocksUpload: false,
})

onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointerDown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocumentPointerDown)
})

defineExpose({ openPanel, closePanel })
</script>

<style scoped>
.zf-admin-filter-bar {
  @apply relative mb-3;
  container-type: inline-size;
}

.zf-admin-filter-bar__row {
  @apply flex min-h-8 flex-wrap items-center gap-2;
}

.zf-admin-filter-bar__lead {
  @apply flex flex-wrap items-center gap-2;
}

.zf-admin-filter-bar__divider {
  @apply mx-1 h-5 w-px bg-border-light;
}

.zf-admin-filter-bar__query {
  @apply flex min-w-0 max-w-full items-center gap-2;
}

.zf-admin-filter-bar__search {
  @apply w-64 min-w-0;
}

.zf-admin-filter-bar__dates {
  @apply flex min-w-0 max-w-full max-md:w-full;
}

@container (max-width: 639px) {
  .zf-admin-filter-bar__divider,
  .zf-admin-filter-bar__spacer--query {
    @apply hidden;
  }

  .zf-admin-filter-bar__query,
  .zf-admin-filter-bar__dates {
    @apply w-full;
  }

  .zf-admin-filter-bar__search {
    @apply flex-1;
  }

  .zf-admin-filter-bar__tools {
    @apply ml-auto;
  }
}

@container (max-width: 319px) {
  .zf-admin-filter-bar__row .zf-admin-filter-bar__dates :deep(.el-segmented__item) {
    @apply px-1;
  }

  .zf-admin-filter-bar__label {
    @apply sr-only;
  }

  .zf-admin-filter-bar__query .zf-admin-filter-bar__trigger {
    @apply min-w-11 px-2;
  }
}

.zf-admin-filter-bar__submit {
  @apply flex h-5 cursor-pointer items-center justify-center rounded-zf-sm border border-solid border-border bg-zf-tile px-1 text-secondary transition-colors hover:border-zp/40 hover:text-zp focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}

.zf-admin-filter-bar__trigger {
  @apply ml-0 shrink-0;

  &.is-active {
    @apply border-zp/40 bg-zp/5 text-zp;
  }

  :deep(> span) {
    @apply gap-1.5;
  }
}

.zf-admin-filter-bar__count {
  @apply inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-zp px-1 text-xs tabular-nums text-on-zp;
}

.zf-admin-filter-bar__chip {
  @apply inline-flex h-7 max-w-full items-center rounded-full bg-zp/10 pl-2.5 pr-1 text-xs text-zp sm:max-w-[280px];
}

.zf-admin-filter-bar__chip-body {
  @apply flex min-w-0 cursor-pointer items-center border-0 bg-transparent p-0 text-inherit focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}

.zf-admin-filter-bar__chip-label {
  @apply shrink-0 opacity-75;
}

.zf-admin-filter-bar__chip-remove {
  @apply ml-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-inherit hover:bg-zp/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}

.zf-admin-filter-bar__reset {
  @apply ml-0 text-secondary;
}

.zf-admin-filter-bar__spacer {
  @apply flex-1;
}

.zf-admin-filter-bar__tools {
  @apply flex flex-wrap items-center gap-2;
}

.zf-admin-filter-bar__selected {
  @apply mr-1.5 text-sm font-medium text-primary;

  b {
    @apply font-semibold tabular-nums text-zp;
  }
}

.zf-admin-filter-bar__panel {
  @apply flex max-h-[70vh] flex-col;
}

.zf-admin-filter-bar__form {
  @apply grid min-h-0 grid-cols-1 gap-x-4 gap-y-4 overflow-y-auto p-4 pb-1 sm:grid-cols-2;
}

.zf-admin-filter-bar__mobile-form {
  @apply grid grid-cols-1 gap-4;
}

.zf-admin-filter-bar__form,
.zf-admin-filter-bar__mobile-form {
  :deep(.el-form-item) {
    @apply min-w-0;
  }

  :deep(.el-select),
  :deep(.el-input-number),
  :deep(.el-date-editor) {
    @apply w-full min-w-0;
  }
}

.zf-admin-filter-bar__form :deep(.zf-admin-filter-bar__span) {
  @apply sm:col-span-2;
}

.zf-admin-filter-bar__panel-footer {
  @apply flex shrink-0 items-center gap-2 px-4 pb-4 pt-3;
}
</style>
