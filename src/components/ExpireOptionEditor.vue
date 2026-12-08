<template>
  <div class="w-full">
    <div
      ref="optionContainerRef"
      class="flex min-h-8 flex-wrap items-center gap-2"
      :class="{ 'sm:justify-end': align === 'end' }"
      role="group"
      :aria-label="ariaLabel"
    >
      <el-tag
        v-for="(item, index) in items"
        :key="getOptionKey(item, index)"
        :closable="items.length > 1"
        :disable-transitions="false"
        :type="isDefault(item, index) ? 'primary' : 'info'"
        :effect="isDefault(item, index) ? 'dark' : 'plain'"
        class="cursor-pointer select-none transition-[border-color,box-shadow]"
        :class="isDefault(item, index) ? 'font-bold ring-2 ring-zp/30' : 'hover:border-zp'"
        role="button"
        tabindex="0"
        data-expire-option-item
        @click="handleTagClick(index)"
        @keydown.enter.prevent="handleTagClick(index)"
        @keydown.space.prevent="handleTagClick(index)"
        @close.stop="removeItem(index)"
      >
        <span class="inline-flex items-center gap-1.5">
          <span>{{ formatOption(item) }}</span>
          <span
            v-if="isDefault(item, index)"
            class="rounded-zf-sm border border-current px-1 py-px text-3xs font-medium leading-none"
          >
            默认
          </span>
        </span>
      </el-tag>
    </div>

    <div
      class="mt-3 flex flex-wrap items-center gap-2"
      :class="{ 'sm:justify-end': align === 'end' }"
    >
      <template v-if="inputVisible">
        <el-input-number
          v-if="inputUnit !== FOREVER_UNIT"
          ref="inputRef"
          v-model="inputValue"
          :min="1"
          :max="inputMax"
          :controls="false"
          size="small"
          class="w-24"
          placeholder="数值"
          aria-label="有效期数值"
          @keyup.enter="confirmInput"
        />
        <el-select v-model="inputUnit" size="small" class="w-24" aria-label="有效期单位">
          <el-option
            v-for="unit in inputUnitOptions"
            :key="unit.value"
            :label="unit.label"
            :value="unit.value"
          />
        </el-select>
        <el-button type="primary" size="small" @click="confirmInput">确定</el-button>
        <el-button size="small" @click="hideInput">取消</el-button>
        <p
          v-if="inputError"
          class="w-full text-xs text-danger"
          :class="{ 'sm:text-right': align === 'end' }"
          role="alert"
        >
          {{ inputError }}
        </p>
      </template>

      <template v-else>
        <el-button size="small" @click="showInput">+ 自定义添加</el-button>
        <el-button
          v-for="option in missingExtraOptions"
          :key="option.value"
          size="small"
          @click="emitItems([...items, option.value])"
        >
          + {{ option.label }}
        </el-button>
        <el-button
          v-show="allowForever && !hasForeverOption"
          size="small"
          @click="addForeverOption"
        >
          + {{ foreverLabel }}
        </el-button>
        <el-button
          v-show="allowCustomDate && !hasCustomDateOption"
          size="small"
          @click="addCustomDateOption"
        >
          + 自定义日期
        </el-button>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { InputNumberInstance } from 'element-plus'
import Sortable from 'sortablejs'

type DurationUnit = 's' | 'm' | 'h' | 'd' | 'w' | 'M' | 'y'
type ValueMode = 'seconds' | 'minutes'

interface DurationOption {
  value?: number
  unit?: string
  seconds?: number
}

type ExpireOptionValue = number | DurationOption

interface UnitOption {
  label: string
  value: DurationUnit
}

interface SortableInstance {
  destroy: () => void
}

const SECOND_UNITS: UnitOption[] = [
  { label: '秒', value: 's' },
  { label: '分钟', value: 'm' },
  { label: '小时', value: 'h' },
  { label: '天', value: 'd' },
  { label: '周', value: 'w' },
  { label: '月', value: 'M' },
  { label: '年', value: 'y' },
]
const MINUTE_UNITS: UnitOption[] = [
  { label: '分钟', value: 'm' },
  { label: '小时', value: 'h' },
  { label: '天', value: 'd' },
]
const SECOND_FACTORS: Record<DurationUnit, number> = {
  s: 1,
  m: 60,
  h: 3600,
  d: 86400,
  w: 604800,
  M: 2592000,
  y: 31536000,
}
const MINUTE_FACTORS: Record<DurationUnit, number> = {
  s: 1 / 60,
  m: 1,
  h: 60,
  d: 1440,
  w: 10080,
  M: 43200,
  y: 525600,
}
const SECOND_UNIT_MAX: Record<DurationUnit, number> = {
  s: 59,
  m: 59,
  h: 23,
  d: 31,
  w: 52,
  M: 12,
  y: 100,
}

const props = withDefaults(
  defineProps<{
    modelValue: ExpireOptionValue[]
    valueMode?: ValueMode
    allowForever?: boolean
    allowCustomDate?: boolean
    ariaLabel?: string
    align?: 'start' | 'end'
    defaultValue?: number | null
    foreverLabel?: string
    extraOptions?: { value: number; label: string }[]
  }>(),
  {
    valueMode: 'seconds',
    allowForever: true,
    allowCustomDate: false,
    ariaLabel: '有效期可选项',
    align: 'start',
    defaultValue: undefined,
    foreverLabel: '永久',
    extraOptions: () => [],
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: ExpireOptionValue[]]
  'update:defaultValue': [value: number]
}>()

const inputVisible = ref(false)
const inputValue = ref(1)
const FOREVER_UNIT = 'forever'
const inputUnit = ref<DurationUnit | typeof FOREVER_UNIT>('d')
const inputError = ref('')

watch([inputValue, inputUnit], () => {
  inputError.value = ''
})
const inputRef = ref<InputNumberInstance>()
const items = computed(() => (Array.isArray(props.modelValue) ? props.modelValue : []))
const durationUnits = computed(() => (props.valueMode === 'minutes' ? MINUTE_UNITS : SECOND_UNITS))
const unitLabelMap = computed<Record<string, string>>(() =>
  Object.fromEntries(durationUnits.value.map((unit) => [unit.value, unit.label]))
)

const toSeconds = (value: number, unit: DurationUnit) => value * SECOND_FACTORS[unit]
const isDurationUnit = (unit?: string): unit is DurationUnit =>
  !!unit && Object.prototype.hasOwnProperty.call(SECOND_FACTORS, unit)
const getComparableValue = (item: ExpireOptionValue) => {
  if (typeof item === 'number') return item
  if (item.unit === 'forever') return -1
  const seconds = Number(item.seconds)
  if (Number.isFinite(seconds)) return seconds
  if (typeof item.value !== 'number' || !isDurationUnit(item.unit)) return 0
  return toSeconds(item.value, item.unit)
}
const hasForeverOption = computed(() => items.value.some((item) => getComparableValue(item) === -1))
const hasCustomDateOption = computed(() =>
  items.value.some((item) => typeof item === 'number' && item === -2)
)
const inputUnitOptions = computed(() =>
  props.allowForever && !hasForeverOption.value
    ? [...durationUnits.value, { label: props.foreverLabel, value: FOREVER_UNIT }]
    : durationUnits.value
)
const inputMax = computed(() => {
  if (props.valueMode === 'minutes') return 99999999
  return inputUnit.value === FOREVER_UNIT ? 1 : SECOND_UNIT_MAX[inputUnit.value]
})

const separateDefault = computed(() => props.defaultValue !== undefined)
const isDefault = (item: ExpireOptionValue, index: number) =>
  separateDefault.value ? item === props.defaultValue : index === 0
const missingExtraOptions = computed(() =>
  props.extraOptions.filter((option) => !items.value.includes(option.value))
)

const formatMinuteOption = (minutes: number) => {
  const extra = props.extraOptions.find((option) => option.value === minutes)
  if (extra) return extra.label
  if (minutes === -1) return props.foreverLabel
  if (minutes === -2) return '自定义日期'
  if (minutes % 1440 === 0) return `${minutes / 1440}天`
  if (minutes % 60 === 0) return `${minutes / 60}小时`
  return `${minutes}分钟`
}
const formatOption = (item: ExpireOptionValue) => {
  if (typeof item === 'number') return formatMinuteOption(item)
  if (getComparableValue(item) === -1) return props.foreverLabel
  return `${item.value ?? ''}${unitLabelMap.value[item.unit || ''] || item.unit || ''}`
}
const getOptionKey = (item: ExpireOptionValue, index: number) =>
  `${typeof item}-${getComparableValue(item)}-${index}`

const emitItems = (nextItems: ExpireOptionValue[]) => {
  emit('update:modelValue', nextItems)
  const first = nextItems[0]
  if (
    separateDefault.value &&
    typeof first === 'number' &&
    !nextItems.some((item) => item === props.defaultValue)
  ) {
    emit('update:defaultValue', first)
  }
}

const optionContainerRef = ref<HTMLElement>()
let optionSortable: SortableInstance | null = null

const initSortable = () => {
  if (!optionContainerRef.value || optionSortable) return
  optionSortable = Sortable.create(optionContainerRef.value, {
    animation: 150,
    draggable: '[data-expire-option-item]',
    onEnd: ({ oldIndex, newIndex }) => {
      if (oldIndex == null || newIndex == null || oldIndex === newIndex) return
      const nextItems = [...items.value]
      const moved = nextItems.splice(oldIndex, 1)[0]
      if (moved === undefined) return
      nextItems.splice(newIndex, 0, moved)
      emitItems(nextItems)
    },
  }) as SortableInstance
}

onMounted(() => {
  nextTick(initSortable)
})

onBeforeUnmount(() => {
  optionSortable?.destroy()
  optionSortable = null
})

const showInput = () => {
  inputError.value = ''
  inputVisible.value = true
  inputValue.value = 1
  inputUnit.value = 'd'
  nextTick(() => inputRef.value?.focus())
}
const hideInput = () => {
  inputVisible.value = false
}
const buildDurationOption = (value: number, unit: DurationUnit): ExpireOptionValue => {
  if (props.valueMode === 'minutes') {
    return value * MINUTE_FACTORS[unit]
  }
  return {
    value,
    unit,
    seconds: toSeconds(value, unit),
  }
}
const confirmInput = () => {
  const unit = inputUnit.value
  if (unit === FOREVER_UNIT) {
    addForeverOption()
    hideInput()
    return
  }
  const value = Number(inputValue.value)
  if (!Number.isInteger(value) || value < 1) {
    inputError.value = '请输入有效的时长（正整数）'
    return
  }

  const item = buildDurationOption(value, unit)
  const comparableValue = getComparableValue(item)
  if (items.value.some((current) => getComparableValue(current) === comparableValue)) {
    inputError.value = '该有效期已存在'
    return
  }

  emitItems([...items.value, item])
  hideInput()
}
const addForeverOption = () => {
  if (hasForeverOption.value) return
  const item: ExpireOptionValue =
    props.valueMode === 'minutes' ? -1 : { value: 1, unit: 'forever', seconds: -1 }
  emitItems([...items.value, item])
}
const addCustomDateOption = () => {
  if (hasCustomDateOption.value) return
  emitItems([...items.value, -2])
}
const removeItem = (index: number) => {
  if (items.value.length <= 1) return
  emitItems(items.value.filter((_, itemIndex) => itemIndex !== index))
}

const handleTagClick = (index: number) => {
  const item = items.value[index]
  if (separateDefault.value) {
    if (typeof item === 'number' && item !== props.defaultValue) emit('update:defaultValue', item)
    return
  }
  if (index === 0 || items.value.length <= 1) return
  const nextItems = [...items.value]
  const target = nextItems.splice(index, 1)[0]
  if (target !== undefined) {
    nextItems.unshift(target)
    emitItems(nextItems)
  }
}
</script>
