<template>
  <el-form
    ref="formRef"
    :model="generateLinkFormData"
    :rules="formRules"
    label-position="top"
    size="large"
    class="zf-dialog-form zf-link-share-form zf-generate-link-config"
    :disabled="disabled"
    @submit.prevent
  >
    <el-form-item v-if="showCustomKey" label="自定义短链 Key（可选）" prop="customKey">
      <el-input v-model="generateLinkFormData.customKey" placeholder="留空将自动生成 6 位短链 Key">
        <template #suffix>
          <span class="zf-link-share-form__field-actions">
            <button type="button" class="link" :disabled="disabled" @click="regenerateCustomKey">
              随机生成
            </button>
            <i aria-hidden="true" />
            <button
              type="button"
              class="link"
              :disabled="disabled || !generateLinkFormData.customKey"
              @click="copyCustomKey"
            >
              复制
            </button>
          </span>
        </template>
      </el-input>
    </el-form-item>

    <el-form-item label="有效期" prop="expireTime">
      <ExpiryOptionGroup
        :options="expireOptionList"
        :model-value="generateLinkFormData.expireTime"
        group-label="短链有效期选项"
        :show-manage="showExpireSettings"
        :disabled="disabled"
        @select="selectExpireTime"
        @manage="emit('manageExpireOptions')"
      />
    </el-form-item>
  </el-form>
</template>

<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'
import { useDebounceFn } from '@vueuse/core'
import { validateShortLinkCustomKeyReq } from '~/api/home/home'
import useFileLink from '~/composables/file/useFileLink'
import { copyToClipboard } from '~/utils'
import { getErrorMessage } from '~/utils/http-error'
import ExpiryOptionGroup from './ExpiryOptionGroup.vue'
import type { ExpireTimeItem } from '~/types/generate-link'

interface LinkConfigFormModel {
  expireTime: number | null
  customKey: string
}

const props = defineProps<{
  expireTimes: ExpireTimeItem[]
  showCustomKey: boolean
  showExpireSettings: boolean
  disabled: boolean
}>()
const emit = defineEmits<{
  manageExpireOptions: []
}>()

const { generateLinkFormData } = useFileLink()
const formRef = ref<FormInstance>()

const timeUnits: Record<string, string> = {
  s: '秒',
  m: '分',
  h: '时',
  d: '天',
  w: '周',
  M: '月',
  y: '年',
  forever: '永久',
}

const formatExpireLabel = (item: ExpireTimeItem) => {
  const unit = String(item.unit || '')
  return unit === 'forever'
    ? timeUnits.forever
    : `${String(item.value ?? '')} ${timeUnits[unit] || unit}`.trim()
}

const expireOptionList = computed(() =>
  props.expireTimes.map((item) => ({ value: item.seconds, label: formatExpireLabel(item) }))
)

const remoteValidateCustomKey = useDebounceFn((value: string) => {
  return validateShortLinkCustomKeyReq({ customKey: value })
}, 300)

const formRules: FormRules<LinkConfigFormModel> = {
  customKey: [
    {
      validator: (_rule, value: string, callback) => {
        const trimmed = (value || '').trim()
        generateLinkFormData.customKey = trimmed
        if (!trimmed) {
          callback()
          return
        }
        if (!/^[a-zA-Z0-9_-]{3,8}$/.test(trimmed)) {
          callback(new Error('短链 Key 应为 3-8 位字母、数字、下划线或短横线'))
          return
        }
        void remoteValidateCustomKey(trimmed)
          .then(() => callback())
          .catch((error: unknown) => callback(new Error(getErrorMessage(error, '校验失败'))))
      },
      trigger: ['change', 'blur'],
    },
  ],
  expireTime: [
    {
      validator: (_rule, value: number | null, callback) => {
        if (value === null || value === undefined) {
          callback(new Error('请选择有效期'))
          return
        }
        callback()
      },
      trigger: ['change', 'blur'],
    },
  ],
}

const randomKey = (length = 6) => {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

const regenerateCustomKey = () => {
  generateLinkFormData.customKey = randomKey()
  void formRef.value?.validateField('customKey')
}

const copyCustomKey = () => {
  if (!generateLinkFormData.customKey) return
  void copyToClipboard(generateLinkFormData.customKey, '短链 Key 已复制')
}

const selectExpireTime = (seconds: number) => {
  generateLinkFormData.expireTime = seconds
  void formRef.value?.validateField('expireTime')
}

const validate = async () => {
  if (!formRef.value) return false
  return formRef.value.validate().catch(() => false)
}

const clearValidate = () => {
  formRef.value?.clearValidate()
}

watch(
  () => props.disabled,
  (disabled) => {
    if (!disabled) nextTick(clearValidate)
  }
)

defineExpose({ validate, clearValidate })
</script>

<style scoped lang="scss">
@use '../../link-share-form.scss';

.zf-generate-link-config {
  margin-top: 10px;
  gap: 20px;
}
</style>
