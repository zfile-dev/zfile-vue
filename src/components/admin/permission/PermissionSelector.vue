<template>
  <div class="w-full" :class="{ 'zf-permission-selector--pills': isPills }">
    <div
      class="zf-permission-selector__toolbar"
      :class="{ 'zf-permission-selector__toolbar--sticky': stickyToolbar }"
    >
      <el-button-group :size="isPills ? 'small' : undefined">
        <el-tooltip
          content="勾选全部常规权限，特殊权限需单独勾选"
          :disabled="revoke || !specialValues.length"
          placement="top"
        >
          <el-button @click="selectAll">
            <i-mdi-check-circle class="mr-1" />
            全选
          </el-button>
        </el-tooltip>
        <el-button @click="clearAll">
          <i-mdi-close-circle class="mr-1" />
          全不选
        </el-button>
        <el-button v-if="!revoke" @click="selectInverse">
          <i-mdi-shuffle-variant class="mr-1" />
          反选
        </el-button>
      </el-button-group>
      <slot name="extra-buttons" />
      <span v-if="isPills" class="zf-permission-selector__count">
        {{ countLabel }}
        <b class="tabular-nums">{{ selectedCount }}</b>
        / <span class="tabular-nums">{{ allPermissionValues.length }}</span>
      </span>
    </div>

    <div v-if="isPills" :key="selectionVersion" class="zf-permission-pills">
      <div
        v-for="group in permissionGroups"
        :key="group.category"
        class="zf-permission-pills__group"
      >
        <div class="zf-permission-pills__label">
          <el-checkbox
            :model-value="isGroupAllSelected(group)"
            :indeterminate="isGroupIndeterminate(group)"
            @change="(val) => toggleGroup(group, val)"
          >
            {{ group.label }}
          </el-checkbox>
          <span class="zf-permission-pills__meta tabular-nums">
            {{ groupSelectedCount(group) }} / {{ group.permissions.length }}
          </span>
          <span v-if="group.category === 'SECURITY'" class="zf-permission-pills__note">
            仅授予可信用户
          </span>
        </div>
        <div class="zf-permission-pills__items">
          <span
            v-for="perm in group.permissions"
            :key="perm.value"
            class="inline-flex items-center"
          >
            <el-tooltip :content="perm.tips" :disabled="!perm.tips" placement="top">
              <button
                type="button"
                role="checkbox"
                class="zf-permission-pill"
                :class="{
                  'zf-permission-pill--on': selected.includes(perm.value),
                  'zf-permission-pill--changed': isChanged(perm.value),
                }"
                :aria-checked="selected.includes(perm.value)"
                :disabled="isPickDisabled(perm)"
                @click="handlePermissionChange(perm, !selected.includes(perm.value))"
              >
                <i-heroicons-check-16-solid
                  v-if="selected.includes(perm.value)"
                  class="h-3.5 w-3.5"
                  aria-hidden="true"
                />
                {{ perm.name }}
                <ProBadge v-if="license.isProEdition && perm.pro" />
              </button>
            </el-tooltip>
            <PermissionNoticeTag v-if="notices[perm.value]" :notice="notices[perm.value]" />
            <el-tooltip
              v-if="hasMissingDeps(perm)"
              :content="`需要先勾选：${getMissingDepsNames(perm)}，点击补上`"
              placement="top"
            >
              <button
                type="button"
                class="zf-permission-matrix__fix"
                :aria-label="`补上 ${perm.name} 依赖的权限：${getMissingDepsNames(perm)}`"
                @click="fillMissingDeps(perm)"
              >
                <i-heroicons-exclamation-triangle-solid class="h-3.5 w-3.5" />
              </button>
            </el-tooltip>
          </span>
        </div>
      </div>
    </div>

    <div v-else :key="selectionVersion" class="zf-permission-matrix">
      <div
        v-for="group in permissionGroups"
        :key="group.category"
        class="permission-matrix-row flex-col sm:flex-row"
      >
        <div
          class="permission-matrix-label w-full border-b border-border-light sm:border-b-0"
          :class="detailed ? 'zf-permission-matrix__label--detailed sm:w-[156px]' : 'sm:w-[140px]'"
        >
          <div class="flex items-center">
            <el-checkbox
              :model-value="isGroupAllSelected(group)"
              :indeterminate="isGroupIndeterminate(group)"
              @change="(val) => toggleGroup(group, val)"
            >
              {{ group.label }}
            </el-checkbox>
            <el-tag v-if="group.category === 'SECURITY'" type="info" size="small" class="ml-1.5">
              敏感
            </el-tag>
          </div>
          <template v-if="detailed">
            <span class="zf-permission-matrix__count tabular-nums">
              {{ groupSelectedCount(group) }} / {{ group.permissions.length }}
            </span>
            <span v-if="group.category === 'SECURITY'" class="zf-permission-matrix__note">
              仅授予可信用户
            </span>
          </template>
        </div>

        <div class="permission-matrix-items">
          <div
            v-for="perm in group.permissions"
            :key="perm.value"
            class="permission-matrix-item"
            :class="{ 'zf-permission-matrix__item--changed': isChanged(perm.value) }"
          >
            <el-tooltip :content="perm.tips" :disabled="!perm.tips" placement="top">
              <el-checkbox
                :model-value="selected.includes(perm.value)"
                :disabled="isPickDisabled(perm)"
                @change="(val) => handlePermissionChange(perm, val)"
              >
                {{ perm.name }}
              </el-checkbox>
            </el-tooltip>

            <ProBadge v-if="license.isProEdition && perm.pro" />

            <PermissionNoticeTag v-if="notices[perm.value]" :notice="notices[perm.value]" />

            <el-tooltip
              v-if="hasMissingDeps(perm)"
              :content="`需要先勾选：${getMissingDepsNames(perm)}，点击补上`"
              placement="top"
            >
              <button
                type="button"
                class="zf-permission-matrix__fix"
                :aria-label="`补上 ${perm.name} 依赖的权限：${getMissingDepsNames(perm)}`"
                @click="fillMissingDeps(perm)"
              >
                <i-heroicons-exclamation-triangle-solid class="h-3.5 w-3.5" />
              </button>
            </el-tooltip>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import type { CheckboxValueType } from 'element-plus'
import { confirmActiveContentPermission } from '~/utils/active-content-permission'
import type {
  PermissionNotice,
  PermissionSelectorGroup,
  PermissionSelectorItem,
} from '~/types/permission-selector'
import ProBadge from '~/components/admin/shared/ProBadge.vue'
import PermissionNoticeTag from '~/components/admin/permission/PermissionNoticeTag.vue'
import { collectDependents, collectRequirements } from '~/utils/permission-group'

const toast = useToast()

const props = defineProps({
  modelValue: {
    type: Array as PropType<string[]>,
    default: () => [],
  },
  permissionGroups: {
    type: Array as PropType<PermissionSelectorGroup[]>,
    default: () => [],
  },
  baseline: {
    type: Array as PropType<string[] | null>,
    default: null,
  },
  detailed: {
    type: Boolean,
    default: false,
  },
  stickyToolbar: {
    type: Boolean,
    default: false,
  },
  variant: {
    type: String as PropType<'matrix' | 'pills'>,
    default: 'matrix',
  },
  countLabel: {
    type: String,
    default: '已勾选',
  },
  revoke: {
    type: Boolean,
    default: false,
  },
  notices: {
    type: Object as PropType<Record<string, PermissionNotice>>,
    default: () => ({}),
  },
})

const emit = defineEmits(['update:modelValue'])

const selected = computed(() => props.modelValue)
const isPills = computed(() => props.variant === 'pills')
const selectionVersion = ref(0)

const permissionMap = computed(() => {
  const map: Record<string, PermissionSelectorItem> = {}
  for (const group of props.permissionGroups) {
    for (const perm of group.permissions) {
      map[perm.value] = perm
    }
  }
  return map
})

const allPermissionValues = computed(() => {
  return props.permissionGroups.flatMap((g) => g.permissions.map((p) => p.value))
})

const specialValues = computed(() =>
  props.permissionGroups
    .filter((g) => g.category === 'SECURITY')
    .flatMap((g) => g.permissions.map((p) => p.value))
)

const regularValues = computed(() =>
  allPermissionValues.value.filter((v) => !specialValues.value.includes(v))
)

const selectedCount = computed(
  () => allPermissionValues.value.filter((v) => selected.value.includes(v)).length
)

// Pro 权限未授权锁定: 仅禁止新增勾选, 已选中的保留(取消/移除始终放行)。
const license = useEdition()
const isLocked = (perm: PermissionSelectorItem | undefined) =>
  !!perm?.pro && !license.proAuthorized.value
const isLockedValue = (value: string) => isLocked(permissionMap.value[value])
const isPickDisabled = (perm: PermissionSelectorItem) =>
  !props.revoke && isLocked(perm) && !selected.value.includes(perm.value)
const keepAllowed = (values: string[]) =>
  [...new Set(values)].filter(
    (v) => props.revoke || !isLockedValue(v) || selected.value.includes(v)
  )

const updateSelected = async (newList: string[]) => {
  if (!props.revoke && !(await confirmActiveContentPermission(newList, selected.value))) {
    selectionVersion.value++
    return false
  }
  emit('update:modelValue', newList)
  return true
}

const collectRemovalClosure = (seedValues: string[]) =>
  collectDependents(props.permissionGroups, seedValues)

const notifyCascade = (prefix: string, values: string[]) => {
  if (values.length === 0) return
  toast.info(`${prefix}：${values.map((v) => getPermissionName(v)).join('、')}`)
}

const revokeAdd = (seeds: string[]) => {
  const adding = collectDependents(props.permissionGroups, seeds)
  const cascaded = [...adding].filter((v) => !seeds.includes(v) && !selected.value.includes(v))
  updateSelected([...new Set([...selected.value, ...adding])])
  return cascaded
}

const revokeRemove = (seeds: string[]) => {
  const removing = collectRequirements(props.permissionGroups, seeds)
  const cascaded = [...removing].filter((v) => !seeds.includes(v) && selected.value.includes(v))
  updateSelected(selected.value.filter((v) => !removing.has(v)))
  return cascaded
}

const selectAll = () => {
  if (props.revoke) {
    updateSelected([...allPermissionValues.value])
    return
  }
  updateSelected(keepAllowed([...selected.value, ...regularValues.value]))
}

const clearAll = () => {
  updateSelected([])
}

const selectInverse = async () => {
  const keptSpecial = specialValues.value.filter((v) => selected.value.includes(v))
  const inverted = [
    ...regularValues.value.filter((v) => !selected.value.includes(v)),
    ...keptSpecial,
  ]
  const result = new Set(inverted)
  // 反选可能留下缺少前置权限的选项，需要重新补齐依赖。
  let changed = true
  while (changed) {
    changed = false
    for (const value of [...result]) {
      const perm = permissionMap.value[value]
      if (perm && perm.requires) {
        perm.requires.forEach((dep) => {
          if (!result.has(dep)) {
            result.add(dep)
            changed = true
          }
        })
      }
    }
  }
  const allowed = keepAllowed([...result])
  const added = allowed.filter((v) => !inverted.includes(v))
  if (!(await updateSelected(allowed))) return
  if (added.length > 0) {
    const names = added.map((v) => getPermissionName(v)).join('、')
    toast.info(`反选后已自动补齐依赖权限：${names}`)
  }
}

const groupSelectedCount = (group: PermissionSelectorGroup) =>
  group.permissions.filter((p) => selected.value.includes(p.value)).length

const isChanged = (value: string) =>
  !!props.baseline && props.baseline.includes(value) !== selected.value.includes(value)

const isGroupAllSelected = (group: PermissionSelectorGroup) => {
  return group.permissions.every((p) => selected.value.includes(p.value))
}

const isGroupIndeterminate = (group: PermissionSelectorGroup) => {
  const count = group.permissions.filter((p) => selected.value.includes(p.value)).length
  return count > 0 && count < group.permissions.length
}

const toggleGroup = (group: PermissionSelectorGroup, checked: CheckboxValueType) => {
  const groupValues = group.permissions.map((p) => p.value)
  if (props.revoke) {
    if (checked) notifyCascade('已一并勾选依赖这些权限的项', revokeAdd(groupValues))
    else notifyCascade('已一并取消它们依赖的权限', revokeRemove(groupValues))
    return
  }
  if (checked) {
    const toAdd = new Set(groupValues)
    groupValues.forEach((v) => {
      const perm = permissionMap.value[v]
      if (perm && perm.requires) {
        perm.requires.forEach((dep) => toAdd.add(dep))
      }
    })
    const result = [...selected.value]
    toAdd.forEach((v) => {
      if (!result.includes(v)) {
        result.push(v)
      }
    })
    updateSelected(keepAllowed(result))
  } else {
    const removing = collectRemovalClosure(groupValues)
    const cascaded = [...removing].filter(
      (v) => !groupValues.includes(v) && selected.value.includes(v)
    )
    updateSelected(selected.value.filter((v) => !removing.has(v)))
    if (cascaded.length > 0) {
      const names = cascaded.map((v) => getPermissionName(v)).join('、')
      toast.info(`已自动取消依赖此项的权限：${names}`)
    }
  }
}

const handlePermissionChange = async (perm: PermissionSelectorItem, checked: CheckboxValueType) => {
  if (props.revoke) {
    if (checked) notifyCascade('已一并勾选依赖此项的权限', revokeAdd([perm.value]))
    else notifyCascade('已一并取消此项依赖的权限', revokeRemove([perm.value]))
    return
  }
  if (checked && isLocked(perm)) return
  const result = [...selected.value]
  let addedDependencies: string[] = []
  if (checked) {
    if (perm.requires && perm.requires.length > 0) {
      const missingDeps = perm.requires.filter((dep) => !result.includes(dep))
      if (missingDeps.length > 0) {
        missingDeps.forEach((dep) => result.push(dep))
        addedDependencies = missingDeps
      }
    }
    if (!result.includes(perm.value)) {
      result.push(perm.value)
    }
  } else {
    const removing = collectRemovalClosure([perm.value])
    const cascaded = [...removing].filter((v) => v !== perm.value && selected.value.includes(v))
    if (cascaded.length > 0) {
      const names = cascaded.map((v) => getPermissionName(v)).join('、')
      toast.info(`已自动取消依赖此项的权限：${names}`)
    }
    updateSelected(selected.value.filter((v) => !removing.has(v)))
    return
  }
  if (!(await updateSelected(keepAllowed(result)))) return
  if (addedDependencies.length > 0) {
    const depNames = addedDependencies.map((dep) => getPermissionName(dep)).join('、')
    toast.info(`已自动添加依赖权限：${depNames}`)
  }
}

const getPermissionName = (value: string) => {
  const perm = permissionMap.value[value]
  return perm ? perm.name : value
}

const hasMissingDeps = (perm: PermissionSelectorItem) => {
  if (props.revoke) return false
  if (!selected.value.includes(perm.value)) return false
  if (!perm.requires || perm.requires.length === 0) return false
  return perm.requires.some((dep) => !selected.value.includes(dep))
}

const fillMissingDeps = async (perm: PermissionSelectorItem) => {
  const missing = (perm.requires || []).filter((dep) => !selected.value.includes(dep))
  if (missing.length === 0) return
  await updateSelected(keepAllowed([...selected.value, ...missing]))
}

const getMissingDepsNames = (perm: PermissionSelectorItem) => {
  if (!perm.requires) return ''
  return perm.requires
    .filter((dep) => !selected.value.includes(dep))
    .map((dep) => getPermissionName(dep))
    .join('、')
}

defineExpose({
  selectAll,
  clearAll,
  selectInverse,
})
</script>

<style scoped>
.zf-permission-matrix {
  @apply rounded-zf-md border border-border;
}

.permission-matrix-row {
  @apply flex border-b border-border-light last:border-b-0;
}

.permission-matrix-label {
  @apply flex shrink-0 items-center bg-zf-tile px-4 py-3;
}

.permission-matrix-items {
  @apply flex flex-1 flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3;
}

.zf-permission-matrix__label--detailed {
  @apply flex-col items-start justify-center gap-0.5;
}

.zf-permission-matrix__count {
  @apply pl-6 text-xs text-secondary;
}

.zf-permission-matrix__note {
  @apply pl-6 text-xs leading-4 text-warning;
}

.permission-matrix-item {
  @apply flex items-center rounded-full;
}

.zf-permission-matrix__item--changed {
  @apply -mx-2 bg-zp/10 px-2;
}

.zf-permission-matrix__fix {
  @apply ml-0.5 inline-flex shrink-0 cursor-pointer items-center rounded-zf-sm text-warning focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}

.zf-permission-matrix :deep(.el-checkbox__input.is-checked + .el-checkbox__label) {
  @apply text-regular;
}

.zf-permission-matrix
  .zf-permission-matrix__item--changed
  :deep(.el-checkbox__input + .el-checkbox__label) {
  @apply font-medium text-zp;
}

.zf-permission-selector__toolbar {
  @apply mb-4 flex flex-wrap items-center gap-2;
}

.zf-permission-selector__toolbar--sticky {
  @apply sticky top-0 z-[2] mb-3 bg-surface pb-3;
}

.zf-permission-selector__count {
  @apply ml-auto whitespace-nowrap text-[13px] text-secondary;
}

.zf-permission-selector__count b {
  @apply font-semibold text-primary;
}

.zf-permission-selector--pills .zf-permission-selector__toolbar {
  @apply mb-0 border-b border-zf-edge py-3;
}

.zf-permission-selector--pills .zf-permission-selector__toolbar--sticky {
  @apply mb-0 pb-3;
}

.zf-permission-pills__group {
  @apply grid grid-cols-1 items-start gap-2 py-3 sm:grid-cols-[112px_minmax(0,1fr)] sm:gap-3;
}

.zf-permission-pills__group + .zf-permission-pills__group {
  @apply border-t border-zf-edge;
}

.zf-permission-pills__label {
  @apply flex flex-col gap-0.5;
}

.zf-permission-pills__label :deep(.el-checkbox) {
  @apply h-6 font-medium;
}

.zf-permission-pills__label :deep(.el-checkbox__label) {
  @apply text-primary;
}

.zf-permission-pills__meta,
.zf-permission-pills__note {
  @apply pl-[22px] text-xs leading-4;
}

.zf-permission-pills__meta {
  @apply text-secondary;
}

.zf-permission-pills__note {
  @apply text-warning;
}

.zf-permission-pills__items {
  @apply flex flex-wrap gap-1.5 sm:pt-0.5;
}

.zf-permission-pill {
  @apply inline-flex h-6 cursor-pointer select-none items-center gap-1 whitespace-nowrap rounded-full border border-border-light bg-surface px-2.5 text-xs text-regular transition-colors hover:border-border focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-zp disabled:cursor-not-allowed disabled:opacity-50;
}

.zf-permission-pill--on {
  @apply border-zp/35 bg-zp/10 font-medium text-zp hover:border-zp/60;
}

.zf-permission-pill--changed {
  @apply ring-2 ring-zp/25;
}
</style>
