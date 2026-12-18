<template>
  <div class="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
    <el-form-item v-if="fixedSubject" label="账号唯一 ID">
      <el-input :model-value="fixedSubject.path" class="font-mono" readonly />
      <div class="el-form-item-tips">{{ fixedSubject.tip }}</div>
    </el-form-item>
    <el-form-item v-for="field in fields" :key="field.key" :label="field.label" :prop="field.key">
      <el-input v-model="model[field.key]" class="font-mono" />
      <div
        v-if="model.protocolType === 'DINGTALK' && field.key === 'usernameField'"
        class="el-form-item-tips"
      >
        用手机号作登录名时，填 <code class="select-all">mobile</code>，并开通
        <code class="select-all">{{ DINGTALK_PERSONAL_PERMISSIONS.mobile }}</code
        >。
      </div>
      <div v-else-if="field.key === 'subjectField'" class="el-form-item-tips">
        必须稳定且不会被重新分配，不能用邮箱、用户名或昵称。
      </div>
    </el-form-item>
  </div>
</template>

<script setup lang="ts">
import type { SsoConfigItem } from '~/composables/admin/sso/types'
import { DINGTALK_PERSONAL_PERMISSIONS, SSO_FIXED_SUBJECT, ssoMappingFields } from '../ssoMeta'

const model = defineModel<SsoConfigItem>({ required: true })

const fields = computed(() => ssoMappingFields(model.value.protocolType))
const fixedSubject = computed(() => SSO_FIXED_SUBJECT[model.value.protocolType] || null)
</script>
