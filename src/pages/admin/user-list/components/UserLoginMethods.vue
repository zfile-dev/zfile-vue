<template>
  <div class="flex flex-wrap items-center gap-1.5">
    <span v-if="user.ldapManaged" class="zf-login-method-chip">
      <i-heroicons-server-stack aria-hidden="true" />LDAP 托管
    </span>
    <template v-else>
      <span v-if="!methods.length" class="inline-flex items-center gap-1.5 text-xs text-secondary">
        <i-heroicons-adjustments-horizontal class="h-3.5 w-3.5" aria-hidden="true" />跟随系统
      </span>
      <span
        v-for="method in methods.slice(0, 2)"
        :key="method.key"
        class="zf-login-method-chip"
        :class="{ 'zf-login-method-chip--only': onlySso }"
        :title="method.label"
      >
        <i-heroicons-lock-closed v-if="onlySso" aria-hidden="true" />
        <i-heroicons-key v-else-if="method.key === 'password'" aria-hidden="true" />
        <i-heroicons-finger-print v-else-if="method.key === 'passkey'" aria-hidden="true" />
        <i-heroicons-envelope v-else-if="method.key === 'email'" aria-hidden="true" />
        <i-heroicons-building-office v-else aria-hidden="true" />
        <span class="truncate">{{ onlySso ? '仅限 ' + method.label : method.label }}</span>
      </span>
      <el-popover v-if="methods.length > 2" trigger="click" placement="bottom-start" :width="220">
        <template #reference>
          <button class="link text-xs" type="button" aria-label="查看全部允许的登录方式">
            +{{ methods.length - 2 }}
          </button>
        </template>
        <p class="mb-2 text-xs text-secondary">允许的登录方式</p>
        <ul class="max-h-60 space-y-1 overflow-auto">
          <li v-for="method in methods" :key="method.key" class="break-all text-sm">
            {{ method.label }}
          </li>
        </ul>
      </el-popover>
      <span
        v-if="user.availableLoginMethods?.length === 0"
        class="inline-flex w-full items-center gap-1 text-xs text-warning"
      >
        <i-heroicons-exclamation-triangle class="h-3.5 w-3.5" aria-hidden="true" />暂无可用登录方式
      </span>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { UserDetail } from '~/types/admin/user'
import { localLoginMethods } from '~/utils/login-policy'
const props = defineProps<{ user: UserDetail; appNames: Map<string, string> }>()
const methods = computed(() => {
  const policy = props.user.loginPolicy
  if (!policy || policy === 'inherit') return []
  return policy.split(',').map((key) => ({
    key,
    label:
      key === 'password'
        ? '密码'
        : (localLoginMethods.find((m) => m.value === key)?.label ??
          props.appNames.get(key) ??
          '单点登录 #' + key.slice(4)),
  }))
})
const onlySso = computed(
  () => methods.value.length === 1 && methods.value[0].key.startsWith('sso:')
)
</script>

<style scoped>
.zf-login-method-chip {
  @apply inline-flex h-6 min-w-0 max-w-full items-center gap-1 rounded-zf-md bg-zf-tile px-1.5 text-xs font-medium text-regular;
}
.zf-login-method-chip > svg {
  @apply h-3.5 w-3.5 shrink-0;
}
.zf-login-method-chip--only {
  @apply bg-zp/10 text-zp;
}
</style>
