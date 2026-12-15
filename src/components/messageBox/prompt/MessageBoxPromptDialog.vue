<template>
  <MessageBoxShell
    variant="prompt"
    :visible="visible"
    :pending="pending"
    :type="type"
    :danger="danger"
    :title="title"
    :message="message"
    :dangerously-use-h-t-m-l-string="dangerouslyUseHTMLString"
    :confirm-button-text="confirmButtonText"
    :cancel-button-text="cancelButtonText"
    :show-close-button="showCloseButton"
    @action="handlerClose"
  >
    <el-input
      ref="inputRef"
      v-model="form.inputModel"
      :readonly="pending"
      :placeholder="inputPlaceholder"
      :type="inputType"
      :aria-invalid="Boolean(errorMessage)"
      :show-password="inputType === 'password' && showPassword"
      :class="{ 'zf-prompt-dialog__input-error': errorMessage }"
      class="mt-4 h-11"
      @keyup.enter="handlerClose('confirm')"
    ></el-input>
    <div v-if="errorMessage" role="alert" class="mt-1.5 text-left text-xs text-danger">
      {{ errorMessage }}
    </div>
    <div v-if="checkbox" class="mt-3 text-left">
      <el-checkbox v-model="form.checkboxModel" :disabled="pending">{{
        checkboxLabel
      }}</el-checkbox>
    </div>
  </MessageBoxShell>
</template>

<script lang="ts" setup>
import type { MessageType } from '../confirm/types'
import MessageBoxShell, { type MessageBoxShellAction } from '../MessageBoxShell.vue'
import { DIALOG_LEAVE_DURATION_MS } from '../shared'
import { useScrollLock } from '@vueuse/core'
import type { ConfirmResult, PromptOptions } from './types'
import { ElCheckbox, ElInput, type InputInstance } from 'element-plus'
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
  checkbox: {
    type: Boolean,
    default: false,
  },
  checkboxLabel: {
    type: String,
    default: '记住本次输入',
  },
  defaultChecked: {
    type: Boolean,
    default: false,
  },
  inputType: {
    type: String,
    default: 'text',
  },
  inputDefault: {
    type: String,
    default: '',
  },
  inputPlaceholder: {
    type: String,
    default: '请输入',
  },
  showPassword: {
    type: Boolean,
    default: true,
  },
  beforeConfirm: Function as PropType<PromptOptions['beforeConfirm']>,
  selectBasenameOnError: Boolean,
  inputValidator: {
    type: Function,
    default: (value: string) => Boolean(value),
  },
  inputErrorMessage: {
    type: String,
    default: '请输入内容',
  },
  initialInputErrorMessage: {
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
})

const visible = ref(props.show)
const inputRef = ref<InputInstance>()

useModalLayerRegistration(visible, {
  source: 'message-box.prompt',
  onEscape: () => void handlerClose('pressEscape'),
})

watch(
  visible,
  async (val) => {
    if (!val) return
    await nextTick()
    requestAnimationFrame(() => {
      if (visible.value) inputRef.value?.focus()
    })
  },
  { immediate: true }
)

const scrollLock = useScrollLock(document.body)
watch(
  visible,
  (val) => {
    scrollLock.value = val
  },
  { immediate: true }
)

const form = ref({
  inputModel: props.inputDefault!,
  checkboxModel: props.defaultChecked!,
})
const errorMessage = ref(props.initialInputErrorMessage)
const pending = ref(false)

const normalizeValidateResult = (result: boolean | string) => {
  if (result === true) {
    return ''
  }

  if (result === false) {
    return props.inputErrorMessage
  }

  return result || props.inputErrorMessage
}

const submit = async () => {
  pending.value = true
  const value = form.value.inputModel
  try {
    errorMessage.value = normalizeValidateResult(await props.inputValidator(value))
    if (!errorMessage.value && props.beforeConfirm) {
      errorMessage.value = (await props.beforeConfirm(value)) || ''
    }
  } catch {
    errorMessage.value = '提交失败，请重试'
  } finally {
    pending.value = false
  }
  if (!errorMessage.value) return true
  await nextTick()
  const input = inputRef.value?.input
  if (input && props.beforeConfirm) {
    input.focus()
    const dot = props.selectBasenameOnError ? value.lastIndexOf('.') : -1
    input.setSelectionRange(0, dot > 0 ? dot : value.length)
  }
  return false
}

watch(
  () => form.value.inputModel,
  () => {
    errorMessage.value = ''
  }
)

const emit = defineEmits(['update:show'])
const handlerClose = async (type: MessageBoxShellAction) => {
  if (pending.value || !visible.value) return
  if (type === 'clickModal' && !props.closeOnClickModal) return
  if (type === 'pressEscape' && !props.closeOnPressEscape) return
  if (type === 'confirm' && !(await submit())) return

  const action = type === 'confirm' ? 'confirm' : 'cancel'
  const result: ConfirmResult = {
    checkbox: form.value.checkboxModel,
    value: form.value.inputModel,
    type: action,
    action,
  }

  visible.value = false
  emit('update:show', false)
  setTimeout(() => {
    props.onClose!(result)
  }, DIALOG_LEAVE_DURATION_MS)
}

useDialogBackClose({
  visible: () => visible.value,
  enabled: () => props.closeOnBack && isMobile.value,
  close: () => void handlerClose('close'),
})
</script>

<style scoped>
.zf-prompt-dialog__input-error :deep(.el-input__wrapper) {
  box-shadow: 0 0 0 1px var(--el-color-danger) inset;
}
</style>
