<template>
  <div class="zf-duration-input flex items-center">
    <el-input-number
      v-model="inputValue"
      :disabled="isForever"
      :min="minValue"
      :max="max"
      :step="1"
      :controls="false"
      class="min-w-[120px]"
    />
    <el-select v-model="currentUnit" class="ml-1 min-w-[90px]">
      <el-option
        v-for="unit in unitsList"
        :key="unit.value"
        :label="unit.label"
        :value="unit.value"
      />
    </el-select>
  </div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import { generateSeconds } from '~/utils'

interface DurationUnitOption {
  label: string
  value: string
}

type DurationUnit = Parameters<typeof generateSeconds>[0]['unit']

const props = defineProps({
  modelValue: {
    type: Number as PropType<number | null>,
    default: null,
  },
  valueUnit: {
    type: String,
    default: 'ms',
  },
  units: {
    type: Array as PropType<DurationUnitOption[]>,
    default: () => constant.timeUnitArr,
  },
  min: {
    type: Number,
    default: 1,
  },
  max: {
    type: Number,
    default: undefined,
  },
})

const emit = defineEmits(['update:modelValue', 'change'])

const unitsList = computed<DurationUnitOption[]>(() => {
  return props.units && props.units.length ? props.units : constant.timeUnitArr
})

const hasForeverUnit = computed(() => {
  return unitsList.value.some((item) => item.value === 'forever')
})

const inputValue = ref<number | null>(null)
const currentUnit = ref<string | null>(null)

const isForever = computed(() => currentUnit.value === 'forever')

const minValue = computed(() => {
  if (isForever.value) {
    return undefined
  }
  return props.min
})

const getUnitSeconds = (unit: string | null) => {
  if (unit === 'forever') {
    return -1
  }
  return generateSeconds({ value: 1, unit: unit as DurationUnit })
}

const toSecondsFromModel = (val: number | null) => {
  if (val == null) {
    return null
  }
  if (val === -1) {
    return -1
  }
  if (props.valueUnit === 'ms') {
    return Math.floor(val / 1000)
  }
  return val
}

const toModelFromSeconds = (seconds: number | null) => {
  if (seconds == null) {
    return null
  }
  if (seconds === -1) {
    return -1
  }
  if (props.valueUnit === 'ms') {
    return seconds * 1000
  }
  return seconds
}

const pickDisplayUnit = (seconds: number | null) => {
  if (seconds == null || seconds < 0) {
    return unitsList.value[0]?.value || 's'
  }
  const regularUnits = unitsList.value.filter((item) => item.value !== 'forever')
  if (!regularUnits.length) {
    return 's'
  }
  const sorted = [...regularUnits].sort((a, b) => {
    return getUnitSeconds(a.value) - getUnitSeconds(b.value)
  })
  for (let i = sorted.length - 1; i >= 0; i--) {
    const unit = sorted[i].value
    const unitSeconds = getUnitSeconds(unit)
    if (unitSeconds > 0 && seconds % unitSeconds === 0) {
      return unit
    }
  }
  return sorted[0].value
}

const syncFromModel = () => {
  const val = props.modelValue
  if (val === -1 && hasForeverUnit.value) {
    currentUnit.value = 'forever'
    inputValue.value = null
    return
  }
  const seconds = toSecondsFromModel(val)
  const unit = pickDisplayUnit(seconds)
  currentUnit.value = unit
  if (seconds == null || seconds < 0) {
    inputValue.value = null
    return
  }
  const unitSeconds = getUnitSeconds(unit)
  if (unitSeconds > 0) {
    inputValue.value = Math.floor(seconds / unitSeconds)
  } else {
    inputValue.value = null
  }
}

syncFromModel()

watch(
  () => props.modelValue,
  () => {
    syncFromModel()
  }
)

const emitModelValue = () => {
  let result: number | null = null
  if (isForever.value && hasForeverUnit.value) {
    result = -1
  } else {
    const value = inputValue.value
    if (value == null || value <= 0) {
      result = null
    } else {
      const seconds = getUnitSeconds(currentUnit.value) * value
      result = toModelFromSeconds(seconds)
    }
  }
  console.debug('[TimeDurationInput] emit value:', result, 'unit:', currentUnit.value)
  emit('update:modelValue', result)
  emit('change', result)
}

watch(
  () => currentUnit.value,
  (newUnit, oldUnit) => {
    if (!newUnit) {
      return
    }
    if (newUnit === 'forever' && hasForeverUnit.value) {
      inputValue.value = null
      emitModelValue()
      return
    }
    if (oldUnit === 'forever' && newUnit !== 'forever') {
      inputValue.value = props.min || 1
    }
    emitModelValue()
  }
)

watch(
  () => inputValue.value,
  () => {
    if (isForever.value) {
      return
    }
    emitModelValue()
  }
)
</script>

<style scoped>
.zf-duration-input :deep(.el-input__inner) {
  text-align: left;
}
</style>
