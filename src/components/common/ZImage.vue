<template>
  <ElImage
    v-bind="$attrs"
    :class="{ 'cursor-pointer': previewSrcList.length > 0 }"
    @click="openPreview"
  >
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps" />
    </template>
  </ElImage>
  <ElImageViewer
    v-if="visible"
    :url-list="previewSrcList"
    :initial-index="initialIndex"
    :teleported="previewTeleported"
    :hide-on-click-modal="hideOnClickModal"
    :close-on-press-escape="false"
    @close="closePreview"
  />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { ElImage, ElImageViewer } from 'element-plus'
import { useDialogBackClose } from '~/components/common/dialog/useDialogBackClose'
import { useModalLayerRegistration } from '~/composables/useModalLayer'
import { isMobile } from '~/utils/models/window'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    previewSrcList?: string[]
    initialIndex?: number
    previewTeleported?: boolean
    closeOnBack?: boolean
    hideOnClickModal?: boolean
    closeOnPressEscape?: boolean
  }>(),
  {
    previewSrcList: () => [],
    initialIndex: 0,
    previewTeleported: true,
    closeOnBack: true,
    hideOnClickModal: true,
    closeOnPressEscape: true,
  }
)

const visible = ref(false)
const openPreview = () => {
  if (props.previewSrcList.length > 0) visible.value = true
}
const closePreview = () => {
  visible.value = false
}

useDialogBackClose({
  visible: () => visible.value,
  enabled: () => props.closeOnBack && isMobile.value,
  close: closePreview,
})
useModalLayerRegistration(visible, {
  source: 'image-viewer',
  onEscape: () => {
    if (props.closeOnPressEscape) closePreview()
  },
})
</script>
