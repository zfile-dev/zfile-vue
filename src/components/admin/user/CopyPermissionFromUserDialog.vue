<template>
  <ZDialog
    v-model="visible"
    :show-full-btn="mode === 'storage'"
    append-to-body
    :title="mode === 'default' ? '从其他用户复制默认权限' : '从其他用户复制'"
    :subtitle="subtitle"
    :icon="DocumentDuplicateIcon"
    icon-tone="success"
    :size="mode === 'storage' ? 'lg' : 'sm'"
    dialog-class="zf-dialog-max-w-95"
    top="5vh"
  >
    <div class="space-y-5">
      <section>
        <div class="zf-copy-section-title">复制自</div>
        <el-popover
          v-model:visible="pickerOpen"
          trigger="click"
          placement="bottom-start"
          :width="pickerWidth"
          :show-arrow="false"
          :offset="6"
          popper-class="zf-copy-user-popper"
          @after-enter="focusSearch"
          @after-leave="keyword = ''"
        >
          <template #reference>
            <button
              ref="pickerRef"
              type="button"
              class="zf-copy-picker"
              :class="{ 'zf-copy-picker--open': pickerOpen }"
              aria-haspopup="dialog"
              :aria-expanded="pickerOpen"
            >
              <span v-if="selectedUser" class="zf-copy-user">
                <span class="zf-copy-user__name">
                  {{ selectedUser.nickname || selectedUser.username }}
                  <span v-if="selectedUser.nickname" class="zf-copy-user__login">
                    {{ selectedUser.username }}
                  </span>
                </span>
                <span class="zf-copy-user__meta">{{ userMeta(selectedUser) }}</span>
              </span>
              <span v-else class="flex-1 text-left text-sm text-placeholder">
                {{ loadingUsers ? '正在加载用户…' : '选择要复制的用户' }}
              </span>
              <i-heroicons-chevron-down
                class="zf-copy-picker__chevron h-4 w-4 shrink-0 text-secondary"
                aria-hidden="true"
              />
            </button>
          </template>

          <el-input
            ref="searchRef"
            v-model="keyword"
            placeholder="搜索昵称、用户名或邮箱"
            clearable
            aria-label="搜索用户"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded="true"
            :aria-controls="listboxId"
            :aria-activedescendant="highlightIndex >= 0 ? optionId(highlightIndex) : undefined"
            @keydown="onSearchKeydown"
          >
            <template #prefix>
              <i-heroicons-magnifying-glass class="h-4 w-4" aria-hidden="true" />
            </template>
          </el-input>
          <div class="zf-copy-pick-count">
            {{ keyword ? `匹配 ${filteredUsers.length} 个` : `共 ${userOptions.length} 个用户` }}
          </div>
          <div :id="listboxId" class="zf-copy-pick-list" role="listbox" aria-label="可复制的用户">
            <button
              v-for="(user, index) in filteredUsers"
              :id="optionId(index)"
              :key="user.id"
              type="button"
              role="option"
              class="zf-copy-pick-option"
              :class="{
                'zf-copy-pick-option--active': index === highlightIndex,
                'zf-copy-pick-option--selected': user.id === selectedUserId,
              }"
              :aria-selected="user.id === selectedUserId"
              @click="pickUser(user)"
              @mouseenter="highlightIndex = index"
            >
              <span class="zf-copy-user">
                <span class="zf-copy-user__name">
                  {{ user.nickname || user.username }}
                  <span v-if="user.nickname" class="zf-copy-user__login">{{ user.username }}</span>
                </span>
                <span class="zf-copy-user__meta">{{ userMeta(user) }}</span>
              </span>
              <i-heroicons-check
                v-if="user.id === selectedUserId"
                class="h-4 w-4 shrink-0 text-zp"
                aria-hidden="true"
              />
            </button>
            <div v-if="!filteredUsers.length" class="zf-copy-pick-empty">
              {{ keyword ? `没有找到“${keyword}”，试试用户名或邮箱` : '没有其他用户' }}
            </div>
          </div>
        </el-popover>
      </section>

      <section v-if="mode === 'storage'">
        <div class="zf-copy-section-title">复制哪些内容</div>
        <div class="flex flex-wrap gap-x-6 gap-y-2">
          <el-checkbox v-model="fields.permissions">权限</el-checkbox>
          <el-checkbox v-model="fields.rootPath">根目录</el-checkbox>
          <el-checkbox v-model="fields.enable">是否开放</el-checkbox>
          <el-checkbox v-if="canCopySpeedLimit" v-model="fields.speedLimit">代理限速</el-checkbox>
        </div>
        <div v-if="!hasSelectedField" class="mt-1.5 text-xs text-warning">
          至少勾选一项要复制的内容
        </div>
      </section>

      <section v-if="mode === 'storage'">
        <div class="zf-copy-section-title">
          复制到哪些存储源
          <span v-if="sourceDetail" class="text-xs font-normal tabular-nums text-secondary">
            已选 {{ previewHitCount }} / {{ availableIds.length }} 个可复制
          </span>
          <span class="flex-1"></span>
          <template v-if="sourceDetail && availableIds.length">
            <el-button link type="primary" size="small" @click="pickTargets('all')">全选</el-button>
            <el-button link type="primary" size="small" @click="pickTargets('none')">
              全不选
            </el-button>
            <el-button
              v-if="enabledIds.length"
              link
              type="primary"
              size="small"
              @click="pickTargets('enabled')"
            >
              只选{{ sourceName }}已开放的
            </el-button>
          </template>
        </div>
        <div v-loading="loadingDetail" class="zf-copy-plan">
          <template v-if="sourceDetail">
            <div class="zf-copy-plan__row zf-copy-plan__row--head">
              <el-checkbox
                :model-value="allPicked"
                :indeterminate="previewHitCount > 0 && !allPicked"
                :disabled="!availableIds.length"
                aria-label="全选可复制的存储源"
                @change="pickTargets(allPicked ? 'none' : 'all')"
              />
              <span>存储源</span>
              <span>当前</span>
              <span></span>
              <span>复制后</span>
            </div>
            <div
              v-for="row in previewRows"
              :key="row.storageSourceId"
              class="zf-copy-plan__row"
              :class="{ 'zf-copy-plan__row--off': !row.available }"
            >
              <el-checkbox
                :model-value="row.hit"
                :disabled="!row.available"
                :aria-label="`复制到 ${row.name}`"
                @change="toggleTarget(row.storageSourceId)"
              />
              <span class="flex min-w-0 items-center gap-2">
                <AdminStorageTypeIcon
                  v-if="row.type"
                  :type="row.type"
                  :inactive="row.inactive"
                  :size="18"
                />
                <span class="truncate text-primary">{{ row.name }}</span>
              </span>
              <span class="zf-copy-plan__value">
                <template v-for="(part, index) in row.current" :key="index">
                  <template v-if="index > 0"> · </template>
                  <span :class="{ 'font-mono': part.mono }">{{ part.text }}</span>
                </template>
                <template v-if="!row.current.length">—</template>
              </span>
              <i-heroicons-arrow-right class="h-3.5 w-3.5 text-placeholder" aria-hidden="true" />
              <span class="zf-copy-plan__value">
                <template v-if="!row.available">{{ sourceName }}没有配置，保持不变</template>
                <template v-else-if="!row.hit">不复制，保持不变</template>
                <template v-else-if="!row.after.length">未选择要复制的内容</template>
                <template v-else>
                  <template v-for="(part, index) in row.after" :key="index">
                    <template v-if="index > 0"> · </template>
                    <b
                      v-if="part.changed"
                      class="zf-copy-plan__changed"
                      :class="{ 'font-mono': part.mono }"
                      >{{ part.text }}</b
                    >
                    <span v-else :class="{ 'font-mono': part.mono }">{{ part.text }}</span>
                  </template>
                </template>
              </span>
            </div>
          </template>
          <div v-else class="zf-copy-plan__empty">
            选择用户后，这里会列出每个存储源复制前后的变化
          </div>
        </div>
      </section>

      <section v-if="mode === 'default' && isUserSelected(selectedUserId)">
        <div class="zf-copy-section-title">
          复制后的默认权限
          <span v-if="sourceDetail" class="ml-1 text-xs font-normal text-secondary">
            共 {{ sourceDefaultPermissionNames.length }} 项
          </span>
        </div>
        <div v-loading="loadingDetail" class="zf-copy-plan min-h-[3.5rem] p-3">
          <template v-if="sourceDetail">
            <div v-if="sourceDefaultPermissionGroups.length" class="space-y-2.5">
              <div v-for="group in sourceDefaultPermissionGroups" :key="group.category">
                <div class="mb-1 flex items-center gap-1 text-xs font-medium text-secondary">
                  <span>{{ group.label }}</span>
                  <el-tag v-if="group.category === 'SECURITY'" type="info" size="small">
                    敏感
                  </el-tag>
                </div>
                <div class="flex flex-wrap gap-1.5">
                  <span v-for="perm in group.permissions" :key="perm.value" class="zf-copy-chip">
                    {{ perm.name }}
                  </span>
                </div>
              </div>
            </div>
            <div v-else class="text-xs text-secondary">该用户没有默认权限</div>
          </template>
        </div>
      </section>
    </div>

    <template #footer>
      <div class="flex w-full flex-wrap items-center justify-end gap-2">
        <span class="mr-auto text-sm text-secondary">确定后仍需点「保存」才会生效</span>
        <el-button @click="visible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="loadingDetail"
          :disabled="!canConfirm"
          @click="onConfirm"
        >
          {{ confirmText }}
        </el-button>
      </div>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import type { StorageTypeInfo } from '~/types/admin/storage'
import type { PropType } from 'vue'
import type { InputInstance } from 'element-plus'
import { getUserListReq, getUserInfoReq } from '~/api/admin/admin-user'
import { confirmActiveContentPermission } from '~/utils/active-content-permission'
import AdminStorageTypeIcon from '~/components/admin/shared/AdminStorageTypeIcon.vue'
import { usePermissionTemplate } from '~/composables/admin/usePermissionTemplate'
import useEdition from '~/composables/useEdition'
import DocumentDuplicateIcon from '~icons/heroicons/document-duplicate'

type UserId = number | string

interface CopySourcePermissionItem {
  value: string
  name: string
}

interface CopySourcePermissionGroup {
  category: string
  label: string
  permissions?: CopySourcePermissionItem[]
}

interface CopySourceUserOption {
  id: UserId
  username: string
  nickname?: string
  email?: string | null
  defaultPermissions?: string[]
  userStorageSourceList?: { enable?: boolean; permissions?: string[] }[]
}

interface CopyTargetStorageItem {
  storageSourceId: number
  storageSourceName?: string
  storageSourceType?: StorageTypeInfo
  storageSourceEnable?: boolean
  permissions?: string[]
  rootPath?: string
  enable?: boolean
  proxyLimitSpeed?: number | null
  proxyUploadLimitSpeed?: number | null
}

interface CopyPlanPart {
  text: string
  changed?: boolean
  mono?: boolean
}

interface CopySourceStorageItem {
  storageSourceId: number
  storageSourceName?: string
  permissions?: string[]
  [key: string]: unknown
}

interface CopySourceUserDetail {
  defaultPermissions?: string[]
  userStorageSourceList?: CopySourceStorageItem[]
  [key: string]: unknown
}

interface CopyPermissionFields {
  permissions: boolean
  rootPath: boolean
  enable: boolean
  speedLimit: boolean
}

type CopyPermissionConfirmPayload =
  | {
      mode: 'default'
      sourceUser: CopySourceUserDetail
      defaultPermissions: string[]
    }
  | {
      mode: 'storage'
      sourceUser: CopySourceUserDetail
      fields: CopyPermissionFields
      userStorageSourceList: CopySourceStorageItem[]
    }

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
  mode: {
    type: String,
    default: 'default',
  },
  excludeUserId: {
    type: [Number, String] as PropType<UserId | null>,
    default: null,
  },
  permissionGroups: {
    type: Array as PropType<CopySourcePermissionGroup[]>,
    default: () => [],
  },
  targetStorageList: {
    type: Array as PropType<CopyTargetStorageItem[]>,
    default: () => [],
  },
  targetName: {
    type: String,
    default: '',
  },
  currentDefaultPermissions: {
    type: Array as PropType<string[]>,
    default: () => [],
  },
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  confirm: [payload: CopyPermissionConfirmPayload]
}>()

const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val),
})

const userOptions = ref<CopySourceUserOption[]>([])
const loadingUsers = ref(false)
const selectedUserId = ref<UserId | null>(null)
const sourceDetail = ref<CopySourceUserDetail | null>(null)
const loadingDetail = ref(false)
const skippedStorageIds = ref<number[]>([])

const keyword = ref('')
const pickerOpen = ref(false)
const pickerRef = ref<HTMLElement | null>(null)
const searchRef = ref<InputInstance | null>(null)
const highlightIndex = ref(-1)
const listboxId = `zf-copy-users-${useId()}`
const optionId = (index: number) => `${listboxId}-${index}`
const { width: pickerElWidth } = useElementSize(pickerRef)
const pickerWidth = computed(() => Math.max(Math.round(pickerElWidth.value) + 2, 280))

const isUserSelected = (value: UserId | null | undefined): value is UserId =>
  value !== null && value !== undefined && value !== ''

const { isProEdition, maxAuthorized } = useEdition()
const canCopySpeedLimit = computed(() => isProEdition && maxAuthorized.value)

const fields = ref<CopyPermissionFields>({
  permissions: true,
  rootPath: true,
  enable: false,
  speedLimit: false,
})

watch(canCopySpeedLimit, (allowed) => {
  if (!allowed) fields.value.speedLimit = false
})

const subtitle = computed(() => {
  const who = props.targetName || '当前用户'
  return props.mode === 'default'
    ? `把另一个用户的新存储源默认权限复制给 ${who}`
    : `把另一个用户的存储源配置复制给 ${who}`
})

const hasSelectedField = computed(
  () =>
    fields.value.permissions ||
    fields.value.rootPath ||
    fields.value.enable ||
    (canCopySpeedLimit.value && fields.value.speedLimit)
)

const selectedUser = computed(
  () => userOptions.value.find((user) => user.id === selectedUserId.value) ?? null
)

const permissionNameMap = computed(() => {
  const map: Record<string, string> = {}
  props.permissionGroups.forEach((group) => {
    ;(group.permissions || []).forEach((item) => {
      map[item.value] = item.name
    })
  })
  return map
})

const { keepGrantablePro } = usePermissionTemplate(toRef(props, 'permissionGroups'))

const sourceDefaultGrantable = computed(
  () =>
    keepGrantablePro(
      ((sourceDetail.value && sourceDetail.value.defaultPermissions) || []).filter(
        (value) => value !== 'available'
      ),
      props.currentDefaultPermissions
    ).kept
)

const sourceDefaultPermissionNames = computed(() =>
  sourceDefaultGrantable.value.map((value) => permissionNameMap.value[value] || value)
)

const sourceDefaultPermissionGroups = computed(() => {
  const owned = new Set(sourceDefaultGrantable.value)
  return props.permissionGroups
    .map((group) => ({
      category: group.category,
      label: group.label,
      permissions: (group.permissions || []).filter((perm) => owned.has(perm.value)),
    }))
    .filter((group) => group.permissions.length > 0)
})

const sourceStorageList = computed(() => {
  return (sourceDetail.value && sourceDetail.value.userStorageSourceList) || []
})

const filteredUsers = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  if (!q) return userOptions.value
  return userOptions.value.filter((user) =>
    [user.username, user.nickname, user.email].some((text) => text?.toLowerCase().includes(q))
  )
})

watch(filteredUsers, () => {
  highlightIndex.value = -1
})

const configuredStorageCount = (user: CopySourceUserOption) =>
  (user.userStorageSourceList || []).length

const defaultPermissionCount = (user: CopySourceUserOption) =>
  (user.defaultPermissions || []).filter((v) => v !== 'available').length

const userMeta = (user: CopySourceUserOption) => {
  let summary: string
  if (props.mode === 'default') {
    const count = defaultPermissionCount(user)
    summary = count ? `默认 ${count} 项权限` : '没有默认权限'
  } else {
    const count = configuredStorageCount(user)
    summary = count ? `配置了 ${count} 个存储源` : '没有存储源配置'
  }
  return [user.email, summary].filter(Boolean).join(' · ')
}

const sourceMap = computed(
  () => new Map(sourceStorageList.value.map((item) => [item.storageSourceId, item]))
)

const cleanPermissions = (list?: string[]) => (list || []).filter((v) => v !== 'available')

const samePermissions = (a?: string[], b?: string[]) => {
  const left = cleanPermissions(a)
  const right = cleanPermissions(b)
  return left.length === right.length && left.every((v) => right.includes(v))
}

type SpeedLimit = number | null | undefined

const speedText = (value: SpeedLimit) => {
  if (value === null || value === undefined) return '继承'
  if (value === 0) return '不限速'
  if (value >= 1024 && value % 1024 === 0) return `${value / 1024} MB/s`
  return `${value} KB/s`
}

const speedPair = (down: SpeedLimit, up: SpeedLimit) => {
  const d = speedText(down)
  const u = speedText(up)
  return d === u ? `限速${d}` : `↓${d} ↑${u}`
}

type CopyPlanKey = 'permissions' | 'rootPath' | 'enable' | 'speedLimit'

const describe = (item: CopyTargetStorageItem | CopySourceStorageItem) => {
  const parts: (CopyPlanPart & { key: CopyPlanKey })[] = []
  if (fields.value.permissions) {
    const count = cleanPermissions(item.permissions as string[]).length
    parts.push({ key: 'permissions', text: `${count} 项` })
  }
  if (fields.value.rootPath) {
    parts.push({ key: 'rootPath', text: String(item.rootPath || '/'), mono: true })
  }
  if (fields.value.enable) parts.push({ key: 'enable', text: item.enable ? '开放' : '关闭' })
  if (canCopySpeedLimit.value && fields.value.speedLimit) {
    const down = item.proxyLimitSpeed as SpeedLimit
    const up = item.proxyUploadLimitSpeed as SpeedLimit
    parts.push({ key: 'speedLimit', text: speedPair(down, up) })
  }
  return parts
}

const previewRows = computed(() =>
  props.targetStorageList.map((target) => {
    const source = sourceMap.value.get(target.storageSourceId)
    const hit = !!source && !skippedStorageIds.value.includes(target.storageSourceId)
    const current = describe(target)
    const currentText = Object.fromEntries(current.map((part) => [part.key, part.text]))
    const grantable = source
      ? keepGrantablePro(cleanPermissions(source.permissions), cleanPermissions(target.permissions))
          .kept
      : []
    const after = source
      ? describe({ ...source, permissions: grantable }).map((part) => ({
          ...part,
          changed:
            part.key === 'permissions'
              ? !samePermissions(grantable, target.permissions)
              : part.text !== currentText[part.key],
        }))
      : []
    return {
      storageSourceId: target.storageSourceId,
      name: target.storageSourceName || `#${target.storageSourceId}`,
      type: target.storageSourceType?.key,
      inactive: target.storageSourceEnable === false,
      available: !!source,
      hit,
      current,
      after,
    }
  })
)

const availableIds = computed(() =>
  previewRows.value.filter((row) => row.available).map((row) => row.storageSourceId)
)

const enabledIds = computed(() =>
  availableIds.value.filter((id) => sourceMap.value.get(id)?.enable)
)

const sourceName = computed(() => {
  const user = selectedUser.value
  return user ? user.nickname || user.username : '源用户'
})

const previewHitCount = computed(() => previewRows.value.filter((row) => row.hit).length)

const allPicked = computed(
  () => availableIds.value.length > 0 && previewHitCount.value === availableIds.value.length
)

const pickTargets = (scope: 'all' | 'none' | 'enabled') => {
  const keep = scope === 'all' ? availableIds.value : scope === 'enabled' ? enabledIds.value : []
  skippedStorageIds.value = availableIds.value.filter((id) => !keep.includes(id))
}

const canConfirm = computed(() => {
  if (!isUserSelected(selectedUserId.value) || !sourceDetail.value) return false
  if (props.mode === 'storage') {
    if (!hasSelectedField.value) return false
    if (previewHitCount.value === 0) return false
  }
  return true
})

const confirmText = computed(() => {
  if (props.mode === 'storage' && sourceDetail.value) {
    return `复制到 ${previewHitCount.value} 个存储源`
  }
  return '确认复制'
})

const toggleTarget = (id: number) => {
  const list = skippedStorageIds.value
  skippedStorageIds.value = list.includes(id) ? list.filter((v) => v !== id) : [...list, id]
}

const loadUsers = () => {
  loadingUsers.value = true
  getUserListReq({})
    .then((res) => {
      let list: CopySourceUserOption[] = res.data || []
      if (props.excludeUserId !== null && props.excludeUserId !== undefined) {
        list = list.filter((item) => String(item.id) !== String(props.excludeUserId))
      }
      userOptions.value = list
    })
    .finally(() => {
      loadingUsers.value = false
    })
}

const loadDetail = (userId: UserId) => {
  sourceDetail.value = null
  skippedStorageIds.value = []
  loadingDetail.value = true
  getUserInfoReq(userId)
    .then((res) => {
      if (selectedUserId.value === userId) sourceDetail.value = res.data
    })
    .finally(() => {
      loadingDetail.value = false
    })
}

const pickUser = (user: CopySourceUserOption) => {
  pickerOpen.value = false
  if (user.id === selectedUserId.value) return
  selectedUserId.value = user.id
  loadDetail(user.id)
}

const focusSearch = () => {
  searchRef.value?.focus()
}

const onSearchKeydown = (event: Event | KeyboardEvent) => {
  if (!(event instanceof KeyboardEvent)) return
  const list = filteredUsers.value
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    if (!list.length) return
    const step = event.key === 'ArrowDown' ? 1 : -1
    highlightIndex.value =
      highlightIndex.value < 0
        ? step === 1
          ? 0
          : list.length - 1
        : (highlightIndex.value + step + list.length) % list.length
  } else if (event.key === 'Enter') {
    const user = list[highlightIndex.value]
    if (user) pickUser(user)
  } else if (event.key === 'Escape') {
    pickerOpen.value = false
  }
}

const reset = () => {
  selectedUserId.value = null
  sourceDetail.value = null
  keyword.value = ''
  pickerOpen.value = false
  skippedStorageIds.value = []
  fields.value = {
    permissions: true,
    rootPath: true,
    enable: false,
    speedLimit: false,
  }
}

watch(visible, (val) => {
  if (val) {
    reset()
    loadUsers()
  }
})

const onConfirm = async () => {
  if (!canConfirm.value || !sourceDetail.value) {
    return
  }
  if (props.mode === 'default') {
    if (!(await confirmActiveContentPermission(sourceDetail.value.defaultPermissions || [], []))) {
      return
    }
    emit('confirm', {
      mode: 'default',
      sourceUser: sourceDetail.value,
      defaultPermissions: sourceDetail.value.defaultPermissions || [],
    })
  } else {
    const pickedIds = previewRows.value.filter((row) => row.hit).map((row) => row.storageSourceId)
    const selectedSource = sourceStorageList.value.filter((item) =>
      pickedIds.includes(item.storageSourceId)
    )
    if (
      fields.value.permissions &&
      !(await confirmActiveContentPermission(
        selectedSource.flatMap((item) => item.permissions || []),
        []
      ))
    ) {
      return
    }
    emit('confirm', {
      mode: 'storage',
      sourceUser: sourceDetail.value,
      fields: {
        ...fields.value,
        speedLimit: canCopySpeedLimit.value && fields.value.speedLimit,
      },
      userStorageSourceList: selectedSource,
    })
  }
  visible.value = false
}
</script>

<style scoped>
.zf-copy-section-title {
  @apply mb-2 flex min-h-6 flex-wrap items-center gap-x-2 text-sm font-semibold text-primary;
}

.zf-copy-picker {
  @apply flex w-full cursor-pointer items-center gap-2.5 rounded-zf-md border border-border bg-surface px-3 py-2 text-left transition-colors hover:border-zp focus-visible:border-zp focus-visible:outline-none;
}

.zf-copy-picker--open {
  @apply border-zp;
}

.zf-copy-picker--open .zf-copy-picker__chevron {
  @apply rotate-180;
}

.zf-copy-user {
  @apply flex min-w-0 flex-1 flex-col;
}

.zf-copy-user__name {
  @apply truncate text-sm font-medium text-primary;
}

.zf-copy-user__login {
  @apply ml-1 font-mono text-xs font-normal text-secondary;
}

.zf-copy-user__meta {
  @apply truncate text-xs text-secondary;
}

.zf-copy-pick-count {
  @apply px-2 pb-1.5 pt-2 text-xs text-secondary;
}

.zf-copy-pick-list {
  @apply max-h-[232px] overflow-y-auto;
}

.zf-copy-pick-option {
  @apply flex w-full cursor-pointer items-center gap-2.5 rounded-zf-md px-2 py-1.5 text-left transition-colors;
}

.zf-copy-pick-option--active {
  @apply bg-zf-hover;
}

.zf-copy-pick-option--selected {
  @apply bg-zp/10;
}

.zf-copy-pick-option:disabled {
  @apply cursor-not-allowed bg-transparent;
}

.zf-copy-pick-option:disabled .zf-copy-user__name {
  @apply text-secondary;
}

.zf-copy-pick-empty {
  @apply px-2 py-6 text-center text-sm text-secondary;
}

.zf-copy-plan {
  @apply overflow-hidden rounded-zf-md border border-border;
}

.zf-copy-plan__row {
  @apply grid items-center gap-2.5 border-b border-zf-edge px-3 py-2 text-sm last:border-b-0;
  grid-template-columns: 20px minmax(0, 1.1fr) minmax(0, 1fr) 14px minmax(0, 1.25fr);
}

.zf-copy-plan__row--head {
  @apply bg-zf-tile py-1.5 text-xs text-secondary;
}

.zf-copy-plan__row--off .zf-copy-plan__value {
  @apply text-placeholder;
}

.zf-copy-plan__row :deep(.el-checkbox) {
  @apply h-5;
}

.zf-copy-plan__value {
  @apply min-w-0 truncate text-xs tabular-nums text-secondary;
}

.zf-copy-plan__changed {
  @apply font-medium text-primary;
}

.zf-copy-plan__empty {
  @apply px-3 py-6 text-center text-sm text-secondary;
}

.zf-copy-chip {
  @apply rounded-zf-sm border border-border px-2 py-1 text-xs leading-none text-regular;
}
</style>

<style>
.zf-copy-user-popper.el-popover.el-popper {
  @apply rounded-zf-lg p-2;
}
</style>
