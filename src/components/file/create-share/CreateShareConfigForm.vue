<template>
  <el-form
    ref="formRef"
    :model="shareForm"
    :rules="rules"
    label-position="top"
    size="large"
    class="zf-dialog-form zf-link-share-form zf-create-share-dialog__form"
    @submit.prevent
  >
    <el-form-item
      v-if="storageConfigStore.permission.customShareKey"
      label="分享码"
      prop="shareKey"
      inline-message
    >
      <el-input
        v-model="shareForm.shareKey"
        placeholder="3-8 位字母、数字、下划线或短横线"
        @input="emit('shareKeyInput')"
      >
        <template #suffix>
          <span class="zf-link-share-form__field-actions">
            <button type="button" class="link" @click="emit('regenerateShareKey')">重新生成</button>
          </span>
        </template>
      </el-input>
    </el-form-item>

    <el-form-item label="访问密码（可选）" prop="password" inline-message>
      <el-input
        v-model="shareForm.password"
        :type="passwordVisible ? 'text' : 'password'"
        placeholder="4-20 个字符，留空则不设密码"
        @input="emit('passwordInput', $event)"
      >
        <template #suffix>
          <span class="zf-link-share-form__field-actions">
            <button
              v-if="shareForm.password"
              type="button"
              class="zf-link-share-form__field-icon"
              :aria-label="passwordVisible ? '隐藏访问密码' : '显示访问密码'"
              :title="passwordVisible ? '隐藏访问密码' : '显示访问密码'"
              @click="emit('togglePasswordVisibility')"
            >
              <i-heroicons-eye-slash v-if="passwordVisible" class="h-5 w-5" />
              <i-heroicons-eye v-else class="h-5 w-5" />
            </button>
            <i v-if="shareForm.password" aria-hidden="true" />
            <button type="button" class="link" @click="emit('regeneratePassword')">随机生成</button>
          </span>
        </template>
      </el-input>
    </el-form-item>

    <el-form-item label="有效期至" prop="expireDate">
      <div class="w-full space-y-3">
        <el-date-picker
          v-if="shareForm.expireOption === -2"
          v-model="shareForm.expireDate"
          type="datetime"
          format="YYYY-MM-DD HH:mm"
          placeholder="选择过期时间"
          :clearable="false"
          :disabled-date="disablePastDates"
          class="[--el-date-editor-width:100%]"
        />
        <div v-else class="zf-create-share-dialog__expiration-display">
          <span>{{ expirationChipText }}</span>
          <i-heroicons-calendar-days class="h-4 w-4 text-placeholder" aria-hidden="true" />
        </div>

        <ExpiryOptionGroup
          :options="expireOptions"
          :model-value="shareForm.expireOption"
          group-label="有效期快捷选项"
          :show-manage="!!storageConfigStore.loginInfo.isAdmin"
          @select="selectExpiration"
          @manage="emit('openExpirationSettings')"
        />
      </div>
    </el-form-item>

    <el-form-item class="zf-create-share-dialog__permission-item">
      <template #label>
        <span class="zf-create-share-dialog__permission-label">
          <span>访问权限</span>
          <SharePermissionSummary :permission="shareForm.permission" />
        </span>
      </template>
      <SharePermissionFields v-model="shareForm.permission" :available="availablePermission" />
    </el-form-item>

    <section
      v-if="storageConfigStore.permission.ignoreShareFolderPassword"
      class="zf-create-share-dialog__permission-row"
    >
      <div>
        <strong>允许分享内容忽略文件夹密码</strong>
        <p>开启后，访问者无需输入分享范围内的文件夹密码；不影响访问密码。</p>
      </div>
      <el-switch
        v-model="shareForm.ignoreFolderPassword"
        size="default"
        aria-label="允许分享内容忽略文件夹密码"
      />
    </section>
  </el-form>
</template>

<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'
import useStorageConfigStore from '~/stores/storage-config'
import { disablePastDates } from '~/utils'
import ExpiryOptionGroup from '~/components/file/generate-link/components/ExpiryOptionGroup.vue'
import SharePermissionFields from '~/components/share/SharePermissionFields.vue'
import SharePermissionSummary from '~/components/share/SharePermissionSummary.vue'
import type { SharePermission } from '~/types/share'

interface ShareForm {
  shareKey: string | null
  password: string
  expireOption: number
  expireDate: Date | null
  ignoreFolderPassword: boolean
  permission: SharePermission
}

interface ExpireOption {
  value: number
  label: string
}

defineProps<{
  rules: FormRules
  passwordVisible: boolean
  expirationChipText: string | null
  expireOptions: ExpireOption[]
}>()

const emit = defineEmits<{
  regenerateShareKey: []
  shareKeyInput: []
  regeneratePassword: []
  passwordInput: [value: string]
  togglePasswordVisibility: []
  expirationChange: [value: number]
  openExpirationSettings: []
}>()

const shareForm = defineModel<ShareForm>({ required: true })
const storageConfigStore = useStorageConfigStore()
const formRef = ref<FormInstance>()

const availablePermission = computed<SharePermission>(() => {
  const permission = storageConfigStore.userPermission
  return {
    preview: !!permission.preview,
    download: !!permission.download,
    batchDownload: !!permission.batchDownload,
    packageDownload: !!permission.packageDownload,
  }
})

const selectExpiration = (value: number) => {
  shareForm.value.expireOption = value
  emit('expirationChange', value)
}

defineExpose({
  validate: (...args: Parameters<FormInstance['validate']>) => formRef.value?.validate(...args),
  validateField: (...args: Parameters<FormInstance['validateField']>) =>
    formRef.value?.validateField(...args),
  clearValidate: (...args: Parameters<FormInstance['clearValidate']>) =>
    formRef.value?.clearValidate(...args),
  resetFields: (...args: Parameters<FormInstance['resetFields']>) =>
    formRef.value?.resetFields(...args),
})
</script>

<style scoped lang="scss">
@use '../link-share-form.scss';

.zf-create-share-dialog__form {
  margin-top: 20px;
  gap: 18px;

  :deep(.el-input__wrapper) {
    --el-input-border-color: var(--el-border-color-dark);
  }
}

.zf-create-share-dialog__expiration-display {
  @apply flex h-10 items-center justify-between gap-3 rounded-zf-md border border-border-light bg-surface px-4 text-sm text-primary;
}

.zf-create-share-dialog__permission-item :deep(.el-form-item__label) {
  @apply w-full;
}

.zf-create-share-dialog__permission-label {
  @apply flex w-full flex-wrap items-baseline justify-between gap-x-3;
}

.zf-create-share-dialog__permission-row {
  @apply mt-5 flex items-center justify-between gap-5;

  strong {
    font-weight: 650;
  }

  p {
    @apply mt-1 text-xs text-placeholder;
  }
}

@media (max-width: 540px) {
  .zf-create-share-dialog__permission-row {
    align-items: flex-start;
  }
}
</style>
