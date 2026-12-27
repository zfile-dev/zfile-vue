<template>
  <el-dropdown trigger="click" popper-class="zf-user-menu">
    <button
      type="button"
      class="zf-icon-btn h-10 w-9 hover:text-zp md:h-8 md:w-8"
      aria-label="用户菜单"
    >
      <i-lucide-circle-user-round class="h-6 w-6" aria-hidden="true" />
    </button>
    <template #dropdown>
      <el-dropdown-menu class="zf-user-menu__list">
        <div class="truncate px-2.5 py-2 text-center text-sm text-secondary">
          {{ displayName }}
        </div>
        <el-dropdown-item v-if="isAdmin" class="zf-menu-option" @click="emit('toAdmin')">
          <i-lucide-user-cog class="h-4 w-4 shrink-0" aria-hidden="true" />
          前往后台
        </el-dropdown-item>
        <ExtensionSlot v-if="!isAdmin" name="mcp.personal" />
        <template v-if="!ldapManaged">
          <el-dropdown-item
            v-if="passwordEnabled !== false && allowsLogin(loginPolicy, 'password')"
            class="zf-menu-option"
            @click="emit('updatePassword')"
          >
            <i-lucide-lock-keyhole class="h-4 w-4 shrink-0" aria-hidden="true" />
            修改密码
          </el-dropdown-item>
          <el-dropdown-item class="zf-menu-option" @click="emit('manageEmail')">
            <i-lucide-mail class="h-4 w-4 shrink-0" aria-hidden="true" />
            邮箱管理
          </el-dropdown-item>
          <el-dropdown-item
            v-if="passkeyEnabled && allowsLogin(loginPolicy, 'passkey')"
            class="zf-menu-option"
            @click="emit('managePasskey')"
          >
            <i-lucide-fingerprint class="h-4 w-4 shrink-0" aria-hidden="true" />
            我的 Passkey
          </el-dropdown-item>
          <el-dropdown-item class="zf-menu-option" @click="emit('manageSso')">
            <i-lucide-link class="h-4 w-4 shrink-0" aria-hidden="true" />
            OAuth2 / OIDC 账号
          </el-dropdown-item>
        </template>
        <el-dropdown-item
          v-if="twoFactorEnabled"
          class="zf-menu-option"
          @click="emit('manageTwoFactor')"
        >
          <i-lucide-shield-check class="h-4 w-4 shrink-0" aria-hidden="true" />
          双因素认证
        </el-dropdown-item>
        <el-dropdown-item class="zf-menu-option" @click="emit('logout')">
          <i-lucide-log-out class="h-4 w-4 shrink-0" aria-hidden="true" />
          注销
        </el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
</template>

<script setup lang="ts">
import ExtensionSlot from '~/components/common/ExtensionSlot.vue'
import { allowsLogin } from '~/utils/login-policy'
const props = defineProps<{
  passwordEnabled?: boolean
  loginPolicy?: string
  username?: string
  nickname?: string
  isAdmin: boolean
  ldapManaged: boolean
  passkeyEnabled: boolean
  twoFactorEnabled: boolean
}>()

const emit = defineEmits<{
  toAdmin: []
  updatePassword: []
  manageEmail: []
  managePasskey: []
  manageSso: []
  manageTwoFactor: []
  logout: []
}>()

const displayName = computed(() =>
  props.nickname ? `${props.username || ''} (${props.nickname})` : props.username || ''
)
</script>

<style scoped>
.zf-user-menu__list {
  @apply min-w-48 p-1.5;
}
</style>
