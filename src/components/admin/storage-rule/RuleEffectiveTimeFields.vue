<template>
  <div class="rule-effective-time">
    <ZFilterSegment
      v-if="variant === 'segment'"
      :model-value="mode"
      :options="SEGMENT_OPTIONS"
      :responsive="false"
      block
      aria-label="生效时间"
      @update:model-value="onModeChange"
    />
    <RuleOptionCards
      v-else
      :model-value="mode"
      label="生效时间"
      :options="MODE_OPTIONS"
      @update:model-value="onModeChange"
    />

    <div v-if="mode === 'range'" class="mt-2.5">
      <div v-if="showPresets" class="mb-2 flex flex-wrap items-center gap-1.5">
        <span class="text-xs text-secondary">快捷区间：</span>
        <button
          v-for="preset in RANGE_PRESETS"
          :key="preset.days"
          type="button"
          class="zf-effective-time-preset"
          @click="applyRangePreset(preset.days)"
        >
          {{ preset.label }}
        </button>
        <button
          v-if="start || end"
          type="button"
          class="zf-effective-time-preset"
          @click="applyRangePreset(0)"
        >
          清空
        </button>
      </div>
      <div class="effective-range">
        <el-date-picker
          v-model="start"
          type="datetime"
          value-format="YYYY-MM-DD HH:mm:ss"
          placeholder="开始时间"
          :disabled-date="disableStartDate"
          clearable
          class="flex-1"
        />
        <span class="effective-range__sep">至</span>
        <el-date-picker
          v-model="end"
          type="datetime"
          value-format="YYYY-MM-DD HH:mm:ss"
          placeholder="结束时间"
          :disabled-date="disableEndDate"
          clearable
          class="flex-1"
        />
      </div>
      <p v-if="invalidRange" class="effective-time__error">开始时间不能晚于结束时间</p>
      <p v-else class="effective-time__hint">开始留空表示立即生效，结束留空表示永不过期</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import RuleOptionCards, {
  type RuleOption,
} from '~/components/admin/storage-rule/RuleOptionCards.vue'
import type { ZFilterSegmentOption } from '~/components/ZFilterSegment.vue'

withDefaults(
  defineProps<{
    variant?: 'cards' | 'segment'
    showPresets?: boolean
  }>(),
  {
    variant: 'cards',
    showPresets: false,
  }
)

const MODE_OPTIONS: RuleOption[] = [
  { value: 'permanent', label: '永久有效' },
  { value: 'range', label: '自定义区间' },
]

const SEGMENT_OPTIONS: ZFilterSegmentOption[] = [
  { value: 'permanent', label: '永久有效' },
  { value: 'range', label: '自定义区间' },
]

const RANGE_PRESETS = [
  { label: '仅今日', days: 1 },
  { label: '未来 7 天', days: 7 },
  { label: '未来 30 天', days: 30 },
] as const

const start = defineModel<string | undefined>('start')
const end = defineModel<string | undefined>('end')

const mode = ref<'permanent' | 'range'>(start.value || end.value ? 'range' : 'permanent')

watch(
  () => [start.value, end.value],
  ([s, e]) => {
    const next = s || e ? 'range' : 'permanent'
    if (next !== mode.value) {
      mode.value = next
    }
  }
)

const pad2 = (n: number) => String(n).padStart(2, '0')
const formatDateTime = (date: Date) =>
  `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`

const applyRangePreset = (days: number) => {
  if (days === 0) {
    start.value = undefined
    end.value = undefined
    return
  }
  const now = new Date()
  if (days === 1) {
    const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0)
    const dayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59)
    start.value = formatDateTime(dayStart)
    end.value = formatDateTime(dayEnd)
    return
  }
  const rangeEnd = new Date(now.getTime() + days * 24 * 60 * 60 * 1000)
  rangeEnd.setHours(23, 59, 59, 0)
  start.value = formatDateTime(now)
  end.value = formatDateTime(rangeEnd)
}

const onModeChange = (value: string | number | undefined) => {
  if (value !== 'permanent' && value !== 'range') return
  mode.value = value
  if (value === 'permanent') {
    start.value = undefined
    end.value = undefined
  }
}

const toDayStart = (value: Date | string) => {
  const date = typeof value === 'string' ? new Date(value) : value
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

const disableStartDate = (time: Date) => {
  if (!end.value) return false
  return toDayStart(time) > toDayStart(end.value)
}

const disableEndDate = (time: Date) => {
  if (!start.value) return false
  return toDayStart(time) < toDayStart(start.value)
}

const invalidRange = computed(() => {
  if (!start.value || !end.value) return false
  return new Date(start.value).getTime() > new Date(end.value).getTime()
})
</script>

<style scoped lang="scss">
.effective-range {
  @apply flex flex-col items-stretch gap-2 sm:flex-row sm:items-center;

  :deep(.el-date-editor) {
    @apply w-full min-w-0 flex-1;
  }
}

.effective-range__sep {
  @apply hidden shrink-0 text-xs text-regular sm:inline;
}

.effective-time__hint {
  @apply mt-2 text-xs text-secondary;
}

.effective-time__error {
  @apply mt-2 text-xs text-danger;
}

.zf-effective-time-preset {
  @apply rounded-full border border-dashed border-border bg-transparent px-2 py-0.5 text-xs leading-5 text-secondary transition-colors hover:border-solid hover:border-zp hover:bg-zp/10 hover:text-zp focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}
</style>
