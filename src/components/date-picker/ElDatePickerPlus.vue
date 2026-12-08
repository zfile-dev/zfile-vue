<template>
  <el-date-picker
    v-if="isNotMobile"
    v-bind="$attrs"
    v-model="dataRange"
    type="daterange"
    :default-time="defaultTime"
    :value-format="valueFormat"
    :range-separator="rangeSeparator"
    :start-placeholder="startPlaceholder"
    :end-placeholder="endPlaceholder"
    @change="emit('change', $event)"
  />

  <template v-else>
    <div
      class="zf-date-range__trigger flex h-9 w-full items-center gap-1 rounded-zf-md border border-border bg-transparent px-3 text-sm transition-colors focus-within:border-zp hover:border-border-dark"
      :class="triggerClass"
    >
      <button
        type="button"
        class="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 text-left text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
        @click="openDrawer"
      >
        <IconCalendar class="size-4 flex-none text-secondary" aria-hidden="true" />
        <span v-if="hasValue" class="min-w-0 flex-1 truncate text-regular">
          {{ displayStart }} {{ rangeSeparator }} {{ displayEnd }}
        </span>
        <span v-else class="min-w-0 flex-1 truncate text-secondary">
          {{ startPlaceholder }} {{ rangeSeparator }} {{ endPlaceholder }}
        </span>
      </button>
      <button
        v-if="isClearable && hasValue"
        type="button"
        class="inline-flex size-5 flex-none cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-secondary transition-colors hover:text-regular focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
        aria-label="清除日期范围"
        @click="clearValue"
      >
        <IconCloseCircle class="size-4" aria-hidden="true" />
      </button>
    </div>

    <ZDrawer
      v-model="drawerVisible"
      title="选择时间范围"
      variant="sheet"
      close-on-click-modal
      append-to-body
      class="zf-date-range__drawer"
    >
      <el-date-picker-panel
        v-model="temp"
        type="daterange"
        :value-format="valueFormat"
        :default-time="defaultTime"
        :shortcuts="shortcutList"
        :show-footer="false"
        class="zf-date-range__panel"
      />
      <template #footer>
        <div class="flex gap-3">
          <el-button class="flex-1" @click="clearTemp">清除</el-button>
          <el-button type="primary" class="!ml-0 flex-1" @click="confirm">确定</el-button>
        </div>
      </template>
    </ZDrawer>
  </template>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import ZDrawer from '~/components/common/dialog/ZDrawer.vue'
import { defaultTime as defaultTimeFromUtils, isNotMobile } from '~/utils'
import IconCalendar from '~icons/mdi/calendar-blank-outline'
import IconCloseCircle from '~icons/mdi/close-circle'

defineOptions({
  inheritAttrs: false,
})

const props = defineProps({
  modelValue: {
    type: Array as PropType<string[]>,
    default: () => [],
  },
  type: {
    type: String,
    default: 'date',
  },
  rangeSeparator: {
    type: String,
    default: '-',
  },
  startPlaceholder: {
    type: String,
    default: '开始日期',
  },
  endPlaceholder: {
    type: String,
    default: '结束日期',
  },
  valueFormat: {
    type: String,
    default: 'YYYY-MM-DD HH:mm:ss',
  },
  defaultTime: {
    type: Array as unknown as PropType<[Date, Date]>,
    default: () => defaultTimeFromUtils,
  },
})

const emit = defineEmits(['update:modelValue', 'change'])

const dataRange = computed({
  get: () => props.modelValue,
  set: (value) => {
    emit('update:modelValue', value)
  },
})

// 保留 $attrs 透传给桌面选择器，移动端从同一份属性读取。
const attrs = useAttrs()
const shortcutList = computed(() => {
  const list = attrs.shortcuts
  return Array.isArray(list) ? list : []
})
const isClearable = computed(() => attrs.clearable !== false)
const triggerClass = computed(() => attrs.class as string | undefined)

const drawerVisible = ref(false)
const temp = ref<string[] | undefined>()

const hasValue = computed(() => Boolean(props.modelValue?.[0] && props.modelValue?.[1]))
const toDisplay = (value: unknown) => (typeof value === 'string' ? value.slice(0, 10) : '')
const displayStart = computed(() => toDisplay(props.modelValue?.[0]))
const displayEnd = computed(() => toDisplay(props.modelValue?.[1]))

const openDrawer = () => {
  temp.value = hasValue.value ? [...props.modelValue] : undefined
  drawerVisible.value = true
}

const clearTemp = () => {
  temp.value = undefined
}

const confirm = () => {
  const value = Array.isArray(temp.value) ? [...temp.value] : []
  emit('update:modelValue', value)
  emit('change', value)
  drawerVisible.value = false
}

const clearValue = () => {
  emit('update:modelValue', [])
  emit('change', [])
}
</script>

<style lang="scss" scoped>
.el-date-editor {
  width: var(--el-date-editor-daterange-width);
  border-radius: var(--el-border-radius-base);
  @apply inline-flex border border-border hover:border-border-dark;

  :deep(.el-input__wrapper) {
    box-shadow: none;
  }

  :deep(.el-input__inner) {
    @apply ml-3 text-center;
  }

  :deep(.el-input__suffix-inner) {
    @apply w-3;
  }
}
</style>

<style lang="scss">
.zf-date-range__panel {
  width: 100%;
  min-width: 0;

  &.el-picker-panel,
  &.el-date-range-picker {
    width: 100%;
    min-width: 0;
  }

  .el-picker-panel__body-wrapper,
  .el-picker-panel__body {
    width: 100%;
    min-width: 0;
    margin-left: 0;
  }

  .el-picker-panel__sidebar {
    position: static;
    width: 100%;
    height: auto;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    border-right: none;
    border-bottom: 1px solid var(--el-border-color-light);
    padding: 0 0 12px;
    margin-bottom: 12px;
  }

  .el-picker-panel__shortcut {
    width: auto;
    padding: 4px 12px;
    line-height: 1.6;
    border-radius: 9999px;
    background: var(--el-fill-color-light);
  }

  .el-date-range-picker__content {
    display: block;
    width: 100%;
    padding: 8px 0;
  }

  .el-date-range-picker__content.is-left {
    border-right: none;
  }
}
</style>
