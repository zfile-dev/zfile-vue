<template>
  <div>
    <AdminSettingGroup id="view-setting-previewer" variant="card">
      <AdminSettingRow
        title="预览器与文件后缀"
        description="拖动调整优先级，同一后缀由排在前面的预览器默认打开；后缀不区分大小写，清空即关闭该预览器。"
        control-width="auto"
        :modified="previewersBinding.modified"
        @revert="revertPreviewers"
      >
        <el-button data-testid="admin-previewer-reset-all" @click="handleResetAllPreviewers">
          恢复默认
        </el-button>
      </AdminSettingRow>

      <AdminSettingRow
        v-if="previewer.conflictSummary.value.length > 0"
        title="多预览器后缀"
        :description="`${previewer.conflictSummary.value.length} 个后缀由多个预览器接管，排在前面的默认打开。`"
        control-width="auto"
      >
        <el-button
          link
          type="primary"
          :aria-label="`查看 ${previewer.conflictSummary.value.length} 项后缀的多预览器配置`"
          @click="conflictDialogVisible = true"
        >
          查看并处理
          <i-heroicons-chevron-right class="ml-0.5 h-4 w-4" aria-hidden="true" />
        </el-button>
      </AdminSettingRow>

      <div ref="previewerListRef" class="divide-y divide-border-light">
        <PreviewerConfigCard
          v-for="(item, index) in previewer.previewerOrder.value"
          :key="item.key"
          :previewer="item"
          :index="index"
          :model-value="previewer.getSuffixes(item.key)"
          :tip="previewerTips[item.key]"
          :check-conflict="(suffix: string) => previewer.checkConflict(suffix, item.key)"
          @update:model-value="(val) => previewer.setSuffixes(item.key, val)"
          @reset="previewer.resetSuffixes(item.key)"
        />
      </div>
    </AdminSettingGroup>

    <PreviewerConflictDialog v-model="conflictDialogVisible" :previewer="previewer" />

    <PreviewerResetDialog
      v-model="resetPreviewVisible"
      :data="resetPreviewData"
      :save-loading="saveLoading"
      @reset-priority="resetSinglePriority"
      @reset-suffix="resetSingleSuffix"
      @confirm="confirmResetAndSave"
    />
  </div>
</template>

<script setup lang="ts">
import Sortable from 'sortablejs'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import PreviewerConfigCard from '~/components/admin/view-setting/PreviewerConfigCard.vue'
import type usePreviewerConfig from '~/composables/admin/usePreviewerConfig'
import PreviewerConflictDialog from './PreviewerConflictDialog.vue'
import PreviewerResetDialog from './PreviewerResetDialog.vue'
import { useViewFieldChanges } from '../view-fields'

const props = defineProps<{
  previewer: ReturnType<typeof usePreviewerConfig>
  saveLoading: boolean
  save: () => Promise<boolean>
}>()

const toast = useToast()
const changes = useViewFieldChanges()

const previewersBinding = computed(() => changes.rowBinding('previewers'))

const revertPreviewers = () => {
  previewersBinding.value.onRevert()
  props.previewer.initPreviewerOrder()
}

const previewerTips: Record<string, string> = {
  video: '添加类型后能否预览取决于浏览器是否支持该编码。可将文件拖入新标签页测试能否播放。',
}

const conflictDialogVisible = ref(false)
const resetPreviewVisible = ref(false)
const resetPreviewData = ref<ReturnType<typeof props.previewer.getResetPreview> | null>(null)

const handleResetAllPreviewers = () => {
  const preview = props.previewer.getResetPreview()
  if (preview.suffixChanges.length === 0 && !preview.priorityChanged) {
    toast.info('当前配置已是默认值')
    return
  }
  resetPreviewData.value = preview
  resetPreviewVisible.value = true
}

const refreshResetPreview = () => {
  const preview = props.previewer.getResetPreview()
  if (preview.suffixChanges.length === 0 && !preview.priorityChanged) {
    resetPreviewVisible.value = false
    return
  }
  resetPreviewData.value = preview
}

const resetSingleSuffix = (key: string) => {
  props.previewer.resetSuffixes(key)
  refreshResetPreview()
}

const resetSinglePriority = () => {
  props.previewer.resetPriority()
  refreshResetPreview()
}

const confirmResetAndSave = async () => {
  props.previewer.resetAllPreviewers()
  resetPreviewVisible.value = false
  await nextTick()
  props.save()
}

interface SortableHandle {
  destroy: () => void
}

const previewerListRef = ref<HTMLElement | null>(null)
let sortableInstance: SortableHandle | null = null

onMounted(() => {
  if (!previewerListRef.value) return
  sortableInstance = Sortable.create(previewerListRef.value, {
    animation: 150,
    handle: '[data-previewer-drag-handle]',
    touchStartThreshold: 5,
    fallbackTolerance: 5,
    onEnd: (evt) => {
      const { oldIndex, newIndex } = evt
      if (oldIndex === newIndex) return
      const order = props.previewer.previewerOrder.value
      const item = order.splice(oldIndex ?? 0, 1)[0]
      order.splice(newIndex ?? 0, 0, item)
      props.previewer.updatePreviewerPriority()
    },
  }) as SortableHandle
})

onBeforeUnmount(() => {
  sortableInstance?.destroy()
})
</script>
