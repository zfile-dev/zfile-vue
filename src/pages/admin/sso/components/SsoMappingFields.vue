<template>
  <div class="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
    <el-form-item v-if="fixedSubject" label="账号唯一 ID">
      <el-input :model-value="fixedSubject.path" class="font-mono" readonly />
      <div class="el-form-item-tips">{{ fixedSubject.tip }}</div>
    </el-form-item>
    <el-form-item
      v-for="field in fields"
      :key="field.key"
      :label="field.label"
      :prop="field.optional ? undefined : field.key"
    >
      <el-input
        v-model="model[field.key]"
        class="font-mono"
        :placeholder="field.optional ? '选填，留空则使用默认头像' : ''"
      />
      <div v-if="field.key === 'subjectField'" class="el-form-item-tips">
        必须稳定且不会被重新分配，不能用邮箱、用户名或昵称。
      </div>
    </el-form-item>
  </div>
</template>

<script setup lang="ts">
import type { SsoConfigItem } from '~/composables/admin/sso/types'
import { SSO_FIXED_SUBJECT, ssoMappingFields } from '../ssoMeta'

const model = defineModel<SsoConfigItem>({ required: true })

const fields = computed(() => ssoMappingFields(model.value.protocolType))
const fixedSubject = computed(() => SSO_FIXED_SUBJECT[model.value.protocolType] || null)
</script>
