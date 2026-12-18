<template>
  <div class="flex h-full flex-col">
    <AdminSettingLayout>
      <AdminPageHeader title="用户与权限">
        <template v-if="licenseMaxUsers != null && totalBusinessUserCount != null" #badge>
          <ZStatusBadge :type="isUserLimitReached ? 'warning' : 'neutral'" size="sm">
            已用 {{ totalBusinessUserCount }} / {{ licenseMaxUsers }}
          </ZStatusBadge>
        </template>
      </AdminPageHeader>

      <ZInfoCard
        v-if="isUserLimitReached && userQuotaNotice"
        type="warning"
        :title="userQuotaNotice.title"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span>{{ userQuotaNotice.description }}</span>
          <el-button
            v-if="isProEdition"
            type="primary"
            link
            size="small"
            @click="router.push('/admin/license')"
          >
            前往授权管理
          </el-button>
        </div>
      </ZInfoCard>

      <AdminTablePageLayout :show-tools="false">
        <template #search>
          <AdminTableFilterBar
            :values="searchParam"
            :fields="filterFields"
            keyword-prop="keyword"
            keyword-placeholder="用户名、昵称或邮箱"
            :loading="loading"
            :selected-count="selected.length"
            @clear-selection="tableRef?.clearSelection()"
            @apply="applyFilters"
          >
            <template #selection>
              <el-button
                :disabled="loading || !policyIds.length"
                @click="policyDialog?.open(policyIds)"
                >调整登录方式</el-button
              >
              <el-button type="primary" :disabled="loading || !!loadError" @click="openBatch">
                <i-heroicons-shield-check class="mr-1 h-4 w-4" aria-hidden="true" />
                批量设置权限
              </el-button>
            </template>
            <template #lead>
              <el-tooltip
                :disabled="!isUserLimitReached"
                :content="addUserLimitTooltip"
                placement="top"
              >
                <span class="inline-flex">
                  <el-button
                    type="primary"
                    :icon="PlusIcon"
                    :disabled="isUserLimitReached"
                    aria-label="新增用户"
                    @click="addUserAction"
                  >
                    新增用户
                  </el-button>
                </span>
              </el-tooltip>
              <el-dropdown trigger="click" @command="openSystemPermission">
                <el-button :icon="ShieldCheckIcon" data-testid="user-system-permission-menu">
                  内置权限
                  <ChevronDownIcon class="ml-1 h-4 w-4" aria-hidden="true" />
                </el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item
                      :icon="EyeIcon"
                      :command="guestId"
                      data-testid="user-system-permission-guest"
                    >
                      匿名访问权限
                    </el-dropdown-item>
                    <el-dropdown-item
                      :icon="UserPlusIcon"
                      :command="newUserTemplateId"
                      data-testid="user-system-permission-new-user"
                    >
                      新用户默认权限
                    </el-dropdown-item>
                    <template v-for="entry in systemPermissions" :key="entry.id">
                      <el-dropdown-item
                        v-if="entry.visible.value"
                        :icon="entry.icon"
                        :command="entry.id"
                        :data-testid="entry.testId"
                      >
                        {{ entry.label }}
                      </el-dropdown-item>
                    </template>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </template>
            <template #filters="{ draft }">
              <el-form-item label="登录方式">
                <el-tree-select
                  v-model="draft.loginMethod"
                  :data="loginFilters"
                  aria-label="筛选登录方式"
                  popper-class="zf-user-login-filter"
                  clearable
                  default-expand-all
                  placeholder="全部"
                />
              </el-form-item>
              <el-form-item label="启用状态">
                <el-select v-model="draft.enable" clearable placeholder="全部">
                  <el-option label="启用" :value="true" />
                  <el-option label="禁用" :value="false" />
                </el-select>
              </el-form-item>
              <el-form-item label="创建时间" class="zf-admin-filter-bar__span">
                <ElDatePickerPlus
                  v-model="draft.searchDate"
                  :editable="false"
                  :shortcuts="shortcuts"
                  type="daterange"
                  :value-format="dateValueFormat"
                  :default-time="defaultTime"
                  range-separator="至"
                  start-placeholder="开始时间"
                  end-placeholder="结束时间"
                />
              </el-form-item>
            </template>
          </AdminTableFilterBar>
        </template>

        <ListLoadError
          v-if="loadError"
          :message="loadError"
          :has-data="showList"
          @retry="loadData"
        />
        <AdminTableSkeleton
          v-if="initialLoading"
          :columns="userTableSkeletonColumns"
          :card-below="cardBelow"
          sort-header
          :row-height="63"
        />

        <ElTablePlus
          v-if="showList"
          ref="tableRef"
          v-loading="loading"
          selection-key="id"
          :card-below="cardBelow"
          :size="globalConfigStore.adminTable.size"
          :data="userListData"
          :default-sort="{
            prop: searchParam.sortField,
            order: searchParam.sortAsc ? 'ascending' : 'descending',
          }"
          @selection-change="selected = $event"
          @sort-change="sortChange"
        >
          <template #card-header>
            <div
              class="flex items-center justify-end gap-2 border-b border-border-light bg-zf-tile px-4 py-2"
            >
              <span class="text-xs text-secondary">排序</span>
              <el-select
                class="!w-28"
                aria-label="排序字段"
                :model-value="searchParam.sortField"
                @change="
                  sortChange({
                    prop: $event,
                    order: searchParam.sortAsc ? 'ascending' : 'descending',
                  })
                "
              >
                <el-option label="默认顺序" value="id" />
                <el-option label="用户" value="username" />
                <el-option label="启用" value="enable" />
                <el-option label="创建时间" value="createTime" />
              </el-select>
              <el-button
                @click="
                  sortChange({
                    prop: searchParam.sortField,
                    order: searchParam.sortAsc ? 'descending' : 'ascending',
                  })
                "
                >{{ searchParam.sortAsc ? '升序' : '降序' }}</el-button
              >
            </div>
          </template>
          <ElTableColumnPlus type="selection" width="42" :selectable="canGrant" />
          <ElTableColumnPlus sortable="custom" min-width="224" prop="username" label="用户">
            <template #default="{ row }">
              <AdminUserCell :name="row.nickname || row.username" size="lg" strong>
                <template #tags>
                  <ZStatusBadge v-if="row.id === adminId" size="sm" type="primary">
                    管理员
                  </ZStatusBadge>
                </template>
                <template #sub>
                  <span class="font-mono">{{ row.username }}</span>
                  <template v-if="row.email">
                    · {{ row.email }}
                    <CheckCircleIcon
                      v-if="row.emailVerified"
                      class="-mt-0.5 inline h-3.5 w-3.5 text-success"
                      title="邮箱已验证"
                      aria-label="邮箱已验证"
                    />
                  </template>
                </template>
              </AdminUserCell>
            </template>
          </ElTableColumnPlus>
          <ElTableColumnPlus sortable="custom" width="96" prop="enable" label="启用">
            <template #default="scope">
              <el-switch
                v-model="scope.row.enable"
                :disabled="scope.row.id === adminId"
                @change="changeEnable(scope.row)"
              />
            </template>
          </ElTableColumnPlus>
          <ElTableColumnPlus min-width="228" label="存储源">
            <template #default="{ row }">
              <el-popover
                v-if="row.userStorageSourceList.length"
                placement="bottom-start"
                :width="300"
                :show-after="150"
                :persistent="false"
                popper-style="--el-popover-padding: 0px"
              >
                <template #reference>
                  <span class="zf-user-list__storages">
                    <span
                      v-for="item in row.userStorageSourceList.slice(0, 2)"
                      :key="item.id"
                      class="zf-user-list__storage-chip"
                    >
                      <AdminStorageTypeIcon
                        :type="item.storageSourceType?.key"
                        :inactive="item.storageSourceEnable === false"
                      />
                      <span class="truncate">{{ item.storageSourceName }}</span>
                    </span>
                    <span
                      v-if="row.userStorageSourceList.length > 2"
                      class="zf-user-list__storage-chip zf-user-list__storage-chip--more"
                    >
                      +{{ row.userStorageSourceList.length - 2 }}
                    </span>
                  </span>
                </template>
                <div class="zf-user-list__storage-head">
                  <span>可访问 {{ row.userStorageSourceList.length }} 个存储源</span>
                  <router-link :to="`/admin/user-edit/${row.id}`" class="link text-xs font-medium">
                    编辑
                  </router-link>
                </div>
                <ul class="zf-user-list__storage-list">
                  <li
                    v-for="item in row.userStorageSourceList"
                    :key="item.id"
                    class="zf-user-list__storage-item"
                  >
                    <AdminStorageTypeIcon
                      :type="item.storageSourceType?.key"
                      :inactive="item.storageSourceEnable === false"
                    />
                    <span class="truncate text-primary">{{ item.storageSourceName }}</span>
                    <span
                      class="ml-auto shrink-0 truncate text-xs text-secondary"
                      :title="item.rootPath"
                    >
                      {{ formatPathForDisplay(item.rootPath || '/') }}
                    </span>
                  </li>
                </ul>
              </el-popover>
              <span v-else class="text-placeholder">—</span>
            </template>
          </ElTableColumnPlus>
          <ElTableColumnPlus min-width="190" label="登录方式">
            <template #header><span class="hidden xl:inline">允许的</span>登录方式</template>
            <template #default="{ row }">
              <UserLoginMethods :user="row" :app-names="appNames" />
            </template>
          </ElTableColumnPlus>
          <ElTableColumnPlus min-width="196" label="账号安全">
            <template #default="{ row }">
              <div class="flex flex-wrap items-center gap-1">
                <span v-if="row.twoFaEnabled" class="zf-user-list__sec zf-user-list__sec--ok">
                  <i-heroicons-shield-check class="h-3 w-3" aria-hidden="true" />
                  双因素
                </span>
                <template v-for="(badge, index) in securityBadges" :key="index">
                  <component :is="badge.component" v-if="badge.visible(row)" />
                </template>
                <span
                  v-if="row.passkeyCount > 0"
                  class="zf-user-list__sec"
                  :title="`已绑定 ${row.passkeyCount} 个 Passkey`"
                >
                  <i-heroicons-finger-print class="h-3 w-3" aria-hidden="true" />
                  Passkey {{ row.passkeyCount }}
                </span>
                <UserSsoBadges
                  v-if="row.ssoProviders?.length"
                  :providers="row.ssoProviders"
                  :icons="providerIcons"
                />
                <span v-else-if="row.ssoBindingCount > 0" class="zf-user-list__sec">
                  <i-heroicons-link class="h-3 w-3" aria-hidden="true" />
                  单点登录 {{ row.ssoBindingCount }}
                </span>
                <span
                  v-if="
                    !hasExtraSecurityBadge(row) &&
                    !row.twoFaEnabled &&
                    !(row.passkeyCount > 0) &&
                    !row.ssoProviders?.length &&
                    !(row.ssoBindingCount > 0)
                  "
                  class="text-placeholder"
                  >—</span
                >
              </div>
            </template>
          </ElTableColumnPlus>
          <ElTableColumnPlus sortable="custom" width="120" prop="createTime" label="创建时间">
            <template #default="{ row }">
              <span class="tabular-nums" :title="row.createTime">{{
                String(row.createTime || '').slice(0, 10) || '-'
              }}</span>
            </template>
          </ElTableColumnPlus>
          <ElTableColumnPlus label="操作" width="145" align="right">
            <template #default="scope">
              <div class="zf-admin-row-actions gap-3">
                <router-link
                  v-slot="{ href, navigate }"
                  :to="`/admin/user-edit/${scope.row.id}`"
                  custom
                >
                  <a
                    :href="href"
                    class="link inline-flex items-center gap-1 text-sm"
                    title="编辑用户"
                    aria-label="编辑用户"
                    @click="navigate"
                  >
                    <RenameIcon class="h-4 w-4 md:hidden" aria-hidden="true" />编辑
                  </a>
                </router-link>
                <button
                  type="button"
                  class="inline-flex items-center gap-1 text-sm text-regular hover:text-zp disabled:opacity-50"
                  :disabled="isUserLimitReached"
                  :title="isUserLimitReached ? copyUserLimitTooltip : '复制用户'"
                  :aria-label="isUserLimitReached ? copyUserLimitTooltip : '复制用户'"
                  @click="handleCopyUser(scope.row)"
                >
                  <ClipboardDocumentIcon class="h-4 w-4 md:hidden" aria-hidden="true" />复制
                </button>
                <el-popconfirm
                  v-if="scope.row.id > guestId"
                  title="确定删除该用户？"
                  confirm-button-text="删除"
                  confirm-button-type="danger"
                  cancel-button-text="取消"
                  @confirm="deleteUser(scope.row.id)"
                >
                  <template #reference>
                    <button
                      type="button"
                      class="zf-icon-btn zf-icon-btn--sm zf-icon-btn--danger"
                      title="删除用户"
                      aria-label="删除用户"
                    >
                      <TrashIcon class="h-4 w-4" aria-hidden="true" />
                    </button>
                  </template>
                </el-popconfirm>
                <span v-else aria-hidden="true" class="w-7 shrink-0" />
              </div>
            </template>
          </ElTableColumnPlus>
          <template #empty>
            <ZEmptyState v-if="hasFilters" illustration="filter" compact label="没有符合条件的用户">
              <el-button
                size="small"
                @click="
                  applyFilters({ keyword: '', loginMethod: '', enable: null, searchDate: [] })
                "
              >
                重置筛选
              </el-button>
            </ZEmptyState>
            <ZEmptyState
              v-else
              illustration="user"
              label="还没有其他用户"
              description="为成员创建账号后，可以分别设置能访问的存储源和各存储源下的操作权限。"
            >
              <el-button
                type="primary"
                :icon="PlusIcon"
                :disabled="isUserLimitReached"
                @click="addUserAction"
                >新增用户</el-button
              >
            </ZEmptyState>
          </template>
        </ElTablePlus>
      </AdminTablePageLayout>

      <BatchLoginPolicyDialog ref="policyDialog" @saved="afterBatch" />
      <UserBatchPermissionDialog
        ref="batchDialog"
        :submit="batchUserPermissionsReq"
        @saved="afterBatch"
      />
      <UserCopyDialog @close="handleCopyClosed" />
    </AdminSettingLayout>
  </div>
</template>

<script setup lang="ts">
import ListLoadError from '~/components/common/ListLoadError.vue'
import AdminStorageTypeIcon from '~/components/admin/shared/AdminStorageTypeIcon.vue'
import { dateValueFormat, defaultTime, formatPathForDisplay, shortcuts } from '~/utils'

import useUserListExtension from '~/composables/admin/user/useUserListExtension'
import {
  batchUserPermissionsReq,
  getUserListReq,
  getUserOptionsReq,
  deleteUserReq,
  updateUserEnableReq,
} from '~/api/admin/admin-user'
import AdminTableSkeleton from '~/components/admin/shared/AdminTableSkeleton.vue'
import type { AdminTableSkeletonColumn } from '~/types/admin/table-skeleton'
import { loadSsoLoginListReq } from '~/api/home/login'
import type { UserDetail } from '~/types/admin/user'
import BatchLoginPolicyDialog from '~/components/admin/user/BatchLoginPolicyDialog.vue'
import { loginOptionsReq as listApps } from '~/api/admin/admin-sso'
import UserLoginMethods from './components/UserLoginMethods.vue'
import { localLoginMethods } from '~/utils/login-policy'
import UserBatchPermissionDialog from '~/components/admin/user/UserBatchPermissionDialog.vue'
import UserSsoBadges from '~/components/admin/user/UserSsoBadges.vue'
import UserCopyDialog from '~/components/admin/user/UserCopyDialog.vue'
import ZInfoCard from '~/components/ZInfoCard.vue'
import ZStatusBadge from '~/components/ZStatusBadge.vue'
import ZEmptyState from '~/components/ZEmptyState.vue'
import AdminTableFilterBar from '~/components/admin/shared/AdminTableFilterBar.vue'
import AdminUserCell from '~/components/admin/shared/AdminUserCell.vue'
import { useAdminPagedList } from '~/composables/admin/useAdminPagedList'
import { countActiveFilters } from '~/composables/admin/useAdminTableFilter'
import type { AdminTableFilterField } from '~/types/admin/table-filter'
import useEdition from '~/composables/useEdition'
import {
  buildQuotaLimitTooltip,
  buildResourceQuotaNotice,
  isQuotaReached,
} from '~/utils/resource-quota'

import useGlobalConfigStore from '~/stores/global-config'

const cardBelow = 964
const toast = useToast()
const globalConfigStore = useGlobalConfigStore()

const userTableSkeletonColumns: AdminTableSkeletonColumn[] = [
  { width: 42, type: 'checkbox' },
  { minWidth: 224, type: 'avatar', lines: 2 },
  { width: 96, type: 'switch' },
  { minWidth: 228 },
  { minWidth: 190, type: 'badge' },
  { minWidth: 196, type: 'badge' },
  { width: 120 },
  { width: 145, type: 'actions', actionCount: 3, align: 'right' },
]

import useUserCopy from '~/composables/admin/user/user-copy'
import ChevronDownIcon from '~icons/heroicons/chevron-down'
import ClipboardDocumentIcon from '~icons/heroicons/clipboard-document'
import CheckCircleIcon from '~icons/heroicons/check-circle'
import RenameIcon from '~icons/mdi/rename-outline'
import TrashIcon from '~icons/heroicons/trash'
import EyeIcon from '~icons/heroicons/eye'
import PlusIcon from '~icons/heroicons/plus'
import ShieldCheckIcon from '~icons/heroicons/shield-check'
import UserPlusIcon from '~icons/heroicons/user-plus'
const { openDialog: openCopyUserDialog } = useUserCopy()

let router = useRouter()

const adminId = 1
const guestId = 2
const newUserTemplateId = 0

const systemPermissionUserIds = new Set([guestId, newUserTemplateId])
const {
  systemPermissions,
  hiddenUserIds,
  load: loadUserListExtension,
  securityBadges,
  hasExtraSecurityBadge,
} = useUserListExtension()
hiddenUserIds.forEach((id) => systemPermissionUserIds.add(id))

const appNames = ref(new Map<string, string>())
const loginFilters = computed(() => {
  const apps = Array.from(appNames.value, ([value, label]) => ({ value, label }))
  return [
    { value: 'inherit', label: '跟随系统设置' },
    ...localLoginMethods,
    ...(apps.length ? [{ value: 'sso', label: '单点登录', children: apps }] : []),
    { value: 'none', label: '暂无可用登录方式' },
  ]
})
type UserListSearchParam = {
  loginMethod?: string
  keyword: string
  enable: boolean | null
  dateFrom: string
  dateTo: string
  sortField: string
  sortAsc: boolean
  hideDisabledStorage: boolean
  searchDate?: string[]
}

interface UserListRow {
  id: number
  enable: boolean
  [key: string]: unknown
}

const searchParam = reactive<UserListSearchParam>({
  keyword: '',
  loginMethod: '',
  enable: null,
  dateFrom: '',
  dateTo: '',
  sortField: 'id',
  sortAsc: true,
  hideDisabledStorage: true,
})

const filterFields: AdminTableFilterField[] = [
  {
    prop: 'loginMethod',
    label: '登录方式',
    format: (value) =>
      appNames.value.get(String(value)) ??
      loginFilters.value.find((i) => i.value === value)?.label ??
      String(value),
  },
  {
    prop: 'enable',
    label: '启用状态',
    empty: null,
    format: (value) => (value ? '启用' : '禁用'),
  },
  { prop: 'searchDate', label: '创建时间' },
]

const hasFilters = computed(
  () => countActiveFilters(searchParam, [...filterFields, { prop: 'keyword', label: '' }]) > 0
)

const { isProEdition, licenseMaxUsers } = useEdition()
const totalBusinessUserCount = ref<number | null>(null)

const isUserLimitReached = computed(() =>
  isQuotaReached(totalBusinessUserCount.value, licenseMaxUsers.value)
)

const userQuotaNotice = computed(() => {
  if (totalBusinessUserCount.value == null || licenseMaxUsers.value == null) return null
  return buildResourceQuotaNotice('用户', totalBusinessUserCount.value, licenseMaxUsers.value)
})

const addUserLimitTooltip = computed(() =>
  licenseMaxUsers.value != null ? buildQuotaLimitTooltip('用户', licenseMaxUsers.value, '新增') : ''
)

const copyUserLimitTooltip = computed(() =>
  licenseMaxUsers.value != null ? buildQuotaLimitTooltip('用户', licenseMaxUsers.value, '复制') : ''
)

const syncTotalBusinessUserCount = async () => {
  if (licenseMaxUsers.value == null) return
  try {
    const res = await getUserOptionsReq()
    totalBusinessUserCount.value = res.data.filter(
      (user) => !systemPermissionUserIds.has(user.id)
    ).length
  } catch {
    return
  }
}

const {
  loading,
  initialLoading,
  pageData: userListData,
  showList,
  loadError,
  reload: loadData,
} = useAdminPagedList(() => {
  const filteredQuery = hasFilters.value
  const { loginMethod, ...query } = searchParam
  return getUserListReq(query).then((res) => {
    const visibleUsers = res.data.filter((user) => {
      if (systemPermissionUserIds.has(user.id)) return false
      if (!loginMethod) return true
      if (user.ldapManaged) return false
      if (loginMethod === 'inherit') return user.loginPolicy === 'inherit'
      if (loginMethod === 'none') return user.availableLoginMethods?.length === 0
      return user.availableLoginMethods?.includes(loginMethod)
    })
    if (!filteredQuery) {
      totalBusinessUserCount.value = visibleUsers.length
    }
    return {
      data: visibleUsers,
      dataCount: visibleUsers.length,
    }
  })
})

const tableRef = useTemplateRef('tableRef')
const batchDialog = useTemplateRef('batchDialog')
const selected = ref<UserDetail[]>([])
const policyDialog = useTemplateRef('policyDialog')
const policyIds = computed(() =>
  selected.value.filter((user) => user.id > 2 && !user.ldapManaged).map((user) => user.id)
)
const canGrant = (row: UserDetail) => row.id > guestId
function openBatch() {
  batchDialog.value?.open(
    selected.value.map((u) => ({ userId: u.id, name: u.nickname, username: u.username }))
  )
}
function afterBatch() {
  tableRef.value?.clearSelection()
  void loadData()
}

const providerIcons = shallowRef(new Map<string, string>())
watch(userListData, (users) => {
  if (providerIcons.value.size || !users.some((u) => u.ssoProviders?.length)) return
  // 图标只读一次。即使登录入口不可用，用户列表仍可按绑定摘要显示名称。
  loadSsoLoginListReq()
    .then(({ data }) => {
      providerIcons.value = new Map(data.map((p) => [p.provider, p.icon]))
    })
    .catch(() => {
      providerIcons.value = new Map()
    })
})
const applyFilters = (patch: Partial<UserListSearchParam>) => {
  Object.assign(searchParam, patch)
  loadData()
}

const sortChange = (sort: { prop: string; order: string | null }) => {
  searchParam.sortField = sort.order ? sort.prop : 'id'
  searchParam.sortAsc = sort.order ? sort.order === 'ascending' : true
  loadData()
}

onMounted(() => {
  loadData()
  loadUserListExtension()
  void listApps().then(({ data }) => {
    appNames.value = new Map(data.map((app) => ['sso:' + app.id, app.name]))
  })
})

const addUserAction = () => {
  if (isUserLimitReached.value) {
    toast.warning(addUserLimitTooltip.value)
    return
  }
  router.push('/admin/user-edit')
}

const handleCopyUser = (row: UserListRow) => {
  if (isUserLimitReached.value) {
    toast.warning(copyUserLimitTooltip.value)
    return
  }
  openCopyUserDialog(row)
}

const handleCopyClosed = () => {
  loadData()
  if (hasFilters.value) {
    void syncTotalBusinessUserCount()
  }
}

const openSystemPermission = (userId: number) => {
  router.push(`/admin/user-edit/${userId}`)
}

const deleteUser = (id: number) => {
  deleteUserReq(id).then(() => {
    toast.success('删除成功')
    loadData()
    if (hasFilters.value) {
      void syncTotalBusinessUserCount()
    }
  })
}

const changeEnable = (row: UserListRow) => {
  if (row.id === adminId) {
    toast.warning('管理员账号无法禁用')
    row.enable = true
    return
  }
  updateUserEnableReq(row.id, row.enable).then(() => {
    toast.success('修改成功')
  })
}
</script>

<route lang="yaml">
meta:
  layout: admin
  name: 用户管理
</route>

<style scoped>
:global(.zf-user-login-filter .el-select-dropdown__wrap) {
  max-height: min(30rem, 50dvh);
}

:global(.zf-user-login-filter .el-tree) {
  --el-tree-node-content-height: 2.25rem;
  @apply px-1.5;
}

:global(.zf-user-login-filter .el-tree-node__content) {
  @apply rounded-zf-md;
}

.zf-user-list__storages {
  @apply flex min-w-0 max-w-full cursor-default items-center gap-1;
}

.zf-user-list__storage-chip {
  @apply inline-flex h-6 min-w-0 max-w-28 items-center gap-1.5 rounded-zf-md border border-solid border-border-light bg-surface px-2 text-xs text-regular;
}

.zf-user-list__storage-chip--more {
  @apply shrink-0 text-secondary;
}

.zf-user-list__storage-head {
  @apply flex items-center justify-between gap-3 border-b border-border-extra-light px-3.5 pb-2.5 pt-3 text-sm font-semibold text-primary;
}

.zf-user-list__storage-list {
  @apply m-0 max-h-80 list-none overflow-y-auto p-1.5;
}

.zf-user-list__storage-item {
  @apply flex h-8 min-w-0 items-center gap-2 rounded-zf-md px-2 text-sm hover:bg-zf-hover;
}

.zf-user-list__sec {
  @apply inline-flex h-5 items-center gap-1 rounded-zf-sm bg-zf-tile px-1.5 text-xs text-secondary;
}

.zf-user-list__sec--ok {
  @apply bg-success-soft text-success;
}
</style>
