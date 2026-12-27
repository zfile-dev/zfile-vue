<template>
  <ZDialog
    v-model="visible"
    title="文件列表预览"
    :show-footer="false"
    size="lg"
    append-to-body
    dialog-class="zf-dialog-max-h-90 zf-dialog-body-scroll"
  >
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <el-checkbox v-model="customOnly">仅自定义</el-checkbox>
      <ZFilterSegment v-model="size" aria-label="预览列表尺寸" :options="options" />
    </div>
    <div
      class="max-h-[60vh] overflow-y-auto rounded-zf-lg border border-border-light"
      tabindex="0"
      aria-label="文件图标示例列表"
    >
      <div class="sticky top-0 z-10 grid grid-cols-2">
        <div
          v-for="mode in modes"
          :key="mode.label"
          class="zf-icon-sample flex items-center gap-2 px-3 py-2 text-xs font-medium sm:px-4"
          :class="mode.background"
        >
          <Moon v-if="mode.dark" class="size-4" /><Sun v-else class="size-4" />{{ mode.label }}模式
        </div>
      </div>

      <div v-for="row in samples" :key="row.group + row.key" class="grid grid-cols-2">
        <button
          v-for="mode in modes"
          :key="mode.label"
          type="button"
          class="zf-icon-sample flex min-w-0 items-center gap-2 px-3 text-left text-sm sm:px-4"
          :class="mode.background"
          :style="{ height: size + 18 + 'px' }"
          :title="'编辑' + row.title"
          @click="edit(row)"
        >
          <FileIconImage
            :name="row.target.name"
            :preview="{ rule: row.target.rule, dark: mode.dark }"
            class="shrink-0"
            :style="{ width: size + 'px', height: size + 'px' }"
          />
          <span class="min-w-0 truncate">{{ row.sample }}</span>
        </button>
      </div>
      <p v-if="!samples.length" class="py-4 text-center text-xs text-secondary">还没有自定义图标</p>
    </div>
    <p class="mt-2 text-xs text-secondary">按当前草稿展示示例文件，点击任一文件可编辑图标。</p>
  </ZDialog>
</template>
<script setup lang="ts">
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import FileIconImage from './FileIconImage.vue'
import ZFilterSegment from '~/components/ZFilterSegment.vue'
import Moon from '~icons/heroicons/moon'
import Sun from '~icons/heroicons/sun'
import { modes, type IconRow } from '../file-icon-catalog'
const props = defineProps<{ rows: IconRow[]; tableSize?: string }>()
const emit = defineEmits<{ edit: [row: IconRow] }>()
const visible = defineModel<boolean>({ required: true })
const customOnly = ref(false)
const samples = computed(() =>
  props.rows.filter((row) => (customOnly.value ? row.rule : !row.implicit))
)
function edit(row: IconRow) {
  visible.value = false
  emit('edit', row)
}
const size = ref(props.tableSize === 'large' ? 30 : props.tableSize === 'small' ? 20 : 24)
const options = [
  { label: '小', value: 20 },
  { label: '中', value: 24 },
  { label: '大', value: 30 },
]
</script>
<style scoped>
.zf-icon-sample {
  background: var(--el-bg-color);
  color: var(--el-text-color-primary);
  border-bottom: 1px solid color-mix(in srgb, currentColor 9%, transparent);
}
button.zf-icon-sample:hover,
button.zf-icon-sample:focus-visible {
  background: color-mix(in srgb, var(--el-bg-color) 94%, currentColor);
}
</style>
