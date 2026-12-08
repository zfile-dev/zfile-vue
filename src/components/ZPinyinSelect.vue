<template>
  <el-select ref="selectRef" v-bind="attrs" v-model="model" :filter-method="resolvedFilterMethod">
    <template v-if="$slots.label" #label="option"><slot name="label" v-bind="option" /></template>
    <template v-if="$slots.header" #header><slot name="header" /></template>
    <slot />
  </el-select>
</template>

<script setup lang="ts">
import { createPinyinMatcher } from '~/composables/usePinyinSelectFilter'

defineOptions({
  inheritAttrs: false,
})

const props = defineProps({
  modelValue: {
    type: [String, Number, Boolean, Array, Object],
    default: null,
  },
  pinyinFilter: {
    type: Boolean,
    default: true,
  },
  ignoreCase: {
    type: Boolean,
    default: true,
  },
  splitByWhitespace: {
    type: Boolean,
    default: true,
  },
  debugLog: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue'])
const attrs = useAttrs()
const selectRef = ref()
let filterSeq = 0

const pinyinMatcher = shallowRef(
  createPinyinMatcher({
    ignoreCase: props.ignoreCase,
    splitByWhitespace: props.splitByWhitespace,
  })
)

watch(
  () => [props.ignoreCase, props.splitByWhitespace],
  ([ignoreCase, splitByWhitespace]) => {
    pinyinMatcher.value = createPinyinMatcher({
      ignoreCase,
      splitByWhitespace,
    })
  }
)

const model = computed({
  get: () => props.modelValue,
  set: (value) => {
    emit('update:modelValue', value)
  },
})

type FilterMethod = (query: string) => void

interface PinyinSelectOption {
  states?: { visible: boolean }
  visible?: boolean
  currentLabel?: string
  created?: boolean
}

const userFilterMethod = computed(() => {
  return attrs['filter-method'] ?? attrs.filterMethod
})

const isRemoteSelect = computed(() => {
  return attrs.remote === '' || Boolean(attrs.remote)
})

const setOptionVisible = (option: PinyinSelectOption | undefined, visible: boolean) => {
  if (option?.states) {
    option.states.visible = visible
  } else if (option && 'visible' in option) {
    option.visible = visible
  }
}

const handlePinyinFilter = async (keyword: string) => {
  const currentSeq = ++filterSeq
  const optionsArray: PinyinSelectOption[] = selectRef.value?.optionsArray || []
  const normalizedKeyword = String(keyword ?? '').trim()
  let matchedCount = 0

  if (!normalizedKeyword) {
    for (const option of optionsArray) {
      setOptionVisible(option, true)
    }

    return
  }

  const matchResults = await Promise.all(
    optionsArray.map(async (option) => {
      const currentLabel = option?.currentLabel ?? ''
      const matched =
        option?.created === true ||
        (await pinyinMatcher.value.isMatchKeyword(normalizedKeyword, currentLabel))
      return {
        option,
        matched,
      }
    })
  )

  if (currentSeq !== filterSeq) {
    return
  }

  for (const { option, matched } of matchResults) {
    setOptionVisible(option, matched)
    if (matched) {
      matchedCount += 1
    }
  }

  if (import.meta.env.DEV && props.debugLog) {
    console.debug(
      `[ZPinyinSelect] 筛选词: "${keyword}", 命中: ${matchedCount}/${optionsArray.length}`
    )
  }
}

const resolvedFilterMethod = computed<FilterMethod | undefined>(() => {
  if (typeof userFilterMethod.value === 'function') {
    return userFilterMethod.value as FilterMethod
  }
  if (!props.pinyinFilter || isRemoteSelect.value) {
    return undefined
  }
  return handlePinyinFilter
})
</script>
