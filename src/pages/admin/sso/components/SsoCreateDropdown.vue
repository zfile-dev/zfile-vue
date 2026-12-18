<template>
  <el-dropdown
    trigger="click"
    placement="bottom-end"
    @command="(provider: string) => emit('select', provider)"
  >
    <el-button type="primary" :icon="PlusIcon" data-testid="sso-create-menu">
      新增登录方式
      <ChevronDownIcon class="ml-1 h-4 w-4" aria-hidden="true" />
    </el-button>
    <template #dropdown>
      <el-dropdown-menu class="sso-create-menu">
        <div class="px-3 pb-1 pt-2 text-xs text-secondary">常用服务商</div>
        <el-dropdown-item
          v-for="template in templates"
          :key="template.provider"
          :command="template.provider"
          :disabled="template.configured"
          :data-testid="`sso-create-menu-${template.provider}`"
        >
          <span class="flex w-60 items-center gap-2.5">
            <SsoProviderIcon :icon="template.icon" :size="16" />
            <span class="min-w-0 flex-1 truncate">{{ template.name }}</span>
            <span class="text-xs text-placeholder">
              {{ template.configured ? '已添加' : template.protocolLabel }}
            </span>
          </span>
        </el-dropdown-item>
        <el-dropdown-item divided command="custom" data-testid="sso-create-menu-custom">
          <span class="flex items-center gap-2.5">
            <KeyIcon class="h-4 w-4 text-placeholder" aria-hidden="true" />
            自定义 OIDC / OAuth2
          </span>
        </el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
</template>

<script setup lang="ts">
import SsoProviderIcon from './SsoProviderIcon.vue'
import type { SsoTemplateOption } from '../types'
import ChevronDownIcon from '~icons/heroicons/chevron-down'
import KeyIcon from '~icons/heroicons/key'
import PlusIcon from '~icons/heroicons/plus'

defineProps<{
  templates: SsoTemplateOption[]
}>()

const emit = defineEmits<{
  (_e: 'select', _provider: string): void
}>()
</script>
