<template>
  <ZDialog
    v-model="visible"
    title="批量设置权限"
    size="lg"
    append-to-body
    destroy-on-close
    :form-data="form"
    :form-loading="loading"
    :before-close="beforeClose"
  >
    <el-skeleton v-if="loading" :rows="6" animated />
    <div v-else-if="loadError" class="text-danger" role="alert">
      {{ loadError }} <button type="button" class="link" @click="load">重试</button>
    </div>
    <div v-else class="space-y-4" :inert="saving">
      <div class="flex flex-wrap items-center gap-2 text-sm">
        <span class="font-medium text-primary">已选 {{ targets.length }} 人</span>
        <span v-if="scope.department" class="text-secondary">· {{ scope.department }}及下级</span>
        <span v-else class="max-w-full truncate text-regular">{{ summary }}</span>
        <el-popover trigger="click" :width="280" placement="bottom-start">
          <div class="max-h-64 divide-y divide-border-light overflow-auto px-1" data-dialog-scroll>
            <div v-for="user in targets" :key="user.userId" class="py-2">
              <div class="break-all text-sm text-primary">{{ user.name || user.username }}</div>
              <div v-if="user.name" class="break-all text-xs text-secondary">
                {{ user.username }}
              </div>
            </div>
          </div>
          <template #reference
            ><button type="button" class="link text-xs">查看名单</button></template
          >
        </el-popover>
      </div>
      <p v-if="scope.cross" class="text-xs text-warning">
        有 {{ scope.cross }} 人同时属于其他部门，权限对整个账号生效。
      </p>
      <div>
        <div class="zf-dialog-form__label mb-1.5">存储源</div>
        <el-select
          v-model="form.storageIds"
          multiple
          clearable
          filterable
          aria-label="存储源"
          placeholder="选择一个或多个存储源"
        >
          <el-option v-for="s in storages" :key="s.id" :label="s.name" :value="s.id">
            <span class="flex h-full min-w-0 items-center gap-2">
              <AdminStorageTypeIcon
                :type="s.type?.key"
                :label="s.type?.description"
                :inactive="!s.enable"
              />
              <AdminStorageLabel :name="s.name" :inactive="!s.enable" />
            </span>
          </el-option>
        </el-select>
      </div>
      <ZFilterSegment
        v-model="form.operation"
        :options="modes"
        block
        aria-label="权限修改方式"
        @update:model-value="resetPermissions"
      />
      <PermissionSelector
        v-model="form.permissions"
        :permission-groups="groups"
        :revoke="form.operation === 'REMOVE'"
      />
      <el-checkbox v-if="form.operation !== 'REMOVE'" v-model="form.enableAccess"
        >同时开放所选存储源</el-checkbox
      >
      <p v-if="form.operation === 'REPLACE'" class="text-warning">
        将覆盖所选账号在这些存储源上的权限。{{
          form.permissions.length ? '' : '未勾选权限，将清空操作权限。'
        }}
      </p>
      <p v-if="error" class="text-danger" role="alert">{{ error }}</p>
    </div>
    <template #footer="{ close }">
      <el-button :disabled="saving" @click="close">取消</el-button>
      <el-button type="primary" :loading="saving" :disabled="!canSave" @click="save"
        >保存权限</el-button
      >
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import AdminStorageLabel from '~/components/admin/shared/AdminStorageLabel.vue'
import AdminStorageTypeIcon from '~/components/admin/shared/AdminStorageTypeIcon.vue'
import ZFilterSegment from '~/components/ZFilterSegment.vue'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import PermissionSelector from '~/components/admin/permission/PermissionSelector.vue'
import { getPermissionSimpleGroupedListReq } from '~/api/admin/admin-permission'
import { loadStorageListReq } from '~/api/admin/admin-storage'
import { getErrorMessage } from '~/utils/http-error'
import type { PermissionGroup } from '~/types/admin/permission-group'
import type { StorageSourceAdminItem } from '~/types/admin/storage'
import type { BatchUserPermissionRequest } from '~/types/admin/user'

type Target = { userId: number; name: string | null; username: string }
type Scope = { department?: string; cross?: number }
const props = defineProps<{ submit: (change: BatchUserPermissionRequest) => Promise<unknown> }>()
const emit = defineEmits<{ saved: [] }>()
const toast = useToast()
const targets = ref<Target[]>([])
const scope = ref<Scope>({})
const summary = computed(
  () =>
    targets.value
      .slice(0, 3)
      .map((u) => u.name || u.username)
      .join('、') + (targets.value.length > 3 ? ' 等' : '')
)
const visible = ref(false)
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const loadError = ref('')
const groups = ref<PermissionGroup[]>([])
const storages = ref<StorageSourceAdminItem[]>([])
const modes = [
  { value: 'ADD', label: '追加' },
  { value: 'REMOVE', label: '移除' },
  { value: 'REPLACE', label: '覆盖' },
]
const empty = (): Omit<BatchUserPermissionRequest, 'userIds'> => ({
  operation: 'ADD',
  storageIds: [],
  permissions: [],
  enableAccess: false,
})
const form = ref(empty())
const canSave = computed(
  () =>
    !loading.value &&
    !loadError.value &&
    targets.value.length > 0 &&
    form.value.storageIds.length > 0 &&
    (form.value.permissions.length > 0 || form.value.operation === 'REPLACE')
)
let version = 0
async function load() {
  const request = ++version
  loading.value = true
  loadError.value = ''
  try {
    const [sources, list] = await Promise.all([
      loadStorageListReq(),
      getPermissionSimpleGroupedListReq(),
    ])
    if (request !== version) return
    storages.value = sources.data
    groups.value = list.data
  } catch (e) {
    if (request === version) loadError.value = getErrorMessage(e, '无法读取存储源和权限')
  } finally {
    if (request === version) loading.value = false
  }
}
function open(users: Target[], detail: Scope = {}) {
  if (!users.length || saving.value) return
  targets.value = users.map(({ userId, name, username }) => ({ userId, name, username }))
  scope.value = detail
  form.value = empty()
  error.value = ''
  visible.value = true
  void load()
}
function resetPermissions() {
  form.value.permissions = []
  form.value.enableAccess = false
  error.value = ''
}
function beforeClose(done: () => void) {
  if (!saving.value) done()
}
async function save() {
  if (saving.value || !canSave.value) return
  saving.value = true
  error.value = ''
  try {
    await props.submit({ ...form.value, userIds: targets.value.map((u) => u.userId) })
    visible.value = false
    toast.success('权限已保存')
    emit('saved')
  } catch (e) {
    error.value = getErrorMessage(e, '保存失败')
  } finally {
    saving.value = false
  }
}
defineExpose({ open })
</script>
