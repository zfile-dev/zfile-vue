<template>
  <el-collapse-item name="mapping" data-testid="sso-mapping-section">
    <template #title>
      <span class="flex w-full flex-wrap items-center justify-between gap-x-2">
        <span class="flex items-center gap-2 text-sm font-medium text-primary">
          <i-lucide-shuffle class="h-4 w-4 text-secondary" />用户信息映射
        </span>
        <span class="mr-2 text-xs font-normal text-secondary">{{
          creating ? '可在测试后调整' : `${fieldCount} 个字段`
        }}</span>
      </span>
    </template>
    <div class="pb-1 pt-2">
      <SsoMappingFields :model-value="item" />
    </div>
  </el-collapse-item>
</template>

<script setup lang="ts">
import type { SsoConfigItem } from '~/composables/admin/sso/types'
import { SSO_FIXED_SUBJECT, ssoMappingFields } from '../ssoMeta'
import SsoMappingFields from './SsoMappingFields.vue'

const props = defineProps<{ item: SsoConfigItem; creating?: boolean }>()
const fieldCount = computed(() => {
  const protocol = props.item.protocolType
  return ssoMappingFields(protocol).length + (SSO_FIXED_SUBJECT[protocol] ? 1 : 0)
})
</script>
