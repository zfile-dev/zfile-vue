<template>
  <AdminTestPopover label="收件邮箱" test-id="admin-mail-test-send" @show="handleShow">
    <template #reference>
      <el-button :icon="PaperAirplaneIcon" data-testid="admin-mail-test-send-trigger">
        {{ triggerText }}
      </el-button>
    </template>
    <template #default="{ inputId }">
      <div class="flex gap-2">
        <el-input
          :id="inputId"
          v-model.trim="recipient"
          placeholder="name@example.com"
          @keyup.enter="submit"
        />
        <el-button type="primary" :loading="sending" @click="submit">发送</el-button>
      </div>
    </template>
    <template #result>
      <span v-if="result === 'empty'" class="text-danger">请输入收件邮箱。</span>
      <span v-else-if="result === 'invalid'" class="text-danger">
        邮箱格式不正确，应类似 name@example.com。
      </span>
      <span v-else-if="result === 'ok'" class="text-success">已发送，请检查收件箱。</span>
      <span v-else-if="result === 'error'" class="text-danger">{{ errorMessage }}</span>
      <span v-else class="text-secondary">
        使用「{{ templateLabel }}」模板，验证码固定为 123456。
      </span>
    </template>
  </AdminTestPopover>
</template>

<script setup lang="ts">
import AdminTestPopover from '~/components/admin/shared/AdminTestPopover.vue'
import PaperAirplaneIcon from '~icons/heroicons/paper-airplane'
import { getErrorMessage } from '~/utils/http-error'

const props = defineProps<{
  triggerText: string
  templateLabel: string
  defaultRecipient: string
  send: (recipient: string) => Promise<void>
}>()

const recipient = ref('')
const sending = ref(false)
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const result = ref<'' | 'empty' | 'invalid' | 'ok' | 'error'>('')
const errorMessage = ref('')

watch(recipient, () => {
  if (result.value === 'empty' || result.value === 'invalid') result.value = ''
})

const handleShow = () => {
  result.value = ''
  if (!recipient.value) recipient.value = props.defaultRecipient
}

const submit = async () => {
  if (sending.value) return
  if (!recipient.value) {
    result.value = 'empty'
    return
  }
  if (!EMAIL_PATTERN.test(recipient.value)) {
    result.value = 'invalid'
    return
  }
  sending.value = true
  result.value = ''
  try {
    await props.send(recipient.value)
    result.value = 'ok'
  } catch (err) {
    errorMessage.value = getErrorMessage(err, '发送失败，请检查配置后重试。')
    result.value = 'error'
    console.error('[MailTestSend] 发送测试邮件失败:', err)
  } finally {
    sending.value = false
  }
}
</script>
