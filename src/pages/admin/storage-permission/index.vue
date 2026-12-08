<template>
  <div class="flex h-full flex-col">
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

      <AdminTablePageLayout :show-search="false" :show-pagination="false">
        <template #tools>
          <div class="flex flex-wrap items-center gap-2">
            <el-dropdown trigger="click" :disabled="selectedRows.length === 0">
              <el-button type="primary" :disabled="selectedRows.length === 0">
                <i-heroicons-square-2-stack class="mr-1 h-4 w-4" />
                批量操作{{ selectedRows.length ? `（${selectedRows.length}）` : '' }}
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
              label="套用模板到选中项"
              type="primary"
              plain
              :disabled="selectedRows.length === 0"
              @apply="applyTemplateToSelected"
            />

            <span v-if="selectedRows.length > 0" class="text-xs text-secondary">
              已选 {{ selectedRows.length }} 个用户
            </span>

            <div class="flex-1"></div>

            <el-button @click="openTemplateManager">
              <i-mdi-view-grid-outline class="mr-1" />
              管理权限模板
            </el-button>
          </div>
        </template>

        <AdminTableSkeleton v-if="initialLoading" :columns="tableSkeletonColumns" :rows="6" />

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
          <el-table-column type="selection" width="46" />
          <el-table-column label="用户" min-width="180">
            <template #default="{ row }">
              <AdminUserCell :name="row.nickname">
                <template #sub>@{{ row.username }}</template>
                <template #tags
                  ><el-tag v-if="row.builtin" size="small" type="info" effect="plain"
                    >内置</el-tag
                  ></template
                >
              </AdminUserCell>
            </template>
          </el-table-column>

          <el-table-column label="授予根目录" min-width="210">
            <template #default="{ row }">
              <PermissionRootPathCell
                v-model="row.rootPath"
                :user-id="row.userId"
                @pick="openRowRootPathPicker(row)"
              />
            </template>
          </el-table-column>

          <el-table-column label="允许使用" width="110" align="center">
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

          <el-table-column v-if="isProEdition" label="代理限速" width="200" align="center">
            <template #header>
              <div class="flex items-center justify-center gap-1">
                <span>代理限速</span>
                <ProBadge tier="max" />
              </div>
            </template>
            <template #default="{ row }">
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
            </template>
          </el-table-column>

          <el-table-column label="权限列表" width="140" align="center">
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
        top="5vh"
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

interface StoragePermissionTableInstance {
  clearSelection: () => void
  toggleRowSelection: (row: StoragePermissionRow) => void
}

const route = useRoute()
const router = useRouter()
const toast = useToast()
const storageId = String(route.params.storageId ?? route.query.storageId ?? '').trim()
const hasValidStorageId = /^\d+$/.test(storageId)

const { isProEdition, maxAuthorized: proxyLimitAuthorized } = useEdition()

const tableSkeletonColumns: AdminTableSkeletonColumn[] = [
  { width: 46, type: 'checkbox' },
  { minWidth: 180 },
  { minWidth: 210, type: 'input' },
  { width: 110, type: 'switch', align: 'center' },
  ...(isProEdition ? [{ width: 200, type: 'badge' as const, align: 'center' as const }] : []),
  { width: 140, type: 'badge', align: 'center' },
]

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
  for (const row of rows.value) {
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
  return submitPermissions()
}

const submitPermissions = () => {
  const payload = {
    storageSourceId: storageId,
    userPermissionList: rows.value.map((r) => ({
      userId: r.userId,
      rootPath: r.rootPath,
      enable: r.enable,
      proxyLimitSpeed: canConfigDownload.value ? r.proxyLimitSpeed : null,
      proxyUploadLimitSpeed: canConfigUpload.value ? r.proxyUploadLimitSpeed : null,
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

<route lang="yaml">
meta:
  layout: admin
  name: 存储源权限分配
</route>
