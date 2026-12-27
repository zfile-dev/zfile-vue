<template>
  <div class="flex h-full flex-col">
    <el-form
      v-if="userForm"
      ref="adminUserFormRef"
      :model="userForm"
      label-position="top"
      :size="globalConfigStore.adminForm.size"
      scroll-to-error
      status-icon
      :rules="rules"
      autocomplete="nope"
      class="zf-user-edit-form flex min-h-0 flex-1 flex-col"
      @submit.prevent
    >
      <AdminSettingLayout
        show-save-button
        show-reset-button
        :save-loading="saveLoading"
        :save-disabled="createBlockedByQuota"
        :save-dirty="dirty"
        save-button-text="保存用户"
        @reset="resetToSaved"
        @save="saveAction"
      >
        <AdminPageHeader :title="headerTitle" back-to="/admin/user-list">
          <template v-if="loadingExistingUser" #title>
            <span
              class="inline-block h-7 w-40 animate-pulse rounded-zf-sm bg-border"
              aria-label="加载中"
            ></span>
          </template>
          <template #badge>
            <ZStatusBadge v-if="statusBadge" :type="statusBadge.type" size="sm" dot>
              {{ statusBadge.label }}
            </ZStatusBadge>
          </template>
          <template v-if="loadingExistingUser || headerFacts.length" #action>
            <span
              v-if="loadingExistingUser"
              class="inline-block h-3.5 w-48 max-w-full animate-pulse rounded-zf-sm bg-border align-middle"
            ></span>
            <dl v-else class="zf-user-edit-facts">
              <div v-for="fact in headerFacts" :key="fact.label" class="zf-user-edit-facts__item">
                <dt>{{ fact.label }}</dt>
                <dd>{{ fact.value }}</dd>
              </div>
            </dl>
          </template>
        </AdminPageHeader>

        <ZInfoCard
          v-if="createBlockedByQuota && createQuotaNotice"
          type="warning"
          :title="createQuotaNotice.title"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span>{{ createQuotaNotice.description }}</span>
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

        <ZInfoCard v-if="!loadingUser && userProfile.notice" type="info" size="sm">
          {{ userProfile.notice }}
        </ZInfoCard>

        <div class="zf-user-edit-layout">
          <AdminSettingAnchorNav :items="navItems" variant="side" class="lg:self-start">
            <template v-if="unsavedCount > 0" #footer>
              <div class="zf-user-edit-unsaved">
                <span class="zf-user-edit-unsaved__dot" aria-hidden="true"></span>
                {{ unsavedCount }} 处修改未保存
              </div>
            </template>
          </AdminSettingAnchorNav>

          <AdminSettingSkeleton
            v-if="loadingUser"
            embedded
            class="min-w-0"
            :groups="[{ rows: ['switch', 'input', 'input', 'input'] }, { rows: ['panel'] }]"
          />
          <div v-else class="min-w-0 space-y-8">
            <AdminSettingGroup
              id="user-edit-account"
              variant="card"
              hue="blue"
              :icon="UserIcon"
              title="账号"
              :changed-count="accountChangedCount"
              class="scroll-mt-4"
            >
              <AdminSettingRow title="账号状态" control-width="lg" v-bind="rowBinding('enable')">
                <div class="flex w-full">
                  <el-switch v-model="userForm.enable" aria-label="账号状态" />
                </div>
                <template v-if="!userForm.enable" #extra>
                  <ZInfoCard type="warning" size="sm">
                    <template v-if="savedForm?.enable !== false">
                      保存后 <b>{{ displayName }}</b> 将无法登录，存储源和权限配置会保留。
                    </template>
                    <template v-else>
                      <b>{{ displayName }}</b> 已停用，现在无法登录；打开开关并保存后立即恢复。
                    </template>
                  </ZInfoCard>
                </template>
              </AdminSettingRow>

              <AdminSettingRow
                title="用户名"
                required
                :description="
                  isAnonymousUser
                    ? 'guest 代表未登录的访客，不可登录或修改密码。'
                    : '登录时使用，全站唯一'
                "
                control-width="lg"
                label-for="user-edit-username"
                v-bind="rowBinding('username')"
              >
                <el-form-item prop="username" label="" class="mb-0 w-full">
                  <el-input
                    id="user-edit-username"
                    ref="usernameInputRef"
                    v-model="userForm.username"
                    :readonly="isIdentityReadonly"
                  />
                </el-form-item>
              </AdminSettingRow>

              <AdminSettingRow
                title="昵称"
                control-width="lg"
                label-for="user-edit-nickname"
                v-bind="rowBinding('nickname')"
              >
                <el-form-item prop="nickname" label="" class="mb-0 w-full">
                  <el-input
                    id="user-edit-nickname"
                    v-model="userForm.nickname"
                    :readonly="isIdentityReadonly"
                  />
                </el-form-item>
              </AdminSettingRow>

              <AdminSettingRow
                v-if="(userForm.id ?? 0) > 2"
                title="邮箱"
                description="用于找回密码和邮件通知"
                control-width="lg"
                label-for="user-edit-email"
                v-bind="rowBinding('email')"
              >
                <el-form-item prop="email" label="" class="mb-0 w-full">
                  <el-input
                    id="user-edit-email"
                    v-model.trim="userForm.email"
                    :readonly="isIdentityReadonly"
                    placeholder="name@example.com"
                  />
                </el-form-item>
                <template v-if="userForm.email" #extra>
                  <el-checkbox v-model="userForm.emailVerified" :disabled="isIdentityReadonly">
                    邮箱已验证
                  </el-checkbox>
                </template>
              </AdminSettingRow>

              <AdminSettingRow
                v-if="!isIdentityReadonly && (userForm.id == null || userForm.id > 0)"
                title="允许的登录方式"
                control-width="lg"
                v-bind="rowBinding('loginPolicy')"
              >
                <LoginPolicyField v-model="userForm.loginPolicy" />
                <template v-if="userForm.availableLoginMethods?.length === 0" #sub
                  ><p class="text-xs text-warning">当前账号没有可用的登录方式。</p></template
                >
              </AdminSettingRow>
              <AdminSettingRow
                v-if="allowsLogin(userForm.loginPolicy, 'password')"
                title="密码"
                :required="passwordRequired"
                :description="passwordTip"
                control-width="lg"
                label-for="user-edit-password"
                v-bind="rowBinding('password')"
              >
                <el-form-item
                  prop="password"
                  label=""
                  class="mb-0 w-full"
                  :rules="
                    passwordRequired
                      ? { required: true, whitespace: true, message: '请输入密码' }
                      : []
                  "
                >
                  <el-input
                    id="user-edit-password"
                    v-model="userForm.password"
                    :aria-required="passwordRequired"
                    :disabled="isCredentialReadonly"
                    autocomplete="new-password"
                    type="password"
                    show-password
                    :placeholder="isCredentialReadonly ? '' : '输入新密码'"
                  />
                </el-form-item>
                <template v-if="!isCredentialReadonly && userForm.password" #extra>
                  <PasswordStrengthIndicator
                    :password="userForm.password ?? ''"
                    :min-level="minStrength"
                    :min-length="minLength"
                    :max-length="ADMIN_PASSWORD_MAX_LENGTH"
                  />
                </template>
              </AdminSettingRow>
            </AdminSettingGroup>

            <AdminSettingGroup
              id="user-edit-storage"
              variant="card"
              hue="emerald"
              :icon="CircleStackIcon"
              title="存储源授权"
              :changed-count="changedStorageCount"
              class="scroll-mt-4"
            >
              <template #description>
                已开放 <b class="tabular-nums">{{ openedStorageCount }}</b> /
                {{ userForm.userStorageSourceList.length }} 个存储源
                <template v-if="canUseRootPathVariables(userForm.id)">
                  ，根目录支持 <span class="code">{{ '${username}' }}</span> 变量
                </template>
              </template>
              <template #action>
                <div class="zf-btn-row flex items-center gap-2">
                  <el-button link type="primary" @click="openCopyStoragePermissionDialog">
                    <i-heroicons-document-duplicate class="mr-1 h-4 w-4" />
                    从其他用户复制
                  </el-button>
                  <el-button link type="primary" @click="openTemplateManager">
                    <i-mdi-view-grid-outline class="mr-1" />
                    权限模板
                  </el-button>
                </div>
              </template>

              <div>
                <div
                  class="zf-user-storage-toolbar zf-btn-row"
                  :class="{ 'zf-user-storage-toolbar--selected': selectedRows.length > 0 }"
                >
                  <template v-if="selectedRows.length > 0">
                    <span class="text-sm text-regular">
                      已选 <b class="tabular-nums">{{ selectedRows.length }}</b> 个存储源
                    </span>
                    <el-button link @click="clearSelection">取消选择</el-button>
                    <span class="flex-1"></span>
                    <el-button @click="setSelectedEnable(true)">开放</el-button>
                    <el-button @click="setSelectedEnable(false)">关闭</el-button>
                    <PermissionTemplateApplyButton
                      :templates="templates"
                      :permission-groups="permissionGroups"
                      show-manage-entry
                      @apply="applyTemplateToSelectedStorages"
                      @manage="openTemplateManager"
                    />
                    <el-button type="primary" @click="openBatchPermissionDialog">
                      批量设置权限
                    </el-button>
                  </template>
                  <template v-else>
                    <el-input
                      v-model="storageKeyword"
                      class="zf-user-storage-search"
                      placeholder="搜索存储源"
                      clearable
                      aria-label="搜索存储源"
                    >
                      <template #prefix>
                        <i-heroicons-magnifying-glass class="h-4 w-4" aria-hidden="true" />
                      </template>
                    </el-input>
                    <span class="flex-1"></span>
                    <span class="hidden text-xs text-secondary sm:inline">
                      勾选存储源后可批量开放、套用模板或设置权限
                    </span>
                  </template>
                </div>

                <el-table
                  ref="userStorageSourceTableRef"
                  :size="globalConfigStore.adminTable.size"
                  :data="visibleStorageRows"
                  row-key="storageSourceId"
                  @selection-change="onSelectionChange"
                >
                  <template #empty>
                    <ZEmptyState
                      v-if="storageKeyword"
                      illustration="search"
                      :label="`没有找到“${storageKeyword}”相关的存储源`"
                      compact
                    />
                    <ZEmptyState
                      v-else
                      illustration="storage"
                      label="还没有存储源"
                      compact
                      data-testid="user-edit-no-storage"
                    >
                      <el-button link type="primary" :icon="PlusIcon" @click="goAddStorage">
                        添加存储源
                      </el-button>
                    </ZEmptyState>
                  </template>
                  <el-table-column type="selection" width="46"></el-table-column>
                  <el-table-column label="存储源" min-width="160">
                    <template #default="{ row }">
                      <div class="flex min-w-0 items-center gap-2.5">
                        <AdminStorageTypeIcon
                          v-if="row.storageSourceType"
                          :type="row.storageSourceType.key"
                          :inactive="row.storageSourceEnable === false"
                          :size="20"
                        />
                        <div class="min-w-0">
                          <div class="flex min-w-0 items-center gap-1.5">
                            <template v-if="isRowChanged(row)">
                              <span class="zf-user-edit-unsaved__dot" aria-hidden="true"></span>
                              <span class="sr-only">有未保存的修改</span>
                            </template>
                            <span class="truncate font-medium text-primary">
                              {{ row.storageSourceName }}
                            </span>
                            <el-tooltip
                              v-if="row.new"
                              content="新增的存储源，尚未授权"
                              placement="top"
                            >
                              <ZStatusBadge
                                type="success"
                                size="sm"
                                class="shrink-0 whitespace-nowrap"
                              >
                                新增
                              </ZStatusBadge>
                            </el-tooltip>
                          </div>
                          <div v-if="row.storageTypeName" class="truncate text-xs text-secondary">
                            {{ row.storageTypeName }}
                          </div>
                        </div>
                      </div>
                    </template>
                  </el-table-column>
                  <el-table-column min-width="150" label="授予根目录">
                    <template #default="{ row }">
                      <PermissionRootPathCell
                        v-model="row.rootPath"
                        :user-id="userForm.id"
                        placeholder="请输入授予根目录"
                        @pick="openStorageRootPathPicker(row)"
                      />
                    </template>
                  </el-table-column>
                  <el-table-column width="96" align="center">
                    <template #header>
                      <div class="flex items-center justify-center gap-2">
                        <span>允许使用</span>
                        <el-tooltip content="全部开放 / 全部关闭" placement="top">
                          <el-checkbox
                            v-model="allowUseCommon"
                            aria-label="全部开放或全部关闭存储源"
                          />
                        </el-tooltip>
                      </div>
                    </template>
                    <template #default="{ row }">
                      <el-switch
                        v-model="row.enable"
                        size="small"
                        :aria-label="`允许使用 ${row.storageSourceName}`"
                      />
                    </template>
                  </el-table-column>
                  <el-table-column v-if="isProEdition" width="150">
                    <template #header>
                      <div class="flex items-center gap-1">
                        <span>代理限速</span>
                        <ProBadge v-if="isProEdition" tier="max" />
                      </div>
                    </template>
                    <template #default="{ row }">
                      <PermissionProxyLimitCell
                        v-model:download-limit="row.proxyLimitSpeed"
                        v-model:upload-limit="row.proxyUploadLimitSpeed"
                        :authorized="proxyLimitAuthorized"
                        :can-download="canConfigProxyLimit(row)"
                        :can-upload="canConfigProxyUploadLimit(row)"
                        :storage-download-limit="row.storageProxyLimitSpeed"
                        :storage-upload-limit="row.storageProxyUploadLimitSpeed"
                        :target-name="row.storageSourceName || `存储源 #${row.storageSourceId}`"
                      />
                    </template>
                  </el-table-column>
                  <el-table-column label="权限" min-width="210">
                    <template #default="{ row }">
                      <PermissionSummaryCell
                        :permissions="row.permissions"
                        :permission-groups="permissionGroups"
                        :target-name="row.storageSourceName || `存储源 #${row.storageSourceId}`"
                        @edit="openRowPermissionDialog(row)"
                      />
                    </template>
                  </el-table-column>
                </el-table>
              </div>
            </AdminSettingGroup>

            <AdminSettingGroup
              id="user-edit-defaults"
              variant="card"
              hue="violet"
              :icon="SparklesIcon"
              title="新存储源默认权限"
              description="以后新增存储源时自动授予，不影响上面已有的存储源"
              :changed-count="sectionChanged('user-edit-defaults')"
              class="scroll-mt-4"
            >
              <template #action>
                <el-button link type="primary" @click="showCopyDefaultDialog = true">
                  <i-heroicons-document-duplicate class="mr-1 h-4 w-4" />
                  从其他用户复制
                </el-button>
              </template>
              <div class="zf-user-edit-defaults">
                <PermissionSelector
                  v-model="userForm.defaultPermissions"
                  variant="pills"
                  count-label="已授予"
                  :permission-groups="permissionGroups"
                  :baseline="savedForm?.defaultPermissions ?? null"
                >
                  <template #extra-buttons>
                    <PermissionTemplateApplyButton
                      size="small"
                      :templates="templates"
                      :permission-groups="permissionGroups"
                      show-manage-entry
                      @apply="applyTemplateToDefaults"
                      @manage="openTemplateManager"
                    />
                    <el-button v-if="changed.defaults" size="small" @click="revert('defaults')">
                      <i-heroicons-arrow-uturn-left class="mr-1 h-3.5 w-3.5" />
                      撤销改动
                    </el-button>
                  </template>
                </PermissionSelector>
              </div>
            </AdminSettingGroup>

            <AdminSettingGroup
              v-if="showSecurity && currentUserId"
              id="user-edit-security"
              variant="card"
              hue="amber"
              :icon="ShieldCheckIcon"
              title="安全凭证"
              class="scroll-mt-4"
            >
              <UserSecuritySection :user-id="currentUserId" @summary="securitySummary = $event" />
            </AdminSettingGroup>
          </div>
        </div>
      </AdminSettingLayout>
    </el-form>

    <UserPermissionDialog
      v-model="permissionDialog.visible"
      :target="permissionDialog.target"
      :rows="permissionDialog.rows"
      :active-storage-id="permissionDialog.activeId"
      :default-permissions="userForm.defaultPermissions"
      :permission-groups="permissionGroups"
      :templates="templates"
      :user-name="displayName"
      @confirm="onPermissionDialogConfirm"
      @manage-template="openTemplateManager"
    />

    <CopyPermissionFromUserDialog
      v-model="showCopyDefaultDialog"
      mode="default"
      :exclude-user-id="userForm.id"
      :target-name="displayName"
      :current-default-permissions="userForm.defaultPermissions"
      :permission-groups="permissionGroups"
      @confirm="handleCopyPermissionConfirm"
    />
    <CopyPermissionFromUserDialog
      v-model="showCopyStorageDialog"
      mode="storage"
      :exclude-user-id="userForm.id"
      :target-name="displayName"
      :permission-groups="permissionGroups"
      :target-storage-list="userForm.userStorageSourceList"
      @confirm="handleCopyPermissionConfirm"
    />

    <PermissionTemplateManagerDialog
      v-model="showTemplateManager"
      :permission-groups="permissionGroups"
      @change="loadTemplates"
    />

    <StorageFolderBrowserDialog
      v-model="showStorageRootPathPicker"
      title="选择授予根目录"
      :init-path="
        storageRootPathPickerRow?.rootPath?.includes('${')
          ? '/'
          : storageRootPathPickerRow?.rootPath || '/'
      "
      :load-folders="loadStorageRootPathFolders"
      @confirm="confirmStorageRootPathPicker"
    />
  </div>
</template>

<script setup lang="ts">
import { ElTableColumn as TableColumn } from 'element-plus'
import type { InputInstance } from 'element-plus'
import { useInputAutofocus } from '~/composables/useInputAutofocus'
import type { StorageTypeInfo } from '~/types/admin/storage'
import ZInfoCard from '~/components/ZInfoCard.vue'
import ZStatusBadge from '~/components/ZStatusBadge.vue'
import ZEmptyState from '~/components/ZEmptyState.vue'
import type { FormInstance, FormRules, TableInstance } from 'element-plus'
import useGlobalConfigStore from '~/stores/global-config'
import useStorageConfigStore from '~/stores/storage-config'
import { ADMIN_PASSWORD_MAX_LENGTH, createPasswordStrengthRule } from '~/utils/password-strength'
import { getErrorMessage } from '~/utils/http-error'
import {
  checkUsernameDuplicateReq,
  getUserInfoReq,
  getUserOptionsReq,
  saveOrUpdateUserReq,
} from '~/api/admin/admin-user'
import useEdition from '~/composables/useEdition'
import useUserListExtension from '~/composables/admin/user/useUserListExtension'
import {
  buildQuotaLimitTooltip,
  buildResourceQuotaNotice,
  isQuotaReached,
} from '~/utils/resource-quota'
import { browseStorageUserPermissionPathReq, loadStorageListReq } from '~/api/admin/admin-storage'
import { getPermissionSimpleGroupedListReq } from '~/api/admin/admin-permission'
import { getSize } from '~/utils'
import AdminStorageTypeIcon from '~/components/admin/shared/AdminStorageTypeIcon.vue'

import AdminSettingLayout from '~/components/admin/shared/AdminSettingLayout.vue'
import AdminPageHeader from '~/components/admin/shared/AdminPageHeader.vue'
import AdminSettingAnchorNav from '~/components/admin/shared/AdminSettingAnchorNav.vue'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingSkeleton from '~/components/admin/shared/AdminSettingSkeleton.vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import ProBadge from '~/components/admin/shared/ProBadge.vue'
import UserSecuritySection from '~/components/admin/user/UserSecuritySection.vue'
import StorageFolderBrowserDialog from '~/components/admin/storage/StorageFolderBrowserDialog.vue'
import PermissionRootPathCell from '~/components/admin/user/PermissionRootPathCell.vue'
import PermissionProxyLimitCell from '~/components/admin/user/PermissionProxyLimitCell.vue'
import PermissionSummaryCell from '~/components/admin/user/PermissionSummaryCell.vue'
import CopyPermissionFromUserDialog from '~/components/admin/user/CopyPermissionFromUserDialog.vue'
import PasswordStrengthIndicator from '~/components/common/PasswordStrengthIndicator.vue'
import PermissionSelector from '~/components/admin/permission/PermissionSelector.vue'
import PermissionTemplateApplyButton from '~/components/admin/permission/PermissionTemplateApplyButton.vue'
import PermissionTemplateManagerDialog from '~/components/admin/permission/PermissionTemplateManagerDialog.vue'
import UserPermissionDialog from './components/UserPermissionDialog.vue'
import type {
  PermissionApplyMode,
  PermissionDialogResult,
  PermissionDialogTarget,
  UserSecuritySummary,
} from '~/types/admin/user-edit'
import {
  usePermissionTemplate,
  type PermissionTemplate,
} from '~/composables/admin/usePermissionTemplate'
import useSnapshotDirty from '~/composables/admin/useSnapshotDirty'
import useSettingFieldChanges from '~/composables/admin/useSettingFieldChanges'
import LoginPolicyField from '~/components/admin/user/LoginPolicyField.vue'
import { allowsLogin } from '~/utils/login-policy'
import { USER_ROW_FIELDS, USER_SECTION_ROWS, provideUserEditFieldChanges } from './user-edit-fields'
import useUnsavedChangesGuard from '~/composables/admin/useUnsavedChangesGuard'
import type { PermissionGroup } from '~/types/admin/permission-group'
import type { AdminHue } from '~/types/admin/hue'
import type { StorageSourceAdminItem } from '~/types/admin/storage'
import { normalizeRouteValue } from '~/utils/route-value'
import { canUseRootPathVariables, validateRootPathTemplate } from '~/utils/user-root-path-template'
import { ANONYMOUS_ID, NEW_USER_TEMPLATE_ID } from '~/constant/user'
import { resolveUserEditProfile } from '~/composables/admin/user/user-edit-profile'

import CircleStackIcon from '~icons/heroicons/circle-stack'
import PlusIcon from '~icons/heroicons/plus'
import UserIcon from '~icons/heroicons/user'
import SparklesIcon from '~icons/heroicons/sparkles'
import ShieldCheckIcon from '~icons/heroicons/shield-check'

const toast = useToast()
const globalConfigStore = useGlobalConfigStore()
const storageConfigStore = useStorageConfigStore()
const minStrength = computed(() => storageConfigStore.globalConfig?.passwordMinStrength ?? 0)
const minLength = computed(() => storageConfigStore.globalConfig?.passwordMinLength ?? 8)

const route = useRoute()
const router = useRouter()
const usernameInputRef = ref<InputInstance>()
const focusFirstInput = useInputAutofocus(
  () => usernameInputRef.value,
  () => !currentUserId
)

const currentUserId = normalizeRouteValue(route.params.userId)
const edition = useEdition()
const { isProEdition, licenseMaxUsers } = edition
const proxyLimitAuthorized = computed(() => edition.isProEdition && edition.maxAuthorized.value)
const { hiddenUserIds } = useUserListExtension()
const existingBusinessUserCount = ref<number | null>(null)
const createBlockedByQuota = computed(
  () => !currentUserId && isQuotaReached(existingBusinessUserCount.value, licenseMaxUsers.value)
)
const createQuotaNotice = computed(() => {
  if (existingBusinessUserCount.value == null || licenseMaxUsers.value == null) return null
  return buildResourceQuotaNotice('用户', existingBusinessUserCount.value, licenseMaxUsers.value)
})
const createQuotaTooltip = computed(() =>
  licenseMaxUsers.value != null ? buildQuotaLimitTooltip('用户', licenseMaxUsers.value, '新增') : ''
)
const loadBusinessUserCountForCreate = async () => {
  if (currentUserId || licenseMaxUsers.value == null) return
  try {
    const res = await getUserOptionsReq()
    const virtualIds = new Set([ANONYMOUS_ID, NEW_USER_TEMPLATE_ID, ...hiddenUserIds])
    existingBusinessUserCount.value = res.data.filter((user) => !virtualIds.has(user.id)).length
  } catch {
    return
  }
}

interface UserStorageSourceRow {
  storageSourceId: number
  storageSourceName?: string
  storageSourceType?: StorageTypeInfo
  storageTypeName?: string
  storageSourceEnable?: boolean
  rootPath: string
  enable: boolean
  permissions: string[]
  proxyLimitSpeed?: number | null
  proxyUploadLimitSpeed?: number | null
  proxyDownloadLimitConfigurable?: boolean
  proxyUploadLimitConfigurable?: boolean
  storageProxyLimitSpeed?: number | null
  storageProxyUploadLimitSpeed?: number | null
  storageSearchEnable?: boolean
  new?: boolean
}

interface UserEditData {
  id: number | null
  username: string
  nickname: string
  email: string | null
  password?: string
  availableLoginMethods?: string[]
  loginPolicy?: string
  emailVerified: boolean
  enable: boolean
  createTime: string
  defaultPermissions: string[]
  userStorageSourceList: UserStorageSourceRow[]
  roleId?: string
  ldapManaged?: boolean
}

type StorageSourceOption = Pick<
  StorageSourceAdminItem,
  'id' | 'name' | 'type' | 'enable' | 'searchEnable'
> & {
  proxyDownloadLimitConfigurable?: boolean | null
  proxyUploadLimitConfigurable?: boolean | null
  storageProxyLimitSpeed?: number | null
  storageProxyUploadLimitSpeed?: number | null
}

interface CopySourceStorageRow {
  storageSourceId: number
  permissions?: string[]
  rootPath?: string
  enable?: boolean
  proxyLimitSpeed?: number | null
  proxyUploadLimitSpeed?: number | null
  [key: string]: unknown
}

type CopyPermissionPayload =
  | {
      mode: 'default'
      sourceUser: Record<string, unknown>
      defaultPermissions: string[]
    }
  | {
      mode: 'storage'
      sourceUser: Record<string, unknown>
      fields: {
        permissions: boolean
        rootPath: boolean
        enable: boolean
        speedLimit: boolean
      }
      userStorageSourceList: CopySourceStorageRow[]
    }

const userForm = ref<UserEditData>({
  id: null,
  username: '',
  nickname: '',
  email: '',
  password: '',
  loginPolicy: 'inherit',
  emailVerified: false,
  enable: true,
  createTime: '',
  defaultPermissions: [],
  userStorageSourceList: [],
  roleId: '',
})

const sortedOrNull = (list?: string[] | null) => {
  if (!list) return null
  const sorted = [...list].sort()
  return sorted.every((value, index) => value === list[index]) ? null : sorted
}

let sortingPermissions = false
watch(
  () => [
    userForm.value.defaultPermissions,
    ...userForm.value.userStorageSourceList.map((row) => row.permissions),
  ],
  () => {
    if (sortingPermissions) return
    sortingPermissions = true
    try {
      const defaults = sortedOrNull(userForm.value.defaultPermissions)
      if (defaults) userForm.value.defaultPermissions = defaults
      userForm.value.userStorageSourceList.forEach((row) => {
        const sorted = sortedOrNull(row.permissions)
        if (sorted) row.permissions = sorted
      })
    } finally {
      sortingPermissions = false
    }
  },
  { flush: 'sync', immediate: true }
)

const loadingUser = ref(true)
const { dirty, markSaved, getSaved } = useSnapshotDirty(() => userForm.value, {
  paused: loadingUser,
})
const savedForm = computed(() => getSaved())
const fieldChanges = useSettingFieldChanges(userForm, getSaved, USER_ROW_FIELDS)
const { changed, revert } = fieldChanges
const { rowBinding, sectionChanged } = provideUserEditFieldChanges({
  rowState: fieldChanges.rowBinding,
  sections: USER_SECTION_ROWS,
  rowVisible: (name) => name !== 'email' || (userForm.value.id ?? 0) > 2,
})

const loadingExistingUser = computed(() => loadingUser.value && !!currentUserId)

const isAnonymousUser = computed(() => userForm.value?.id === ANONYMOUS_ID)
const userProfile = computed(() => resolveUserEditProfile(userForm.value))

const pageTitle = computed(() => {
  if (userForm.value?.id === NEW_USER_TEMPLATE_ID) return '新用户默认权限'
  if (isAnonymousUser.value) return '匿名访问权限'
  if (userProfile.value.title) return userProfile.value.title
  return currentUserId ? '用户设置' : '新增用户'
})

const displayName = computed(() => {
  const saved = getSaved()
  return saved?.nickname || saved?.username || userForm.value.username || ''
})

const headerTitle = computed(() => {
  const id = userForm.value.id
  if (!currentUserId || id === null || id <= ANONYMOUS_ID || userProfile.value.title) {
    return pageTitle.value
  }
  return displayName.value || pageTitle.value
})

const statusBadge = computed(() => {
  if (!currentUserId || loadingUser.value) return null
  const savedEnable = getSaved()?.enable ?? userForm.value.enable
  const enable = userForm.value.enable
  if (enable && savedEnable) return { type: 'success' as const, label: '已启用' }
  if (enable) return { type: 'primary' as const, label: '待启用' }
  return { type: 'warning' as const, label: savedEnable ? '待停用' : '已停用' }
})

const headerFacts = computed(() => {
  if (!currentUserId) return []
  const facts: { label: string; value: string }[] = []
  const saved = getSaved()
  const username = saved?.username || userForm.value.username
  if (username) facts.push({ label: '用户名', value: username })
  const created = userForm.value.createTime
  if (created) facts.push({ label: '创建于', value: String(created).slice(0, 10) })
  return facts
})

const isIdentityReadonly = computed(() => {
  if (isAnonymousUser.value) return true
  if (userProfile.value.identityReadonly) return true
  return false
})
const isCredentialReadonly = isIdentityReadonly
const passwordRequired = computed(() => {
  if (currentUserId) return false
  const policy = userForm.value.loginPolicy
  return policy == null || policy === 'inherit'
    ? storageConfigStore.globalConfig.passwordLoginEnable !== false
    : allowsLogin(policy, 'password')
})
const passwordTip = computed(() => {
  if (isAnonymousUser.value) return '匿名访问权限不支持设置或修改密码'
  if (userProfile.value.credentialTip) return userProfile.value.credentialTip
  if (passwordRequired.value) return `至少 ${minLength.value} 位`
  const tip = currentUserId ? '留空则不修改' : '留空则不设置密码'
  return `${tip}，至少 ${minLength.value} 位`
})

const showSecurity = computed(
  () => !userProfile.value.hideSecurityCredentials && (userForm.value.id ?? 0) > ANONYMOUS_ID
)
const securitySummary = ref<UserSecuritySummary | null>(null)

const storageRowKey = (row: UserStorageSourceRow) =>
  JSON.stringify([
    row.enable,
    row.rootPath,
    [...(row.permissions || [])].sort(),
    row.proxyLimitSpeed ?? null,
    row.proxyUploadLimitSpeed ?? null,
  ])

const savedRowKeys = computed(() => {
  const map = new Map<number, string>()
  const saved = savedForm.value
  saved?.userStorageSourceList.forEach((row) => map.set(row.storageSourceId, storageRowKey(row)))
  return map
})

const isRowChanged = (row: UserStorageSourceRow) => {
  const savedKey = savedRowKeys.value.get(row.storageSourceId)
  return savedKey !== undefined && savedKey !== storageRowKey(row)
}

const changedStorageCount = computed(
  () => userForm.value.userStorageSourceList.filter(isRowChanged).length
)
const accountChangedCount = computed(() => sectionChanged('user-edit-account'))
const unsavedCount = computed(
  () => accountChangedCount.value + changedStorageCount.value + (changed.value.defaults ? 1 : 0)
)
const openedStorageCount = computed(
  () => userForm.value.userStorageSourceList.filter((row) => row.enable).length
)

const permissionGroups = ref<PermissionGroup[]>([])

const securityNavSummary = (summary: UserSecuritySummary | null, parts: string[]) => {
  if (summary?.failed) return '加载失败'
  if (!summary?.loaded) return '加载中…'
  return parts.join(' · ') || '未绑定'
}

const navItems = computed(() => {
  const items = [
    {
      id: 'user-edit-account',
      label: '账号',
      icon: UserIcon,
      hue: 'blue' as AdminHue,
      changed: accountChangedCount.value > 0,
      summary: [
        userForm.value.enable ? '已启用' : '已停用',
        (userForm.value.id ?? 0) > ANONYMOUS_ID && userForm.value.email
          ? userForm.value.emailVerified
            ? '邮箱已验证'
            : '邮箱未验证'
          : '',
      ]
        .filter(Boolean)
        .join(' · '),
    },
    {
      id: 'user-edit-storage',
      label: '存储源授权',
      icon: CircleStackIcon,
      hue: 'emerald' as const,
      changed: changedStorageCount.value > 0,
      summary: `已开放 ${openedStorageCount.value} / ${userForm.value.userStorageSourceList.length}`,
    },
    {
      id: 'user-edit-defaults',
      label: '新存储源默认权限',
      icon: SparklesIcon,
      hue: 'violet' as const,
      changed: changed.value.defaults,
      summary: `默认授予 ${permissionGroups.value.flatMap((group) => group.permissions).filter((permission) => userForm.value.defaultPermissions.includes(permission.value)).length} 项`,
    },
  ]
  if (showSecurity.value && currentUserId) {
    const summary = securitySummary.value
    const parts = summary?.loaded
      ? [
          summary.twoFaEnabled ? '双因素已启用' : summary.twoFaConfigured ? '双因素未启用' : '',
          summary.passkeyCount ? `${summary.passkeyCount} 个 Passkey` : '',
          summary.ssoCount ? `${summary.ssoCount} 个外部账号` : '',
        ].filter(Boolean)
      : []
    items.push({
      id: 'user-edit-security',
      label: '安全凭证',
      icon: ShieldCheckIcon,
      hue: 'amber' as const,
      changed: false,
      summary: securityNavSummary(summary, parts),
    })
  }
  return loadingUser.value ? items.map((item) => ({ ...item, summary: '' })) : items
})

const goAddStorage = () => {
  router.push('/admin/storage-edit')
}

const showStorageRootPathPicker = ref(false)
const storageRootPathPickerRow = ref<UserStorageSourceRow | null>(null)

const openStorageRootPathPicker = (row: UserStorageSourceRow) => {
  storageRootPathPickerRow.value = row
  showStorageRootPathPicker.value = true
}

const loadStorageRootPathFolders = async (path: string) => {
  if (!storageRootPathPickerRow.value?.storageSourceId) return []
  const res = await browseStorageUserPermissionPathReq(
    storageRootPathPickerRow.value.storageSourceId,
    path
  )
  return res.data || []
}

const confirmStorageRootPathPicker = (path: string) => {
  if (storageRootPathPickerRow.value) {
    storageRootPathPickerRow.value.rootPath = path
  }
}

const loadUser = async () => {
  loadingUser.value = true
  try {
    if (currentUserId) {
      const res = await getUserInfoReq(currentUserId)
      const data = res.data as unknown as UserEditData
      if (!data.defaultPermissions) {
        data.defaultPermissions = []
      }
      data.userStorageSourceList?.forEach((item) => {
        if (item.permissions && item.permissions.includes('available')) {
          item.permissions.splice(item.permissions.indexOf('available'), 1)
        }
      })
      data.userStorageSourceList = data.userStorageSourceList || []
      data.password = ''
      userForm.value = data
    }
    await completeStorageSourceList()
    markSaved()
  } finally {
    loadingUser.value = false
  }
}

const completeStorageSourceList = async () => {
  const res = await loadStorageListReq()
  const storageSourceList = res.data as StorageSourceOption[]
  const userStorageSourceList = userForm.value.userStorageSourceList
  const storageSourceIdList = storageSourceList.map((item) => item.id)
  const userStorageSourceIdList = userStorageSourceList.map((item) => item.storageSourceId)
  const deleteStorageSourceIdList = userStorageSourceIdList.filter(
    (item) => !storageSourceIdList.includes(item)
  )
  const addStorageSourceIdList = storageSourceIdList.filter(
    (item) => !userStorageSourceIdList.includes(item)
  )
  deleteStorageSourceIdList.forEach((storageSourceId) => {
    const index = userStorageSourceList.findIndex(
      (item) => item.storageSourceId === storageSourceId
    )
    userStorageSourceList.splice(index, 1)
  })
  addStorageSourceIdList.forEach((storageSourceId) => {
    const storageSource = storageSourceList.find((item) => item.id === storageSourceId)
    if (!storageSource) return
    userStorageSourceList.push({
      storageSourceId: storageSource.id,
      storageSourceName: storageSource.name,
      rootPath: '/',
      enable: false,
      permissions: [],
      proxyLimitSpeed: null,
      proxyUploadLimitSpeed: null,
      proxyDownloadLimitConfigurable: storageSource.proxyDownloadLimitConfigurable === true,
      proxyUploadLimitConfigurable: storageSource.proxyUploadLimitConfigurable === true,
      new: true,
    })
  })
  userStorageSourceList.forEach((item) => {
    const storageSource = storageSourceList.find((source) => source.id === item.storageSourceId)
    if (storageSource) {
      item.storageSourceEnable = storageSource.enable
      item.storageSourceType = storageSource.type
      item.storageTypeName = storageSource.type?.description
      item.proxyDownloadLimitConfigurable = storageSource.proxyDownloadLimitConfigurable === true
      item.proxyUploadLimitConfigurable = storageSource.proxyUploadLimitConfigurable === true
      item.storageProxyLimitSpeed = storageSource.storageProxyLimitSpeed
      item.storageProxyUploadLimitSpeed = storageSource.storageProxyUploadLimitSpeed
      item.storageSearchEnable = storageSource.searchEnable === true
    }
  })
}

const loadPermissionGroups = () => {
  getPermissionSimpleGroupedListReq().then((res) => {
    permissionGroups.value = res.data
  })
}

const { templates, loadTemplates, resolveTemplate, guardTemplateApply, keepGrantablePro } =
  usePermissionTemplate(permissionGroups)

watch(
  licenseMaxUsers,
  (max) => {
    if (currentUserId || max == null) {
      existingBusinessUserCount.value = null
      return
    }
    void loadBusinessUserCountForCreate()
  },
  { immediate: true }
)

onMounted(() => {
  void focusFirstInput()
  loadUser()
  loadPermissionGroups()
  loadTemplates()
})

const showTemplateManager = ref(false)
const openTemplateManager = () => {
  showTemplateManager.value = true
}

const userStorageSourceTableRef = ref<TableInstance | null>(null)
const selectedRows = ref<UserStorageSourceRow[]>([])
const onSelectionChange = (rows: UserStorageSourceRow[]) => {
  selectedRows.value = rows
}
const clearSelection = () => {
  userStorageSourceTableRef.value?.clearSelection()
}

const setSelectedEnable = (enable: boolean) => {
  selectedRows.value.forEach((row) => (row.enable = enable))
  toast.success(`已${enable ? '开放' : '关闭'} ${selectedRows.value.length} 个存储源，记得保存`)
}

const applyTemplateToDefaults = (tpl: PermissionTemplate) => {
  const overwrite = userForm.value.defaultPermissions.length > 0 ? '当前的默认权限' : null
  guardTemplateApply(tpl, overwrite, () => {
    userForm.value.defaultPermissions = [...resolveTemplate(tpl)]
    toast.success(`已套用模板「${tpl.name}」`)
  })
}

const applyTemplateToSelectedStorages = (tpl: PermissionTemplate) => {
  const rows = selectedRows.value
  if (rows.length === 0) return
  const hasConfigured = rows.some((row) => getSize(row.permissions) > 0)
  guardTemplateApply(tpl, hasConfigured ? '选中存储源已配置的权限' : null, () => {
    const perms = resolveTemplate(tpl)
    rows.forEach((row) => (row.permissions = [...perms]))
    toast.success(`已对 ${rows.length} 个存储源套用模板「${tpl.name}」`)
  })
}

const storageKeyword = ref('')
const visibleStorageRows = computed(() => {
  const keyword = storageKeyword.value.trim().toLowerCase()
  const list = userForm.value.userStorageSourceList
  if (!keyword) return list
  return list.filter((row) =>
    [row.storageSourceName, row.storageTypeName].some((text) =>
      text?.toLowerCase().includes(keyword)
    )
  )
})

const allowUseCommon = computed({
  get: () =>
    visibleStorageRows.value.length > 0 && visibleStorageRows.value.every((item) => item.enable),
  set: (value: boolean) => {
    visibleStorageRows.value.forEach((item) => {
      item.enable = value
    })
  },
})

const permissionDialog = reactive<{
  visible: boolean
  target: PermissionDialogTarget
  rows: UserStorageSourceRow[]
  activeId: number | null
}>({
  visible: false,
  target: 'row',
  rows: [],
  activeId: null,
})

const openRowPermissionDialog = (row: UserStorageSourceRow) => {
  Object.assign(permissionDialog, {
    visible: true,
    target: 'row',
    rows: userForm.value.userStorageSourceList,
    activeId: row.storageSourceId,
  })
}

const openBatchPermissionDialog = () => {
  if (selectedRows.value.length === 0) return
  Object.assign(permissionDialog, {
    visible: true,
    target: 'batch',
    rows: [...selectedRows.value],
    activeId: null,
  })
}

const applyPermissions = (
  current: string[] | null | undefined,
  picked: string[],
  mode: PermissionApplyMode
): string[] => {
  const base = current ?? []
  if (mode === 'add') return [...new Set([...base, ...picked])]
  if (mode === 'remove') return base.filter((value) => !picked.includes(value))
  return [...picked]
}

const onPermissionDialogConfirm = ({ permissions, mode, changes }: PermissionDialogResult) => {
  if (permissionDialog.target === 'row') {
    changes.forEach((change) => {
      const row = userForm.value.userStorageSourceList.find(
        (item) => item.storageSourceId === change.storageSourceId
      )
      if (row) row.permissions = [...change.permissions]
    })
    if (changes.length > 1) toast.success(`已更新 ${changes.length} 个存储源的权限，记得保存`)
    return
  }
  permissionDialog.rows.forEach((row) => {
    row.permissions = applyPermissions(row.permissions, permissions, mode)
  })
  toast.success(`已更新 ${permissionDialog.rows.length} 个存储源的权限，记得保存`)
  clearSelection()
}

const resetToSaved = () => {
  const saved = getSaved()
  if (!saved) return
  userForm.value = saved
  clearSelection()
  adminUserFormRef.value?.clearValidate()
  toast.info('已恢复为保存前状态')
}

const saveLoading = ref(false)
const adminUserFormRef = ref<FormInstance | null>(null)

const saveAction = async () => {
  if (saveLoading.value) return
  if (createBlockedByQuota.value) {
    toast.warning(createQuotaTooltip.value)
    return
  }
  saveLoading.value = true
  try {
    const grants = currentUserId
      ? userForm.value.userStorageSourceList.filter(isRowChanged)
      : userForm.value.userStorageSourceList
    for (const [index, item] of grants.entries()) {
      const error = validateRootPathTemplate(
        item.rootPath,
        userForm.value.username,
        canUseRootPathVariables(userForm.value.id)
      )
      if (error) {
        toast.error(`${item.storageSourceName || `第 ${index + 1} 个存储源`}：${error}`)
        return
      }
    }
    await submitUser(grants)
  } finally {
    saveLoading.value = false
  }
}

const submitUser = async (grants: UserStorageSourceRow[]) => {
  if (isCredentialReadonly.value) {
    userForm.value.password = ''
  }
  const valid = await adminUserFormRef.value?.validate().catch(() => false)
  if (!valid) return
  if (userForm.value.loginPolicy === '') return toast.warning('请至少选择一种登录方式')
  const payload = {
    ...userForm.value,
    loginPolicy:
      currentUserId && userForm.value.loginPolicy === getSaved()?.loginPolicy
        ? undefined
        : userForm.value.loginPolicy,
    password: allowsLogin(userForm.value.loginPolicy, 'password') ? userForm.value.password : '',
    userStorageSourceList:
      currentUserId && !grants.length
        ? undefined
        : grants.map((row) => ({
            storageSourceId: row.storageSourceId,
            rootPath: row.rootPath,
            enable: row.enable,
            permissions: row.permissions,
            proxyLimitSpeed: row.proxyLimitSpeed,
            proxyUploadLimitSpeed: row.proxyUploadLimitSpeed,
          })),
  }
  const res = await saveOrUpdateUserReq(payload, currentUserId || undefined)
  toast.success('保存成功')
  const userId = res.data.id
  if (String(userId) !== currentUserId) {
    markSaved()
    router.push('/admin/user-edit/' + userId)
  } else {
    await loadUser()
  }
}

useUnsavedChangesGuard(dirty, {
  loading: loadingUser,
  saving: saveLoading,
  save: saveAction,
})

const rules = ref<FormRules>({
  username: [
    { required: true, message: '请输入用户名' },
    { min: 1, max: 255, message: '长度需为 1–255 个字符', trigger: 'blur' },
    {
      validator: (_rule, value, callback) => {
        if (value === undefined || value === null || value === '') {
          callback()
          return
        }
        const params = {
          id: userForm.value.id,
          username: value,
        }
        checkUsernameDuplicateReq(params)
          .then((res) => {
            if (res.data) {
              callback(new Error('该用户名已存在，请修改。'))
            } else {
              callback()
            }
          })
          .catch((error) => {
            callback(new Error(getErrorMessage(error, '用户名校验失败，请重试')))
          })
      },
    },
  ],
  password: [
    createPasswordStrengthRule(
      () => minStrength.value,
      () => minLength.value,
      ADMIN_PASSWORD_MAX_LENGTH
    ),
  ],
  email: [{ type: 'email', message: '邮箱格式不正确', trigger: 'blur' }],
})

function canConfigProxyLimit(row: UserStorageSourceRow) {
  return row.proxyDownloadLimitConfigurable === true
}

function canConfigProxyUploadLimit(row: UserStorageSourceRow) {
  return row.proxyUploadLimitConfigurable === true
}

const showCopyDefaultDialog = ref(false)
const showCopyStorageDialog = ref(false)

const openCopyStoragePermissionDialog = () => {
  showCopyStorageDialog.value = true
}

const sanitizePermissions = (permissions?: string[] | null) =>
  (permissions || []).filter((value) => value !== 'available')

const warnSkippedPro = (names: string[]) => {
  const unique = [...new Set(names)]
  if (unique.length === 0) return
  toast.warning(`未获得 Pro 授权，已跳过复制来的 Pro 权限：${unique.join('、')}`)
}

const handleCopyPermissionConfirm = (payload: CopyPermissionPayload) => {
  if (payload.mode === 'default') {
    const { kept, skipped } = keepGrantablePro(
      sanitizePermissions(payload.defaultPermissions),
      userForm.value.defaultPermissions
    )
    userForm.value.defaultPermissions = kept
    toast.success(`已从「${payload.sourceUser.username}」复制默认权限`)
    warnSkippedPro(skipped)
    return
  }
  const skippedPro: string[] = []

  const { fields, userStorageSourceList: sourceList } = payload
  const sourceMap = new Map(
    (sourceList || []).map((item): [number, CopySourceStorageRow] => [item.storageSourceId, item])
  )
  let matched = 0
  let skipped = 0
  userForm.value.userStorageSourceList.forEach((row) => {
    const source = sourceMap.get(row.storageSourceId)
    if (!source) {
      skipped += 1
      return
    }
    matched += 1
    if (fields.permissions) {
      const { kept, skipped: lockedNames } = keepGrantablePro(
        sanitizePermissions(source.permissions),
        row.permissions || []
      )
      row.permissions = kept
      skippedPro.push(...lockedNames)
    }
    if (fields.rootPath) {
      row.rootPath = source.rootPath as string
    }
    if (fields.enable) {
      row.enable = source.enable as boolean
    }
    if (fields.speedLimit && proxyLimitAuthorized.value) {
      row.proxyLimitSpeed = source.proxyLimitSpeed
      row.proxyUploadLimitSpeed = source.proxyUploadLimitSpeed
    }
  })

  let message = `已从「${payload.sourceUser.username}」复制 ${matched} 个存储源的权限配置`
  if (skipped > 0) {
    message += `，跳过 ${skipped} 个`
  }
  toast.success(message)
  warnSkippedPro(skippedPro)
}

const ElTableColumn = TableColumn<UserStorageSourceRow>
</script>

<style lang="scss" scoped>
.el-form {
  // 仅用于覆盖浏览器自动填充（autofill）的默认背景色，避免影响 el-input focus 时的边框样式
  :deep(.el-input input:-internal-autofill-selected),
  :deep(.el-input input:-webkit-autofill) {
    box-shadow: 0 0 0 1000px rgb(var(--zf-surface-rgb)) inset;
    transition: background-color 1000s ease-out 0.5s;
  }
}

.zf-user-edit-layout {
  @apply flex flex-col gap-4;

  @screen lg {
    @apply grid items-start gap-7;
    grid-template-columns: 13rem minmax(0, 1fr);
  }
}

.zf-user-edit-facts {
  @apply m-0 flex flex-wrap gap-x-[22px] gap-y-1.5 text-[13px] leading-5;
}

.zf-user-edit-facts__item {
  @apply flex items-center gap-1.5;

  dt {
    @apply text-secondary;
  }

  dd {
    @apply m-0 font-medium text-regular;
  }
}

.zf-user-edit-unsaved {
  @apply flex items-center gap-1.5 rounded-zf-md bg-zp/5 px-3 py-2 text-xs text-zp;
}

.zf-user-edit-unsaved__dot {
  @apply inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-zp;
}

.zf-user-edit-defaults {
  @apply px-5 pb-1;
}

.zf-user-storage-toolbar {
  @apply flex min-h-[3.25rem] flex-wrap items-center gap-2 border-b border-zf-edge px-5 py-2.5;
}

.zf-user-storage-search {
  @apply w-56 max-sm:flex-1;
}

.zf-user-storage-toolbar--selected {
  @apply bg-zp/5;
}
</style>

<route lang="yaml">
meta:
  layout: admin
  name: 用户设置
</route>
