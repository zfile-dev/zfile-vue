<template>
  <ZDialog v-model="visible" title="批量调整登录方式" size="sm" append-to-body destroy-on-close>
    <div class="space-y-4">
      <p class="text-sm text-regular">
        将覆盖选中的 {{ ids.length }} 个账号的登录方式。已不符合策略的会话会立即退出。
      </p>
      <LoginPolicyField v-model="policy" />
      <p class="text-xs leading-5 text-warning">
        请确认这些账号已绑定所选应用或具备相应凭据，否则将无法登录。
      </p>
    </div>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :disabled="!policy || !ids.length" :loading="saving" @click="save"
        >确认修改</el-button
      >
    </template>
  </ZDialog>
</template>
<script setup lang="ts">
import { batchLoginPolicyReq } from '~/api/admin/admin-user'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import LoginPolicyField from './LoginPolicyField.vue'
const emit = defineEmits<{ saved: [] }>()
const toast = useToast()
const ids = ref<number[]>([])
const policy = ref('')
const visible = ref(false)
const saving = ref(false)
function open(users: number[], sourceId?: number | string) {
  ids.value = [...users]
  policy.value = sourceId ? 'sso:' + sourceId : ''
  visible.value = true
}
async function save() {
  saving.value = true
  try {
    await batchLoginPolicyReq(ids.value, policy.value)
    visible.value = false
    toast.success('已更新登录方式')
    emit('saved')
  } finally {
    saving.value = false
  }
}
defineExpose({ open })
</script>
