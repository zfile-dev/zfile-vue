<template>
  <el-dropdown trigger="click" :disabled="disabled">
    <el-button :type="type" :plain="plain" :size="size" :disabled="disabled">
      <i-mdi-lightning-bolt class="mr-1" />
      {{ label }}
      <i-heroicons-chevron-down-solid class="ml-1 inline w-3" />
    </el-button>
    <template #dropdown>
      <el-dropdown-menu>
        <el-dropdown-item
          v-for="tpl in templates"
          :key="tpl.id ?? undefined"
          @click="emit('apply', tpl)"
        >
          <span class="zf-template-menu-item__body">
            <span class="zf-template-menu-item__name">
              <span class="truncate">{{ tpl.name }}</span>
              <span class="shrink-0 text-xs font-normal tabular-nums text-secondary">
                {{ (tpl.permissions || []).length }} 项
              </span>
            </span>
            <span class="zf-template-menu-item__perms">
              {{ templateNames(tpl) || '不含任何权限' }}
            </span>
          </span>
        </el-dropdown-item>
        <el-dropdown-item v-if="templates.length === 0" disabled>暂无模板</el-dropdown-item>
        <el-dropdown-item v-if="showManageEntry" divided @click="emit('manage')">
          <i-mdi-view-grid-outline class="mr-1 inline w-4" />
          管理权限模板
        </el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import type { ButtonType, ComponentSize } from 'element-plus'
import type { PermissionTemplate } from '~/composables/admin/usePermissionTemplate'
import type { PermissionGroup } from '~/types/admin/permission-group'
import { groupPermissions } from '~/utils/permission-group'

const props = defineProps({
  templates: { type: Array as PropType<PermissionTemplate[]>, default: () => [] },
  label: { type: String, default: '套用模板' },
  type: { type: String as PropType<ButtonType>, default: '' },
  disabled: { type: Boolean, default: false },
  plain: { type: Boolean, default: false },
  size: { type: String as PropType<ComponentSize | undefined>, default: undefined },
  showManageEntry: { type: Boolean, default: false },
  permissionGroups: { type: Array as PropType<PermissionGroup[]>, default: () => [] },
})
const emit = defineEmits(['apply', 'manage'])

const templateNames = (tpl: PermissionTemplate) =>
  groupPermissions(props.permissionGroups, tpl.permissions)
    .flatMap((group) => group.names)
    .join('、')
</script>

<style scoped>
.zf-template-menu-item__body {
  @apply flex w-[17rem] min-w-0 flex-col gap-0.5 py-1.5 leading-normal;
}

.zf-template-menu-item__name {
  @apply flex items-center justify-between gap-3 text-sm font-medium text-primary;
}

.zf-template-menu-item__perms {
  @apply truncate text-xs text-secondary;
}
</style>
