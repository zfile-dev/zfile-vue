<template>
  <el-popover
    :visible="visible"
    :virtual-ref="anchor"
    virtual-triggering
    :placement="placement"
    :offset="12"
    width="max-content"
    :popper-style="{
      maxWidth: 'min(360px, calc(100vw - 32px))',
      padding: '6px 10px',
      borderRadius: 'var(--zf-radius-lg)',
    }"
    :popper-options="{
      strategy: 'fixed',
      modifiers: [
        { name: 'preventOverflow', options: { padding: 16 } },
        { name: 'flip', options: { boundary: scrollContainer, padding: 8 } },
      ],
    }"
  >
    <div
      ref="content"
      class="flex items-center gap-2 text-sm leading-5 text-regular"
      data-testid="admin-locate-hint"
    >
      <template v-if="message">
        <MapPinIcon class="h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
        <span role="status">{{ message }}</span>
      </template>
      <slot />
      <button
        type="button"
        class="zf-icon-btn zf-icon-btn--sm shrink-0"
        aria-label="关闭定位提示"
        @click="close"
      >
        <XMarkIcon class="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  </el-popover>
</template>

<script setup lang="ts">
import type { Ref } from 'vue'
import { getElementPlusFormItem } from '~/utils/element-plus-form'
import { isMobile } from '~/utils/models/window'
import { useElementVisibility, useEventListener } from '@vueuse/core'
import MapPinIcon from '~icons/heroicons/map-pin-solid'
import XMarkIcon from '~icons/heroicons/x-mark'
import { useDialogBackClose } from '~/components/common/dialog/useDialogBackClose'
import { useModalLayerRegistration } from '~/composables/useModalLayer'

const props = defineProps<{ target: HTMLElement; message?: string }>()
const emit = defineEmits<{ close: [] }>()
const close = () => emit('close')
const content = ref<HTMLElement>()
const scrollContainer = inject<Ref<HTMLElement | null>>('adminScrollContainerRef')
// 窄屏标签位于控件上方，气泡需避开整行。
const anchor = computed(() =>
  isMobile.value ? (getElementPlusFormItem(props.target) ?? props.target) : props.target
)
const placement = computed(() => {
  if (isMobile.value) return 'bottom-start'
  if (props.target.matches('h1')) return 'right'
  return props.message ? 'top' : 'top-start'
})
const visible = useElementVisibility(() => props.target)

watch(visible, (shown) => {
  if (!shown) close()
})
useModalLayerRegistration(visible, {
  source: 'admin-locate-hint',
  blocksFileInteraction: false,
  blocksUpload: false,
  onEscape: close,
})
useDialogBackClose({ visible: () => visible.value, close })

useEventListener(document, ['pointerdown', 'focusin'], (event) => {
  if (!content.value?.contains(event.target as Node)) close()
})
</script>
