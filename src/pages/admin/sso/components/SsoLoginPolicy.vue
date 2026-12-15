<template>
  <section class="space-y-3">
    <h4 class="text-sm font-medium text-primary">新用户默认登录方式</h4>
    <LoginPolicyField v-model="policy" source :source-id="item.id" />
    <p v-if="hint" class="text-xs text-secondary">{{ hint }}</p>
  </section>
</template>
<script setup lang="ts">
import LoginPolicyField from '~/components/admin/user/LoginPolicyField.vue'
import useEdition from '~/composables/useEdition'
import type { SsoConfigItem } from '~/composables/admin/sso/types'
import { supportsDirectorySync } from '../ssoMeta'

const props = defineProps<{ item: Pick<SsoConfigItem, 'id' | 'protocolType' | 'unboundPolicy'> }>()
const policy = defineModel<string>('policy')
const { maxAuthorized } = useEdition()
const hint = computed(() => {
  const autoCreate = props.item.unboundPolicy === 'JIT_CREATE'
  if (maxAuthorized.value && supportsDirectorySync(props.item.protocolType)) {
    return autoCreate
      ? '适用于首次登录建号和新建同步任务，不影响已有账号和任务。'
      : '适用于新建同步任务，不影响已有账号和任务。'
  }
  return autoCreate ? '适用于首次登录建号，不影响已有账号。' : ''
})
</script>
