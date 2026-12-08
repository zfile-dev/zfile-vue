<template>
  <MessageBoxShell
    variant="prompt"
    :visible="visible"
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
      :placeholder="inputPlaceholder"
      :type="inputType"
      :aria-invalid="Boolean(errorMessage)"
      :show-password="inputType === 'password' && showPassword"
      :class="{ 'zf-prompt-dialog__input-error': errorMessage }"
      class="mt-4 h-11"
      @keyup.enter="handlerClose('confirm')"
    ></el-input>
    <div v-if="errorMessage" class="mt-1.5 text-left text-xs text-danger">
      {{ errorMessage }}
    </div>
    <div v-if="checkbox" class="mt-3 text-left">
      <el-checkbox v-model="form.checkboxModel">{{ checkboxLabel }}</el-checkbox>
    </div>
  </MessageBoxShell>
</template>

<script lang="ts" setup>
import type { MessageType } from '../confirm/types'
import MessageBoxShell, { type MessageBoxShellAction } from '../MessageBoxShell.vue'
import { DIALOG_LEAVE_DURATION_MS } from '../shared'
import { useScrollLock } from '@vueuse/core'
import { ConfirmResult } from './types'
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
const pass = ref(false)
let validateVersion = 0

const normalizeValidateResult = (result: boolean | string) => {
  if (result === true) {
    return ''
  }

  if (result === false) {
    return props.inputErrorMessage
  }

  return result || props.inputErrorMessage
}

const validateInput = async () => {
  const currentVersion = ++validateVersion
  const result = await props.inputValidator(form.value.inputModel)
  const nextError = normalizeValidateResult(result)

  if (currentVersion !== validateVersion) {
    return pass.value
  }

  errorMessage.value = nextError
  pass.value = !nextError
  return pass.value
}

watch(
  () => form.value.inputModel,
  () => {
    errorMessage.value = ''
    pass.value = false
  }
)

const emit = defineEmits(['update:show'])
const handlerClose = async (type: MessageBoxShellAction) => {
  if (type === 'clickModal' && !props.closeOnClickModal) return
  if (type === 'pressEscape' && !props.closeOnPressEscape) return
  if (type === 'confirm' && !(await validateInput())) return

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
