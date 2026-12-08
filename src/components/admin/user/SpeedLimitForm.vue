<template>
  <div>
    <div class="flex items-center gap-1 text-xs font-medium text-secondary">
      <component :is="iconComponent" class="h-3.5 w-3.5" />
      <span>{{ title }}</span>
      <span class="ml-auto font-normal tabular-nums" :class="currentValueClass">
        {{ currentValueText }}
      </span>
    </div>

    <p class="mt-1 text-xs text-secondary">
      存储源默认：<span class="tabular-nums">{{ storageLimitText }}</span>
    </p>

    <div class="mt-1.5 flex flex-wrap gap-1.5">
      <button
        type="button"
        :class="presetClass(normalizedValue === null && !customOpen)"
        @click="applyValue(null)"
      >
        继承
      </button>
      <button
        v-for="preset in speedLimitPresets"
        :key="preset.value"
        type="button"
        :class="presetClass(normalizedValue === preset.value && !customOpen)"
        @click="applyValue(preset.value)"
      >
        {{ preset.label }}
      </button>
      <button
        type="button"
        :class="presetClass(normalizedValue === 0 && !customOpen)"
        @click="applyValue(0)"
      >
        不限速
      </button>
      <button
        type="button"
        :class="presetClass(customOpen)"
        :aria-expanded="customOpen"
        @click="openCustomInput"
      >
        <i-heroicons-pencil-square class="h-3 w-3" />
        自定义
      </button>
    </div>

    <div v-if="customOpen" class="mt-2">
      <div class="flex items-center gap-1.5">
        <el-input-number
          v-model="inputValue"
          size="small"
          :min="1"
          :controls="false"
          :value-on-clear="null"
          align="left"
          placeholder="输入数值"
          class="!w-auto min-w-0 flex-1"
          aria-label="限速数值"
        />
        <div
          class="inline-flex shrink-0 items-center rounded-zf-sm border border-border-light p-0.5"
          role="group"
          aria-label="限速单位"
        >
          <button type="button" :class="unitClass(unit === 'KB')" @click="unit = 'KB'">KB/s</button>
          <button type="button" :class="unitClass(unit === 'MB')" @click="unit = 'MB'">MB/s</button>
        </div>
      </div>
      <div v-if="showError" class="mt-1 text-xs text-danger">数值需大于 0</div>
    </div>
    <p class="mt-2 text-xs text-secondary">自定义限速或不限速均覆盖存储源默认值。</p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ArrowDownTrayIcon from '~icons/heroicons/arrow-down-tray'
import ArrowUpTrayIcon from '~icons/heroicons/arrow-up-tray'

type LimitUnit = 'KB' | 'MB'

const props = defineProps<{
  modelValue: number | null | undefined
  storageLimitSpeed: number | null | undefined
  direction: 'download' | 'upload'
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', val: number | null): void
}>()

const speedLimitPresets = [
  { label: '512K', value: 512 },
  { label: '1M', value: 1024 },
  { label: '5M', value: 5120 },
  { label: '10M', value: 10240 },
] as const

const inputValue = ref<number | null>(null)
const unit = ref<LimitUnit>('KB')
const touched = ref(false)
let isSyncingFromProp = false

const normalizedValue = computed(() => props.modelValue ?? null)
const iconComponent = computed(() =>
  props.direction === 'download' ? ArrowDownTrayIcon : ArrowUpTrayIcon
)
const title = computed(() => (props.direction === 'download' ? '下载限速' : '上传限速'))
const storageLimitText = computed(() => {
  if (props.storageLimitSpeed === undefined) return '加载中'
  if (props.storageLimitSpeed === null || props.storageLimitSpeed <= 0) return '不限速'
  return formatLimit(props.storageLimitSpeed)
})
const currentValueText = computed(() =>
  normalizedValue.value === null
    ? `继承（${storageLimitText.value}）`
    : formatLimit(normalizedValue.value)
)
const currentValueClass = computed(() => {
  if (normalizedValue.value === null) return 'text-secondary'
  if (normalizedValue.value === 0) return 'text-success'
  return 'text-zp'
})

function isPresetValue(value: number): boolean {
  return speedLimitPresets.some((preset) => preset.value === value)
}

function isCustomValue(value: number | null): boolean {
  return value !== null && value !== 0 && !isPresetValue(value)
}

const customOpen = ref(isCustomValue(normalizedValue.value))

function formatLimit(value: number | null): string {
  if (value === null) return '继承'
  if (value === 0) return '不限速'
  if (value >= 1024 && value % 1024 === 0) return `${value / 1024} MB/s`
  return `${value} KB/s`
}

function presetClass(active: boolean) {
  return [
    'inline-flex items-center gap-1 rounded-zf-sm border px-2 py-1 text-xs transition-colors',
    active
      ? 'border-zp/40 bg-zp/10 font-medium text-zp'
      : 'border-border-light text-secondary hover:border-zp/50 hover:text-zp',
  ]
}

function unitClass(active: boolean) {
  return [
    'rounded-zf-sm px-2 py-0.5 text-xs transition-colors',
    active ? 'bg-zp/10 font-medium text-zp' : 'text-secondary hover:text-primary',
  ]
}

function syncInputFromValue(value: number | null) {
  isSyncingFromProp = true
  if (value === null || value === 0) {
    inputValue.value = null
    unit.value = 'KB'
  } else if (value >= 1024 && value % 1024 === 0) {
    inputValue.value = value / 1024
    unit.value = 'MB'
  } else {
    inputValue.value = value
    unit.value = 'KB'
  }
  void Promise.resolve().then(() => {
    isSyncingFromProp = false
  })
}

watch(
  normalizedValue,
  (value) => {
    syncInputFromValue(value)
    if (isCustomValue(value)) customOpen.value = true
  },
  { immediate: true }
)

watch(inputValue, () => {
  if (!isSyncingFromProp) touched.value = true
})

const isInputValid = computed(
  () =>
    typeof inputValue.value === 'number' && !Number.isNaN(inputValue.value) && inputValue.value > 0
)
const showError = computed(() => touched.value && !isInputValid.value)

watch([inputValue, unit], () => {
  if (isSyncingFromProp || !isInputValid.value) return
  const multiplier = unit.value === 'MB' ? 1024 : 1
  emit('update:modelValue', Math.floor(inputValue.value! * multiplier))
})

function applyValue(value: number | null) {
  emit('update:modelValue', value)
  customOpen.value = false
  touched.value = false
}

function openCustomInput() {
  touched.value = false
  customOpen.value = true
}
</script>
