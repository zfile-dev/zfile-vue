<template>
  <div>
    <AdminSettingGroup id="view-setting-previewer" variant="card">
      <AdminSettingRow
        title="独立预览页"
        description="在当前标签页打开可预览的文件，可复制地址再次查看。访问者仍需具备预览权限。关闭后沿用原有弹窗或播放器。"
        control-width="auto"
        data-admin-search-keywords="双击 打开方式 弹窗 预览链接"
        v-bind="changes.rowBinding('standalonePreview')"
      >
        <el-switch v-model="config.standalonePreview" aria-label="独立预览页" />
      </AdminSettingRow>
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
          :initially-expanded="item.key === initialEditor"
          :index="index"
          :model-value="previewer.getSuffixes(item.key)"
          :tip="previewerTips[item.key]"
          :check-conflict="(suffix: string) => previewer.checkConflict(suffix, item.key)"
          @update:model-value="(val) => previewer.setSuffixes(item.key, val)"
          @reset="previewer.resetSuffixes(item.key)"
        >
          <template #icon>
            <FileIconImage v-bind="iconFor(item.key)" class="size-6 shrink-0" aria-hidden="true" />
          </template>
        </PreviewerConfigCard>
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
    >
      <template #icon="{ previewerKey }">
        <FileIconImage v-bind="iconFor(previewerKey)" class="size-6 shrink-0" aria-hidden="true" />
      </template>
    </PreviewerResetDialog>
  </div>
</template>

<script setup lang="ts">
import Sortable from 'sortablejs'
import FileIconImage from './FileIconImage.vue'
import { previewerIcon } from '~/components/admin/view-setting/previewer-icon'
import { parseFileIcons } from '~/utils/file-icons'
import useDarks from '~/composables/useDarks'
import type { ViewConfigVO } from '~/types/admin-setting'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import PreviewerConfigCard from '~/components/admin/view-setting/PreviewerConfigCard.vue'
import type usePreviewerConfig from '~/composables/admin/usePreviewerConfig'
import PreviewerConflictDialog from './PreviewerConflictDialog.vue'
import PreviewerResetDialog from './PreviewerResetDialog.vue'
import { useViewFieldChanges } from '../view-fields'

const config = defineModel<ViewConfigVO>('config', { required: true })
const props = defineProps<{
  initialEditor?: string
  previewer: ReturnType<typeof usePreviewerConfig>
  saveLoading: boolean
  save: () => Promise<boolean>
}>()

const { isDark } = useDarks()
const icons = computed(() => parseFileIcons(config.value.fileIconConfig))
const iconFor = (key: string) => previewerIcon(icons.value, key, isDark.value)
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
