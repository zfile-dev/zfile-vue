<template>
  <ZDialog
    v-model="visible"
    show-full-btn
    :form-data="formData"
    append-to-body
    top="5vh"
    :size="target === 'row' && rows.length > 1 ? 'xl' : 'lg'"
    dialog-class="zf-user-permission-dialog-panel zf-dialog-max-w-95 zf-dialog-content-flex-col"
  >
    <template #header>
      <div class="flex min-w-0 items-center gap-3">
        <div v-if="target === 'batch'" class="flex shrink-0" aria-hidden="true">
          <span
            v-for="(row, index) in rows.slice(0, 4)"
            :key="row.storageSourceId"
            class="zf-user-permission-dialog__stack"
            :class="{ '-ml-2': index > 0 }"
          >
            <AdminStorageTypeIcon
              :type="row.storageSourceType?.key"
              :inactive="row.storageSourceEnable === false"
              :size="24"
            />
          </span>
        </div>
        <ZDialogHeader :title="dialogTitle">
          <template v-if="target === 'row'" #icon>
            <AdminStorageTypeIcon
              :type="activeRow?.storageSourceType?.key"
              :inactive="activeRow?.storageSourceEnable === false"
              :size="24"
            />
          </template>
          <template #subtitle>
            <template v-if="target === 'row'">
              {{ userName || '该用户' }} 在
              <span class="font-mono">{{ activeRow?.rootPath || '/' }}</span>
              下能做的操作
            </template>
            <template v-else>{{ dialogSubtitle }}</template>
          </template>
        </ZDialogHeader>
      </div>
    </template>

    <div
      class="zf-user-permission-dialog"
      :class="{ 'zf-user-permission-dialog--split': showSwitcher }"
    >
      <nav
        v-if="showSwitcher"
        class="zf-user-permission-dialog__nav"
        aria-label="切换存储源"
        data-dialog-scroll
      >
        <div class="zf-user-permission-dialog__nav-title">存储源</div>
        <button
          v-for="row in rows"
          :key="row.storageSourceId"
          type="button"
          class="zf-user-permission-dialog__nav-item"
          :class="{
            'zf-user-permission-dialog__nav-item--active': row.storageSourceId === activeId,
          }"
          :aria-current="row.storageSourceId === activeId ? 'true' : undefined"
          @click="activeId = row.storageSourceId"
        >
          <AdminStorageTypeIcon
            :type="row.storageSourceType?.key"
            :inactive="row.storageSourceEnable === false"
            :size="20"
          />
          <span class="min-w-0 flex-1">
            <AdminStorageLabel
              :name="row.storageSourceName"
              :inactive="row.storageSourceEnable === false"
            />
            <span class="block truncate text-xs font-normal text-secondary">
              {{ rowSummary(row) }}
            </span>
          </span>
          <template v-if="isRowDraftChanged(row.storageSourceId)">
            <span class="zf-user-permission-dialog__dot" aria-hidden="true"></span>
            <span class="sr-only">有改动</span>
          </template>
        </button>
      </nav>

      <el-select
        v-if="showSwitcher"
        v-model="activeId"
        class="zf-user-permission-dialog__mobile-switch"
        aria-label="切换存储源"
      >
        <template #label="{ label }">
          <span class="inline-flex max-w-full items-center gap-2">
            <AdminStorageTypeIcon
              :type="activeRow?.storageSourceType?.key"
              :inactive="activeRow?.storageSourceEnable === false"
            />
            <AdminStorageLabel :name="label" :inactive="activeRow?.storageSourceEnable === false" />
          </span>
        </template>
        <el-option
          v-for="row in rows"
          :key="row.storageSourceId"
          :label="row.storageSourceName"
          :value="row.storageSourceId"
        >
          <span class="flex items-center gap-2">
            <AdminStorageTypeIcon
              :type="row.storageSourceType?.key"
              :inactive="row.storageSourceEnable === false"
            />
            <AdminStorageLabel
              :name="row.storageSourceName"
              :inactive="row.storageSourceEnable === false"
            />
          </span>
        </el-option>
      </el-select>

      <div class="zf-user-permission-dialog__body" data-dialog-scroll>
        <div v-if="target === 'batch'" class="zf-user-permission-dialog__mode">
          <span class="shrink-0 text-sm font-medium text-primary">应用方式</span>
          <ZFilterSegment v-model="mode" :options="modeOptions" aria-label="应用方式" />
          <span class="text-xs text-secondary">{{ modeHint }}</span>
        </div>

        <PermissionSelector
          v-model="draft"
          :permission-groups="permissionGroups"
          :baseline="target === 'batch' ? null : baseline"
          :revoke="isRevoke"
          :notices="permissionNotices"
          detailed
          sticky-toolbar
        >
          <template #extra-buttons>
            <PermissionTemplateApplyButton
              :templates="templates"
              :permission-groups="permissionGroups"
              show-manage-entry
              @apply="applyTemplate"
              @manage="emit('manage-template')"
            />
            <el-button v-if="!isRevoke" @click="fillDefault">同默认权限</el-button>
            <el-button v-if="target !== 'batch' && hasChanges" @click="revertDraft">
              撤回改动
            </el-button>
            <span class="ml-auto whitespace-nowrap text-sm text-secondary">
              已勾选 <b class="tabular-nums text-primary">{{ draft.length }}</b> / {{ totalCount }}
            </span>
          </template>
        </PermissionSelector>
      </div>
    </div>

    <template #footer="{ close }">
      <div class="flex w-full flex-wrap items-center justify-end gap-2">
        <span class="zf-user-permission-dialog__diff" aria-live="polite">
          <template v-if="target === 'batch'">
            <template v-if="nothingPicked">还没有勾选权限</template>
            <template v-else>
              将为 <b class="tabular-nums">{{ rows.length }}</b> 个存储源{{ modeVerb }}
              <b class="tabular-nums">{{ draft.length }}</b> 项权限
            </template>
          </template>
          <template v-else>
            <span v-if="otherChangedCount > 0" class="mr-3">
              另有 <b class="tabular-nums">{{ otherChangedCount }}</b> 个存储源已改动
            </span>
            <template v-if="!hasChanges">
              {{ otherChangedCount > 0 ? '当前存储源未改动' : '未改动' }}
            </template>
            <template v-else>
              <span v-if="addedNames.length" class="mr-3">
                <span class="font-medium text-primary">新增 {{ addedNames.length }} 项</span>：{{
                  addedNames.join('、')
                }}
              </span>
              <span v-if="removedNames.length">
                <span class="font-medium text-primary">移除 {{ removedNames.length }} 项</span>：{{
                  removedNames.join('、')
                }}
              </span>
            </template>
          </template>
        </span>
        <el-button @click="close">取消</el-button>
        <el-button type="primary" :icon="CheckBadgeIcon" :disabled="nothingPicked" @click="confirm">
          {{ confirmText }}
        </el-button>
      </div>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import AdminStorageLabel from '~/components/admin/shared/AdminStorageLabel.vue'
import AdminStorageTypeIcon from '~/components/admin/shared/AdminStorageTypeIcon.vue'
import type { PermissionGroup } from '~/types/admin/permission-group'
import type { ZFilterSegmentOption } from '~/components/ZFilterSegment.vue'
import ZFilterSegment from '~/components/ZFilterSegment.vue'
import ZDialogHeader from '~/components/common/dialog/ZDialogHeader.vue'
import PermissionSelector from '~/components/admin/permission/PermissionSelector.vue'
import PermissionTemplateApplyButton from '~/components/admin/permission/PermissionTemplateApplyButton.vue'
import {
  usePermissionTemplate,
  type PermissionTemplate,
} from '~/composables/admin/usePermissionTemplate'
import type {
  PermissionApplyMode,
  PermissionDialogResult,
  PermissionDialogRow,
  PermissionDialogTarget,
} from '~/types/admin/user-edit'
import { collectDependents } from '~/utils/permission-group'
import { confirmActiveContentPermission } from '~/utils/active-content-permission'
import useSearchPermissionNotices from '~/composables/admin/useSearchPermissionNotices'
import CheckBadgeIcon from '~icons/heroicons/check-badge-solid'

const props = withDefaults(
  defineProps<{
    target: PermissionDialogTarget
    rows?: PermissionDialogRow[]
    activeStorageId?: number | null
    defaultPermissions?: string[]
    permissionGroups: PermissionGroup[]
    templates: PermissionTemplate[]
    userName?: string
  }>(),
  {
    rows: () => [],
    activeStorageId: null,
    defaultPermissions: () => [],
    userName: '',
  }
)

const emit = defineEmits<{
  confirm: [payload: PermissionDialogResult]
  'manage-template': []
}>()

const visible = defineModel<boolean>({ default: false })
const toast = useToast()

const singleDraft = ref<string[]>([])
const rowDrafts = ref<Record<number, string[]>>({})
const activeId = ref<number | null>(null)
const mode = ref<PermissionApplyMode>('replace')

const modeOptions: ZFilterSegmentOption[] = [
  { label: '覆盖为', value: 'replace' },
  { label: '追加', value: 'add' },
  { label: '移除', value: 'remove' },
]

const MODE_HINT: Record<PermissionApplyMode, string> = {
  replace: '所选存储源的权限替换成下面勾选的项',
  add: '保留原有权限，再加上勾选的项',
  remove: '从原有权限里去掉勾选的项',
}

const MODE_VERB: Record<PermissionApplyMode, string> = {
  replace: '覆盖为',
  add: '追加',
  remove: '移除',
}

const modeHint = computed(() => MODE_HINT[mode.value])
const modeVerb = computed(() => MODE_VERB[mode.value])

watch(visible, (open) => {
  if (!open) return
  mode.value = 'replace'
  singleDraft.value = []
  const drafts: Record<number, string[]> = {}
  props.rows.forEach((row) => (drafts[row.storageSourceId] = [...(row.permissions || [])]))
  rowDrafts.value = drafts
  activeId.value = props.activeStorageId ?? props.rows[0]?.storageSourceId ?? null
})

const nothingPicked = computed(
  () => props.target === 'batch' && mode.value !== 'replace' && singleDraft.value.length === 0
)

const isRevoke = computed(() => props.target === 'batch' && mode.value === 'remove')

watch(mode, (next, prev) => {
  if (next === 'remove' || prev === 'remove') singleDraft.value = []
})

const showSwitcher = computed(() => props.target === 'row' && props.rows.length > 1)
const activeRow = computed(() => props.rows.find((row) => row.storageSourceId === activeId.value))

const searchNotices = useSearchPermissionNotices(() => {
  if (props.target === 'batch') return props.rows
  return activeRow.value ? [activeRow.value] : []
})
const permissionNotices = computed(() => (isRevoke.value ? {} : searchNotices.value))

const draft = computed<string[]>({
  get: () => {
    if (props.target !== 'row') return singleDraft.value
    return activeId.value === null ? [] : (rowDrafts.value[activeId.value] ?? [])
  },
  set: (value) => {
    if (props.target !== 'row') {
      singleDraft.value = value
      return
    }
    if (activeId.value !== null) rowDrafts.value[activeId.value] = value
  },
})

const sortedCopy = (list: string[]) => [...list].sort()
const formData = computed(() => {
  if (props.target !== 'row') return sortedCopy(singleDraft.value)
  const drafts: Record<number, string[]> = {}
  Object.entries(rowDrafts.value).forEach(([id, list]) => (drafts[Number(id)] = sortedCopy(list)))
  return drafts
})

const baseline = computed(() =>
  props.target === 'row' ? (activeRow.value?.permissions ?? []) : []
)

const totalCount = computed(() =>
  props.permissionGroups.reduce((sum, group) => sum + group.permissions.length, 0)
)

const sameSet = (a: string[], b: string[]) =>
  a.length === b.length && a.every((value) => b.includes(value))

const isRowDraftChanged = (id: number) => {
  const row = props.rows.find((item) => item.storageSourceId === id)
  return !sameSet(rowDrafts.value[id] ?? [], row?.permissions ?? [])
}

const changedRowIds = computed(() =>
  props.target === 'row'
    ? props.rows.map((row) => row.storageSourceId).filter(isRowDraftChanged)
    : []
)

const otherChangedCount = computed(
  () => changedRowIds.value.filter((id) => id !== activeId.value).length
)

const rowSummary = (row: PermissionDialogRow) => {
  const count = (rowDrafts.value[row.storageSourceId] ?? []).length
  const parts = [count ? `${count} 项` : '未授权']
  if (row.enable === false) parts.push('未开放')
  return parts.join(' · ')
}

const dialogTitle = computed(() => {
  if (props.target === 'batch') return `批量设置 ${props.rows.length} 个存储源的权限`
  return `编辑权限 · ${activeRow.value?.storageSourceName ?? ''}`
})

const dialogSubtitle = computed(() => props.rows.map((row) => row.storageSourceName).join('、'))

const nameMap = computed(() => {
  const map: Record<string, string> = {}
  props.permissionGroups.forEach((group) =>
    group.permissions.forEach((perm) => (map[perm.value] = perm.name))
  )
  return map
})

const addedNames = computed(() =>
  draft.value
    .filter((value) => !baseline.value.includes(value))
    .map((value) => nameMap.value[value] || value)
)

const removedNames = computed(() =>
  baseline.value
    .filter((value) => !draft.value.includes(value))
    .map((value) => nameMap.value[value] || value)
)

const hasChanges = computed(() => addedNames.value.length > 0 || removedNames.value.length > 0)

const confirmText = computed(() => {
  if (props.target === 'batch') return `应用到 ${props.rows.length} 个存储源`
  if (changedRowIds.value.length > 1) return `确定（${changedRowIds.value.length} 个存储源）`
  return '确定'
})

const { resolveTemplate, guardTemplateApply, completeDeps, keepGrantablePro } =
  usePermissionTemplate(toRef(props, 'permissionGroups'))

const applyTemplate = (tpl: PermissionTemplate) => {
  if (isRevoke.value) {
    const known = tpl.permissions.filter((value) => value in nameMap.value)
    draft.value = [...collectDependents(props.permissionGroups, known)]
    toast.success(`已勾选模板「${tpl.name}」中的权限`)
    return
  }
  guardTemplateApply(tpl, draft.value.length > 0 ? '当前勾选的权限' : null, () => {
    draft.value = resolveTemplate(tpl)
    toast.success(`已套用模板「${tpl.name}」`)
  })
}

const fillDefault = async () => {
  const current = draft.value
  const { kept: perms, skipped } = keepGrantablePro(completeDeps(props.defaultPermissions), current)
  if (!(await confirmActiveContentPermission(perms, current))) return
  draft.value = perms
  if (skipped.length) {
    toast.warning(`未获得 Pro 授权，已跳过默认权限中的 Pro 权限：${skipped.join('、')}`)
  }
}

const revertDraft = () => {
  draft.value = [...baseline.value]
}

const confirm = () => {
  if (nothingPicked.value) return
  emit('confirm', {
    mode: mode.value,
    permissions: isRevoke.value
      ? [...collectDependents(props.permissionGroups, draft.value)]
      : [...draft.value],
    changes: changedRowIds.value.map((id) => ({
      storageSourceId: id,
      permissions: [...(rowDrafts.value[id] ?? [])],
    })),
  })
  visible.value = false
}
</script>

<style scoped>
.zf-user-permission-dialog--split {
  @apply flex flex-col gap-3 sm:grid sm:gap-5;
}

@screen sm {
  .zf-user-permission-dialog--split {
    grid-template-columns: 13rem minmax(0, 1fr);
  }
}

.zf-user-permission-dialog__nav {
  @apply hidden max-h-[62vh] overflow-y-auto border-r border-border-light pr-3 sm:block;
}

.zf-user-permission-dialog__nav-title {
  @apply px-2.5 pb-2 text-xs font-medium text-secondary;
}

.zf-user-permission-dialog__nav-item {
  @apply flex w-full items-center gap-2.5 rounded-zf-md px-2.5 py-2 text-left text-sm font-medium text-regular transition-colors hover:bg-zf-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}

.zf-user-permission-dialog__nav-item--active,
.zf-user-permission-dialog__nav-item--active:hover {
  @apply bg-zp/10 text-zp;
}

.zf-user-permission-dialog__mobile-switch {
  @apply w-full sm:hidden;
}

.zf-user-permission-dialog__dot {
  @apply h-1.5 w-1.5 shrink-0 rounded-full bg-zp;
}

.zf-user-permission-dialog__body {
  @apply max-h-[62vh] min-w-0 overflow-y-auto;
}

.zf-user-permission-dialog__mode {
  @apply mb-4 flex flex-wrap items-center gap-x-3 gap-y-2;
}

.zf-user-permission-dialog__diff {
  @apply mr-auto min-w-0 flex-1 truncate text-left text-sm text-secondary;
}

.zf-user-permission-dialog__stack {
  @apply inline-flex h-9 w-9 items-center justify-center rounded-zf-md border border-border-light bg-surface;
}

:global(.zf-user-permission-dialog-panel.zf-dialog--fullscreen .zf-user-permission-dialog__nav),
:global(.zf-user-permission-dialog-panel.zf-dialog--fullscreen .zf-user-permission-dialog__body) {
  max-height: none;
}

@screen sm {
  :global(.zf-user-permission-dialog-panel.zf-dialog--fullscreen .zf-user-permission-dialog) {
    @apply min-h-0 flex-1;
  }

  :global(.zf-user-permission-dialog-panel.zf-dialog--fullscreen .zf-user-permission-dialog__body) {
    @apply h-full;
  }
}
</style>
