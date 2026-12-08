<template>
  <button
    type="button"
    class="zf-permission-summary"
    :aria-label="ariaLabel"
    @click.stop="emit('edit')"
  >
    <span v-if="pendingCount > 0" class="zf-permission-summary__chip tabular-nums">
      {{ pendingCount }} 项
    </span>
    <span v-else-if="names.length === 0" class="zf-permission-count zf-permission-count--empty">
      未授权
    </span>
    <template v-else>
      <el-popover placement="left" :width="300" trigger="hover" :show-after="200">
        <template #reference>
          <span class="zf-permission-summary__chips">
            <span v-for="name in shownNames" :key="name" class="zf-permission-summary__chip">
              {{ name }}
            </span>
            <span v-if="hiddenCount > 0" class="zf-permission-summary__chip tabular-nums">
              +{{ hiddenCount }}
            </span>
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
    </template>
    <span class="zf-permission-summary__edit">编辑</span>
  </button>
</template>

<script setup lang="ts">
import type { PermissionGroup } from '~/types/admin/permission-group'
import { groupPermissions } from '~/utils/permission-group'

const props = withDefaults(
  defineProps<{
    permissions?: string[] | null
    permissionGroups: PermissionGroup[]
    targetName: string
    max?: number
  }>(),
  { permissions: () => [], max: 2 }
)

const emit = defineEmits<{
  edit: []
}>()

const groupedPermissions = computed(() =>
  groupPermissions(props.permissionGroups, props.permissions)
)

const names = computed(() => groupedPermissions.value.flatMap((group) => group.names))
const shownNames = computed(() => names.value.slice(0, props.max))
const hiddenCount = computed(() => Math.max(names.value.length - props.max, 0))
const pendingCount = computed(() =>
  props.permissionGroups.length === 0 ? (props.permissions || []).length : 0
)
const ariaLabel = computed(() => {
  let current = names.value.join('、') || '未授权'
  if (pendingCount.value > 0) current = `${pendingCount.value} 项`
  return `编辑 ${props.targetName} 的权限，当前：${current}`
})
</script>

<style scoped>
.zf-permission-summary {
  @apply -mx-1.5 -my-1 inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded-zf-md px-1.5 py-1 transition-colors hover:bg-zf-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}

.zf-permission-summary__chips {
  @apply inline-flex min-w-0 flex-nowrap items-center gap-1 overflow-hidden;
}

.zf-permission-summary__chip {
  @apply inline-flex h-5 shrink-0 items-center whitespace-nowrap rounded-zf-sm border border-border-light bg-zf-tile px-1.5 text-xs text-secondary;
}

.zf-permission-summary__edit {
  @apply shrink-0 whitespace-nowrap text-sm text-zp;
}
</style>
