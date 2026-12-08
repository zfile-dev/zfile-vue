<template>
  <MessageBoxShell
    ref="shellRef"
    variant="confirm"
    :visible="visible"
    :type="type"
    :danger="danger"
    :title="title"
    :message="message"
    :dangerously-use-h-t-m-l-string="dangerouslyUseHTMLString"
    :confirm-button-text="confirmButtonText"
    :cancel-button-text="cancelButtonText"
    :secondary-button-text="secondaryButtonText"
    :show-cancel-button="showCancelButton"
    :show-close-button="showCloseButton"
    @action="handlerClose"
  />
</template>

<script lang="ts" setup>
import { MessageType } from './types'
import MessageBoxShell, { type MessageBoxShellAction } from '../MessageBoxShell.vue'
import { DIALOG_LEAVE_DURATION_MS } from '../shared'
import { useEventListener, useScrollLock } from '@vueuse/core'
import { useModalLayerRegistration } from '~/composables/useModalLayer'
import { useDialogBackClose } from '~/components/common/dialog/useDialogBackClose'
import { isMobile } from '~/utils/models/window'

const props = defineProps({
  type: {
    type: String as () => MessageType,
    default: 'info',
  },
  danger: {
    type: Boolean,
    default: false,
  },
  show: {
    type: Boolean,
    default: false,
  },
  title: {
    type: String,
    default: '提示',
  },
  message: {
    type: String,
    required: true,
  },
  confirmButtonText: {
    type: String,
    default: '确定',
  },
  cancelButtonText: {
    type: String,
    default: '取消',
  },
  secondaryButtonText: {
    type: String,
    default: '',
  },
  onClose: {
    type: Function,
    default: () => {},
  },
  dangerouslyUseHTMLString: {
    type: Boolean,
    default: false,
  },
  showCancelButton: {
    type: Boolean,
    default: true,
  },
  showCloseButton: {
    type: Boolean,
    default: true,
  },
  closeOnClickModal: {
    type: Boolean,
    default: false,
  },
  closeOnPressEscape: {
    type: Boolean,
    default: true,
  },
  closeOnBack: {
    type: Boolean,
    default: true,
  },
  confirmOnPressEnter: {
    type: Boolean,
    default: true,
  },
})

const visible = ref(props.show)
const shellRef = ref<InstanceType<typeof MessageBoxShell>>()

useModalLayerRegistration(visible, {
  source: 'message-box.confirm',
  onEscape: () => void handlerClose('pressEscape'),
})

const scrollLock = useScrollLock(document.body)
watch(
  visible,
  (val) => {
    scrollLock.value = val
  },
  { immediate: true }
)

useEventListener(window, 'keydown', (event) => {
  if (event.key !== 'Enter' || !visible.value || props.confirmOnPressEnter) {
    return
  }

  event.preventDefault()
  event.stopImmediatePropagation()
})

watch(
  visible,
  async (val) => {
    if (!val) return
    await nextTick()
    requestAnimationFrame(() => {
      const preferCancel = props.danger && props.showCancelButton
      const target = preferCancel ? shellRef.value?.cancelBtnRef : shellRef.value?.confirmBtnRef
      target?.focus({ preventScroll: true })
    })
  },
  { immediate: true }
)

const emit = defineEmits(['update:show'])
const handlerClose = (type: MessageBoxShellAction) => {
  if (type === 'clickModal' && !props.closeOnClickModal) return
  if (type === 'pressEscape' && !props.closeOnPressEscape) return

  visible.value = false
  emit('update:show', false)
  setTimeout(() => {
    props.onClose(type)
  }, DIALOG_LEAVE_DURATION_MS)
}

useDialogBackClose({
  visible: () => visible.value,
  enabled: () => props.closeOnBack && isMobile.value,
  close: () => handlerClose('close'),
})
</script>
