<template>
  <section class="space-y-2">
    <h4 class="text-sm font-medium text-primary">外部账号未绑定时</h4>
    <ZFilterSegment
      v-model="policy"
      block
      aria-label="外部账号未绑定时"
      :options="SSO_POLICY_OPTIONS"
    />
    <div v-if="description" class="text-xs leading-5 text-secondary" aria-live="polite">
      <template v-if="policy === 'JIT_CREATE'"
        >自动创建 ZFile 账号，使用<router-link
          class="link"
          to="/admin/user-edit/0"
          target="_blank"
          rel="noopener"
          >新用户默认权限</router-link
        >。</template
      >{{ description }}
      <p v-if="dingTalk && policy === 'JIT_CREATE'" class="text-warning">
        请先在钉钉应用中限制可登录的人员范围。
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import ZFilterSegment from '~/components/ZFilterSegment.vue'
import type { SsoUnboundPolicy } from '~/composables/admin/sso/types'
import { SSO_POLICY_OPTIONS } from '../ssoMeta'

defineProps<{ dingTalk: boolean }>()
const policy = defineModel<SsoUnboundPolicy>({ required: true })
const description = computed(
  () => SSO_POLICY_OPTIONS.find((option) => option.value === policy.value)?.description
)
</script>
