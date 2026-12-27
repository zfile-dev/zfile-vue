<template>
  <div
    ref="permissionPage"
    class="zf-storage-permission flex h-full flex-col"
    :class="{ 'zf-storage-permission--cards': cards, 'zf-storage-permission--compact': compact }"
  >
    <AdminSettingLayout
      show-save-button
      show-reset-button
      :save-loading="saving"
      :save-dirty="dirty"
      save-button-text="保存"
      @save="saveAction"
      @reset="resetRows"
    >
      <AdminPageHeader
        :title="`存储源权限分配 · ${storageSourceName || '加载中…'}`"
        back-to="/admin/storage-list"
      />

      <DefineUser v-slot="{ row }">
        <AdminUserCell :name="row.nickname || row.username" :strong="cards">
          <template #sub>@{{ row.username }}</template>
          <template #tags
            ><el-tag v-if="row.builtin" size="small" type="info" effect="plain"
              >内置</el-tag
            ></template
          >
        </AdminUserCell>
      </DefineUser>
      <DefineRoot v-slot="{ row }">
        <PermissionRootPathCell
          v-model="row.rootPath"
          :user-id="row.userId"
          @pick="openRowRootPathPicker(row)"
        />
      </DefineRoot>
      <DefineLimits v-slot="{ row }">
        <PermissionProxyLimitCell
          v-model:download-limit="row.proxyLimitSpeed"
          v-model:upload-limit="row.proxyUploadLimitSpeed"
          :authorized="proxyLimitAuthorized"
          :can-download="canConfigDownload"
          :can-upload="canConfigUpload"
          :storage-download-limit="storageProxyLimitSpeed"
          :storage-upload-limit="storageProxyUploadLimitSpeed"
          :target-name="row.nickname"
        />
      </DefineLimits>
      <AdminTablePageLayout :show-search="false" :show-pagination="false">
        <template #tools>
          <div class="zf-storage-permission__tools flex flex-wrap items-center gap-2">
            <el-dropdown trigger="click" :disabled="selectedRows.length === 0">
              <el-button type="primary" :disabled="selectedRows.length === 0">
                <i-heroicons-square-2-stack v-if="!cards" class="mr-1 h-4 w-4" />
                批量操作{{ !cards && selectedRows.length ? `（${selectedRows.length}）` : '' }}
                <i-heroicons-chevron-down-solid class="ml-1 inline w-3" />
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item @click="openBatchRootPathDialog"
                    >设置授予根目录</el-dropdown-item
                  >
                  <el-dropdown-item @click="openBatchPermissionDialog"
                    >设置权限列表</el-dropdown-item
                  >
                  <el-dropdown-item divided @click="batchSetEnable(true)"
                    >批量启用</el-dropdown-item
                  >
                  <el-dropdown-item @click="batchSetEnable(false)">批量停用</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>

            <PermissionTemplateApplyButton
              :templates="templates"
              :permission-groups="permissionGroups"
              :label="cards ? '套用模板' : '套用模板到选中项'"
              type="primary"
              plain
              :disabled="selectedRows.length === 0"
              @apply="applyTemplateToSelected"
            />

            <span v-if="!cards && selectedRows.length > 0" class="text-xs text-secondary">
              已选 {{ selectedRows.length }} 个用户
            </span>

            <div v-if="!cards" class="flex-1"></div>

            <el-button @click="openTemplateManager">
              <i-mdi-view-grid-outline class="mr-1" />
              {{ cards ? '管理模板' : '管理权限模板' }}
            </el-button>
          </div>
        </template>

        <AdminTableSkeleton
          v-if="initialLoading"
          :columns="tableSkeletonColumns"
          :rows="6"
          :header-height="57"
          :row-height="compact ? 89 : 63"
          :card="
            cards
              ? {
                  identity: 'avatar',
                  fields: isProEdition ? 3 : 2,
                  height: isProEdition ? 228 : 178,
                  trailing: 'switch',
                  separated: true,
                }
              : undefined
          "
        />
        <div v-else-if="cards" v-loading="loading">
          <ZEmptyState v-if="!rows.length" illustration="user" label="暂无用户" compact />
          <template v-else>
            <div class="mb-2 flex items-center justify-between text-xs text-secondary">
              <el-checkbox
                :model-value="selectedRows.length === rows.length"
                :indeterminate="selectedRows.length > 0 && selectedRows.length < rows.length"
                @change="selectedRows = $event ? [...rows] : []"
                >本页全选</el-checkbox
              >
              <span class="tabular-nums" aria-live="polite">{{
                selectedRows.length
                  ? '已选 ' + selectedRows.length + ' / ' + rows.length
                  : rows.length + ' 个账号'
              }}</span>
            </div>
            <div class="space-y-4">
              <article
                v-for="row in rows"
                :key="row.userId"
                class="overflow-hidden rounded-zf-lg border bg-surface shadow-zf-frame"
                :class="selectedIds.has(row.userId) ? 'border-zp' : 'border-zf-edge'"
              >
                <div class="flex items-center gap-2.5 border-b border-border-light px-3.5 py-3">
                  <el-checkbox
                    :aria-label="'选择 ' + row.username"
                    :model-value="selectedIds.has(row.userId)"
                    @change="toggleSelected(row)"
                  />
                  <div class="min-w-0 flex-1 text-sm"><PermissionUser :row="row" /></div>
                  <div class="flex shrink-0 items-center gap-2 text-xs text-secondary">
                    允许使用
                    <el-switch
                      v-model="row.enable"
                      :aria-label="'允许 ' + row.username + ' 使用存储源'"
                    />
                  </div>
                </div>
                <dl class="zf-storage-permission__fields">
                  <dt>根目录</dt>
                  <dd><PermissionRoot :row="row" /></dd>
                  <template v-if="isProEdition">
                    <dt>代理限速</dt>
                    <dd class="flex justify-end"><PermissionLimits :row="row" /></dd>
                  </template>
                  <dt>权限列表</dt>
                  <dd class="flex justify-end">
                    <button
                      type="button"
                      class="inline-flex min-h-9 items-center gap-1.5 rounded-zf-sm font-medium tabular-nums text-zp hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
                      :aria-label="'配置 ' + row.username + ' 的权限'"
                      @click="openRowPermissionDialog(row)"
                    >
                      {{ row.permissions.length }} 项权限
                      <i-heroicons-adjustments-horizontal class="size-4" aria-hidden="true" />
                    </button>
                  </dd>
                </dl>
              </article>
            </div>
          </template>
        </div>

        <el-table
          v-else
          ref="tableRef"
          v-loading="loading"
          :data="rows"
          size="default"
          :row-style="{ cursor: 'pointer' }"
          @selection-change="(val) => (selectedRows = val)"
          @row-click="onRowClick"
        >
          <el-table-column type="selection" :width="compact ? 38 : 46" />
          <el-table-column label="用户" :min-width="compact ? 132 : 180">
            <template #default="{ row }"><PermissionUser :row="row" /></template>
          </el-table-column>
          <el-table-column label="授予根目录" :min-width="compact ? 132 : 210">
            <template #default="{ row }"><PermissionRoot :row="row" /></template>
          </el-table-column>
          <el-table-column label="允许使用" :width="compact ? 94 : 110" align="center">
            <template #header>
              <div class="flex items-center justify-center gap-2">
                <span>允许使用</span>
                <el-tooltip content="批量启用 / 停用全部用户" placement="top">
                  <el-checkbox v-model="allowUseAll" aria-label="批量启用或停用全部用户" />
                </el-tooltip>
              </div>
            </template>
            <template #default="{ row }">
              <el-switch v-model="row.enable" size="small" />
            </template>
          </el-table-column>

          <el-table-column
            v-if="isProEdition"
            label="代理限速"
            :width="compact ? 176 : 212"
            align="center"
          >
            <template #header>
              <div class="flex items-center justify-center gap-1">
                <span>代理限速</span>
                <ProBadge tier="max" />
              </div>
            </template>
            <template #default="{ row }">
              <PermissionLimits :row="row" />
            </template>
          </el-table-column>

          <el-table-column label="权限列表" :width="compact ? 132 : 140" align="center">
            <template #default="{ row }">
              <PermissionCountCell
                :permissions="row.permissions"
                :permission-groups="permissionGroups"
                :target-name="row.nickname"
                @edit="openRowPermissionDialog(row)"
              />
            </template>
          </el-table-column>
        </el-table>
      </AdminTablePageLayout>

      <ZDialog
        v-model="showPermissionDialog"
        :form-data="editingPermissions"
        :title="permissionDialogTitle"
        size="lg"
        dialog-class="zf-dialog-max-w-95"
        append-to-body
      >
        <div class="max-h-[60vh] overflow-y-auto px-0.5" data-dialog-scroll>
          <PermissionSelector
            v-model="editingPermissions"
            :permission-groups="permissionGroups"
            :notices="permissionNotices"
          >
            <template #extra-buttons>
              <PermissionTemplateApplyButton
                :templates="templates"
                :permission-groups="permissionGroups"
                show-manage-entry
                @apply="fillFromTemplate"
                @manage="openTemplateManager"
              />
            </template>
          </PermissionSelector>
        </div>
        <template #footer="{ close }">
          <el-button @click="close">取消</el-button>
          <el-button type="primary" @click="confirmPermissionDialog">确认</el-button>
        </template>
      </ZDialog>

      <ZDialog
        v-model="showRootPathDialog"
        :auto-full-screen="false"
        :form-data="batchRootPath"
        :title="`批量设置授予根目录（${selectedRows.length} 个用户）`"
        size="xs"
        dialog-class="zf-dialog-max-w-95"
        append-to-body
        @opened="focusBatchRootPath"
      >
        <el-input
          ref="batchRootPathInputRef"
          v-model="batchRootPath"
          placeholder="请输入根目录，如 /team"
        >
          <template #prepend>根目录</template>
          <template #append>
            <el-button aria-label="选择批量授予根目录" @click="openBatchRootPathPicker">
              <i-heroicons-folder-open class="h-4 w-4" />
            </el-button>
          </template>
        </el-input>
        <div
          v-if="selectedRows.length > 0 && selectedRows.every((row) => row.userId === 0)"
          class="mt-3"
        >
          <div class="mb-2 text-xs text-secondary">点击变量追加到路径</div>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="option in rootPathVariableOptions"
              :key="option.name"
              type="button"
              class="rounded-zf-sm border border-border px-2 py-1 text-xs text-primary transition-colors hover:border-zp hover:bg-zf-hover"
              @click="batchRootPath = appendRootPathVariable(batchRootPath, option.name)"
            >
              {{ option.token }} · {{ option.label }}
            </button>
          </div>
        </div>
        <div class="mt-2 text-xs text-secondary">必须以 / 开头；将覆盖选中用户的授予根目录。</div>
        <template #footer="{ close }">
          <el-button @click="close">取消</el-button>
          <el-button type="primary" @click="applyBatchRootPath">确认</el-button>
        </template>
      </ZDialog>

      <StorageFolderBrowserDialog
        v-model="showRootPathPicker"
        title="选择授予根目录"
        :init-path="rootPathPickerInitialPath"
        :load-folders="loadRootPathFolders"
        @confirm="confirmRootPathPicker"
      />

      <PermissionTemplateManagerDialog
        v-model="showTemplateManager"
        :permission-groups="permissionGroups"
        @change="loadTemplates"
      />
    </AdminSettingLayout>
  </div>
</template>

<script setup lang="ts">
import { createReusableTemplate, useElementSize } from '@vueuse/core'
import ZEmptyState from '~/components/ZEmptyState.vue'
import { ElTableColumn as TableColumn } from 'element-plus'
import type { InputInstance } from 'element-plus'
import { useInputAutofocus } from '~/composables/useInputAutofocus'
import {
  appendRootPathVariable,
  canUseRootPathVariables,
  rootPathVariableOptions,
  validateRootPathTemplate,
} from '~/utils/user-root-path-template'
import AdminSettingLayout from '~/components/admin/shared/AdminSettingLayout.vue'
import AdminTablePageLayout from '~/components/admin/shared/AdminTablePageLayout.vue'
import AdminTableSkeleton from '~/components/admin/shared/AdminTableSkeleton.vue'
import type { AdminTableSkeletonColumn } from '~/types/admin/table-skeleton'
import type { PermissionGroup } from '~/types/admin/permission-group'
import type { StorageUserPermissionItem } from '~/types/admin/storage'
import PermissionSelector from '~/components/admin/permission/PermissionSelector.vue'
import PermissionRootPathCell from '~/components/admin/user/PermissionRootPathCell.vue'
import PermissionCountCell from '~/components/admin/user/PermissionCountCell.vue'
import ProBadge from '~/components/admin/shared/ProBadge.vue'
import PermissionProxyLimitCell from '~/components/admin/user/PermissionProxyLimitCell.vue'
import PermissionTemplateApplyButton from '~/components/admin/permission/PermissionTemplateApplyButton.vue'
import PermissionTemplateManagerDialog from '~/components/admin/permission/PermissionTemplateManagerDialog.vue'
import StorageFolderBrowserDialog from '~/components/admin/storage/StorageFolderBrowserDialog.vue'
import useSnapshotDirty from '~/composables/admin/useSnapshotDirty'
import useUnsavedChangesGuard from '~/composables/admin/useUnsavedChangesGuard'
import {
  usePermissionTemplate,
  type PermissionTemplate,
} from '~/composables/admin/usePermissionTemplate'
import {
  loadStorageUserPermissionReq,
  browseStorageUserPermissionPathReq,
  saveStorageUserPermissionReq,
} from '~/api/admin/admin-storage'
import { getPermissionSimpleGroupedListReq } from '~/api/admin/admin-permission'
import useSearchPermissionNotices from '~/composables/admin/useSearchPermissionNotices'

interface StoragePermissionRow {
  userId: number
  username: string
  nickname: string
  builtin: boolean
  rootPath: string
  enable: boolean
  proxyLimitSpeed: number | null
  proxyUploadLimitSpeed: number | null
  permissions: string[]
}

const permissionPage = useTemplateRef('permissionPage')
const { width } = useElementSize(permissionPage)
const cards = computed(() => width.value < 714)
const compact = computed(() => width.value < 910)
type RowSlot = { row: StoragePermissionRow }
const [DefineUser, PermissionUser] = createReusableTemplate<RowSlot>()
const [DefineRoot, PermissionRoot] = createReusableTemplate<RowSlot>()
const [DefineLimits, PermissionLimits] = createReusableTemplate<RowSlot>()

interface StoragePermissionTableInstance {
  clearSelection: () => void
  toggleRowSelection: (row: StoragePermissionRow, selected?: boolean) => void
}

const route = useRoute()
const router = useRouter()
const toast = useToast()
const storageId = String(route.params.storageId ?? route.query.storageId ?? '').trim()
const hasValidStorageId = /^\d+$/.test(storageId)

const { isProEdition, maxAuthorized: proxyLimitAuthorized } = useEdition()

const tableSkeletonColumns = computed<AdminTableSkeletonColumn[]>(() => [
  { width: compact.value ? 38 : 46, type: 'checkbox' },
  { minWidth: compact.value ? 132 : 180, type: 'avatar', lines: 2 },
  { minWidth: compact.value ? 132 : 210, type: 'input' },
  { width: compact.value ? 94 : 110, type: 'switch', align: 'center' },
  ...(isProEdition
    ? [{ width: compact.value ? 176 : 212, type: 'badge' as const, align: 'center' as const }]
    : []),
  { width: compact.value ? 132 : 140, type: 'badge', align: 'center' },
])

const loading = ref(false)
const initialLoading = ref(true)
const saving = ref(false)
const storageSourceName = ref('')
const storageSearchEnable = ref<boolean>()
const canConfigDownload = ref(false)
const canConfigUpload = ref(false)
const storageProxyLimitSpeed = ref<number | null>()
const storageProxyUploadLimitSpeed = ref<number | null>()

const permissionGroups = ref<PermissionGroup[]>([])
const permissionNotices = useSearchPermissionNotices(() => [
  {
    storageSourceId: storageId,
    storageSourceName: storageSourceName.value,
    storageSearchEnable: storageSearchEnable.value,
  },
])

const { templates, loadTemplates, resolveTemplate, guardTemplateApply } =
  usePermissionTemplate(permissionGroups)

const rows = ref<StoragePermissionRow[]>([])
const tableRef = ref<StoragePermissionTableInstance | null>(null)
const selectedRows = ref<StoragePermissionRow[]>([])

const selectedIds = computed(() => new Set(selectedRows.value.map((row) => row.userId)))
const toggleSelected = (row: StoragePermissionRow) => {
  if (selectedIds.value.has(row.userId)) {
    selectedRows.value = selectedRows.value.filter((item) => item.userId !== row.userId)
  } else {
    selectedRows.value.push(row)
  }
}
watch(
  tableRef,
  (table) => {
    if (!table) return
    for (const row of selectedRows.value) table.toggleRowSelection(row, true)
  },
  { flush: 'post' }
)

const { dirty, markSaved, getSaved } = useSnapshotDirty(() => rows.value)
useUnsavedChangesGuard(dirty, { saving: saving, loading, save: () => saveAction() })
const resetRows = () => {
  rows.value = getSaved() ?? []
  selectedRows.value = []
  tableRef.value?.clearSelection?.()
  toast.success('已恢复为保存前状态')
}

const allowUseAll = computed({
  get: () => rows.value.length > 0 && rows.value.every((r) => r.enable),
  set: (val: boolean) => rows.value.forEach((r) => (r.enable = val)),
})

const onRowClick = (
  row: StoragePermissionRow,
  column: { type?: string } | null | undefined,
  event?: MouseEvent
) => {
  if (!column || column.type === 'selection') return
  if (
    event?.target instanceof Element &&
    event.target.closest('.el-input, .el-switch, .el-input-number, [data-permission-limit-trigger]')
  ) {
    return
  }
  tableRef.value?.toggleRowSelection(row)
}

const loadPermissionGroups = () => {
  return getPermissionSimpleGroupedListReq().then((res) => {
    permissionGroups.value = res.data || []
  })
}

const loadData = () => {
  loading.value = true
  return loadStorageUserPermissionReq(storageId)
    .then((res) => {
      const data = res.data || {}
      storageSourceName.value = data.storageSourceName || ''
      storageSearchEnable.value = data.searchEnable
      canConfigDownload.value = data.proxyDownloadLimitConfigurable === true
      canConfigUpload.value = data.proxyUploadLimitConfigurable === true
      storageProxyLimitSpeed.value = data.storageProxyLimitSpeed
      storageProxyUploadLimitSpeed.value = data.storageProxyUploadLimitSpeed
      rows.value = (data.userPermissionList || []).map((item: StorageUserPermissionItem) => ({
        userId: item.userId,
        username: item.username,
        nickname: item.nickname ?? '',
        builtin: item.builtin === true,
        rootPath: item.rootPath || '/',
        enable: item.enable === true,
        proxyLimitSpeed: item.proxyLimitSpeed ?? null,
        proxyUploadLimitSpeed: item.proxyUploadLimitSpeed ?? null,
        permissions: item.permissions || [],
      }))
      selectedRows.value = []
      markSaved()
    })
    .finally(() => {
      loading.value = false
      initialLoading.value = false
    })
}

onMounted(() => {
  if (!hasValidStorageId) {
    initialLoading.value = false
    toast.warning('未指定有效的存储源，已返回存储源列表')
    void router.replace('/admin/storage-list')
    return
  }
  loadPermissionGroups()
  loadData()
  loadTemplates()
})

const saveAction = () => {
  const saved = new Map(getSaved()?.map((row) => [row.userId, JSON.stringify(row)]))
  const changed = rows.value.filter((row) => JSON.stringify(row) !== saved.get(row.userId))
  if (!changed.length) return
  for (const row of changed) {
    const error = validateRootPathTemplate(
      row.rootPath,
      row.username,
      canUseRootPathVariables(row.userId)
    )
    if (error) {
      toast.error(`用户「${row.nickname}」：${error}`)
      return
    }
  }
  return submitPermissions(changed)
}

const submitPermissions = (changed: StoragePermissionRow[]) => {
  const payload = {
    storageSourceId: storageId,
    userPermissionList: changed.map((r) => ({
      userId: r.userId,
      rootPath: r.rootPath,
      enable: r.enable,
      proxyLimitSpeed: r.proxyLimitSpeed,
      proxyUploadLimitSpeed: r.proxyUploadLimitSpeed,
      permissions: r.permissions,
    })),
  }
  saving.value = true
  return saveStorageUserPermissionReq(storageId, payload)
    .then(() => {
      toast.success('保存成功')
      return loadData()
    })
    .finally(() => {
      saving.value = false
    })
}

const showPermissionDialog = ref(false)
const editingPermissions = ref<string[]>([])
const editingRow = ref<StoragePermissionRow | null>(null)
const permissionDialogTitle = computed(() =>
  editingRow.value
    ? `设置权限 · ${editingRow.value.nickname}`
    : `批量设置权限（${selectedRows.value.length} 个用户）`
)

const openRowPermissionDialog = (row: StoragePermissionRow) => {
  editingRow.value = row
  editingPermissions.value = [...(row.permissions || [])]
  showPermissionDialog.value = true
}
const openBatchPermissionDialog = () => {
  editingRow.value = null
  editingPermissions.value = []
  showPermissionDialog.value = true
}
const confirmPermissionDialog = () => {
  if (editingRow.value) {
    editingRow.value.permissions = [...editingPermissions.value]
  } else {
    selectedRows.value.forEach((row) => (row.permissions = [...editingPermissions.value]))
  }
  showPermissionDialog.value = false
}

const fillFromTemplate = (tpl: PermissionTemplate) => {
  guardTemplateApply(tpl, editingPermissions.value.length > 0 ? '当前勾选的权限' : null, () => {
    editingPermissions.value = resolveTemplate(tpl)
    toast.success(`已套用模板「${tpl.name}」`)
  })
}

const batchRootPathInputRef = ref<InputInstance>()
const focusBatchRootPath = useInputAutofocus(
  () => batchRootPathInputRef.value,
  () => showRootPathDialog.value
)

const showRootPathDialog = ref(false)
const batchRootPath = ref('/')
const openBatchRootPathDialog = () => {
  batchRootPath.value = '/'
  showRootPathDialog.value = true
}
const applyBatchRootPath = () => {
  if (!batchRootPath.value || !batchRootPath.value.startsWith('/')) {
    toast.error('根目录必须以 / 开头')
    return
  }
  selectedRows.value.forEach((r) => (r.rootPath = batchRootPath.value))
  toast.success(`已为 ${selectedRows.value.length} 个用户设置根目录`)
  showRootPathDialog.value = false
}

const showRootPathPicker = ref(false)
const rootPathPickerRow = ref<StoragePermissionRow | null>(null)
const rootPathPickerInitialPath = computed(() =>
  (rootPathPickerRow.value ? rootPathPickerRow.value.rootPath : batchRootPath.value).includes('${')
    ? '/'
    : rootPathPickerRow.value
      ? rootPathPickerRow.value.rootPath
      : batchRootPath.value
)
const openRowRootPathPicker = (row: StoragePermissionRow) => {
  rootPathPickerRow.value = row
  showRootPathPicker.value = true
}
const openBatchRootPathPicker = () => {
  rootPathPickerRow.value = null
  showRootPathPicker.value = true
}
const loadRootPathFolders = async (path: string) => {
  const res = await browseStorageUserPermissionPathReq(storageId, path)
  return res.data || []
}
const confirmRootPathPicker = (path: string) => {
  if (rootPathPickerRow.value) {
    rootPathPickerRow.value.rootPath = path
  } else {
    batchRootPath.value = path
  }
}

const batchSetEnable = (val: boolean) => {
  if (selectedRows.value.length === 0) return
  selectedRows.value.forEach((r) => (r.enable = val))
  toast.success(`已${val ? '启用' : '停用'} ${selectedRows.value.length} 个用户`)
}

const applyTemplateToSelected = (tpl: PermissionTemplate) => {
  if (selectedRows.value.length === 0) return
  const hasConfigured = selectedRows.value.some((row) => (row.permissions || []).length > 0)
  guardTemplateApply(tpl, hasConfigured ? '选中用户已配置的权限' : null, () => {
    const perms = resolveTemplate(tpl)
    selectedRows.value.forEach((r) => (r.permissions = [...perms]))
    toast.success(`已对 ${selectedRows.value.length} 个用户套用模板「${tpl.name}」`)
  })
}

const showTemplateManager = ref(false)
const openTemplateManager = () => {
  showTemplateManager.value = true
}

const ElTableColumn = TableColumn<StoragePermissionRow>
</script>

<style scoped>
.zf-storage-permission--cards :deep(.zf-admin-table-page__frame) {
  @apply overflow-visible rounded-none border-0 bg-transparent shadow-none;
}
.zf-storage-permission--cards .zf-storage-permission__tools {
  @apply grid grid-cols-3 gap-1.5;
}
.zf-storage-permission--cards .zf-storage-permission__tools :deep(.el-button) {
  @apply m-0 h-10 w-full min-w-0 px-0 text-[13px];
}
.zf-storage-permission--cards
  .zf-storage-permission__tools
  :deep(.el-dropdown:nth-child(2) .el-button svg:first-child) {
  @apply hidden;
}
.zf-storage-permission__fields {
  @apply grid grid-cols-[3.75rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2.5 px-3.5 pb-2.5 pt-3.5 text-[13px];
}
.zf-storage-permission__fields dt {
  @apply text-secondary;
}
.zf-storage-permission__fields dd {
  @apply min-w-0;
}
.zf-storage-permission__fields :deep(.el-input__wrapper) {
  @apply min-h-9 px-2.5 text-[13px];
}
.zf-storage-permission--compact :deep(.zf-permission-count) {
  @apply px-1;
}
.zf-storage-permission--compact :deep(.el-table .cell) {
  @apply px-1.5;
}
.zf-storage-permission :deep(.zf-permission-limit-trigger) {
  @apply mx-0 inline-grid max-w-full auto-cols-fr grid-flow-col gap-1.5 px-0;
}
.zf-storage-permission :deep(.zf-permission-limit-pill) {
  @apply min-w-0 justify-center rounded-zf-sm px-1;
}
.zf-storage-permission :deep(.zf-permission-limit-trigger .zf-permission-limit-pill > span) {
  @apply whitespace-normal break-all tabular-nums;
}
.zf-storage-permission:not(.zf-storage-permission--cards)
  :deep(.zf-permission-limit-trigger:has(> span + span)) {
  @apply w-full;
}
.zf-storage-permission:not(.zf-storage-permission--cards)
  :deep(.zf-permission-limit-trigger > span:first-child:not(:only-child)) {
  @apply justify-self-end;
}
.zf-storage-permission:not(.zf-storage-permission--cards)
  :deep(.zf-permission-limit-trigger > span + span) {
  @apply justify-self-start;
}
.zf-storage-permission__fields :deep(.zf-permission-limit-trigger) {
  @apply min-h-9 w-[11.25rem];
}
.zf-storage-permission__fields :deep(.zf-permission-limit-pill) {
  @apply min-h-7;
}
.zf-storage-permission__fields :deep(.zf-permission-limit-pill:only-child) {
  @apply min-w-20 justify-self-end;
}
</style>

<route lang="yaml">
meta:
  layout: admin
  name: 存储源权限分配
</route>
