<template>
  <div class="inline-flex items-center gap-1.5" @click.stop>
    <el-tooltip v-if="count === 0" content="暂未配置权限，点击右侧按钮设置" placement="top">
      <span class="zf-permission-count zf-permission-count--empty cursor-help">0 项权限</span>
    </el-tooltip>
    <el-popover v-else placement="left" :width="300" trigger="hover">
      <template #reference>
        <span
          class="zf-permission-count cursor-help transition-colors hover:border-zp hover:text-zp"
        >
          {{ count }} 项权限
        </span>
      </template>
      <div class="max-h-80 space-y-2.5 overflow-y-auto">
        <div v-for="group in groupedPermissions" :key="group.category">
          <div class="mb-1 text-xs font-medium text-secondary">{{ group.label }}</div>
          <div class="flex flex-wrap gap-1">
            <el-tag v-for="name in group.names" :key="name" size="small">{{ name }}</el-tag>
          </div>
        </div>
      </div>
    </el-popover>
    <button
      type="button"
      class="zf-permission-edit"
      :aria-label="`配置 ${targetName} 的权限`"
      @click.stop="emit('edit')"
    >
      <i-heroicons-cog-6-tooth class="h-4 w-4" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { PermissionGroup } from '~/types/admin/permission-group'
import { groupPermissions } from '~/utils/permission-group'

const props = defineProps<{
  permissions?: string[] | null
  permissionGroups: PermissionGroup[]
  targetName: string
}>()

const emit = defineEmits<{
  edit: []
}>()

const count = computed(() => (props.permissions || []).length)

const groupedPermissions = computed(() =>
  groupPermissions(props.permissionGroups, props.permissions)
)
</script>
