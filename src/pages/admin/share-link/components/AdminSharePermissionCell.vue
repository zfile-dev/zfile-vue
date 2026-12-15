<template>
  <el-popover
    v-model:visible="visible"
    trigger="click"
    placement="bottom-end"
    :width="360"
    :persistent="false"
    :popper-style="{
      width: 'min(360px, calc(100vw - 32px))',
      maxHeight: 'calc(100dvh - 32px)',
      overflowY: 'auto',
    }"
    :popper-options="{
      modifiers: [
        { name: 'preventOverflow', options: { padding: 16, tether: false, altAxis: true } },
        { name: 'flip', options: { padding: 16 } },
      ],
    }"
  >
    <template #reference>
      <button type="button" class="zf-admin-cell-trigger" title="修改分享权限">
        <span class="zf-admin-cell-stack">
          <span class="flex flex-wrap gap-x-1.5 text-xs leading-4 text-regular">
            <span v-for="label in permissionLabels" :key="label" class="whitespace-nowrap">{{
              label
            }}</span>
          </span>
          <span
            v-if="row.ignoreFolderPassword"
            class="whitespace-normal text-xs leading-4 text-secondary"
            >忽略文件夹密码</span
          >
        </span>
        <PencilIcon class="zf-admin-share-permission__pen" aria-hidden="true" />
      </button>
    </template>

    <div class="zf-admin-share-permission">
      <div class="zf-admin-share-permission__title">
        分享权限
        <div class="mt-1 break-all text-sm font-normal text-regular">{{ displayName(row) }}</div>
        <div class="mt-1 break-all font-mono text-xs font-normal text-secondary">
          分享码 {{ row.shareKey }}
        </div>
      </div>
      <SharePermissionFields v-model="draftPermission" />
      <p class="zf-admin-share-permission__note">
        未允许预览和下载时为仅浏览，访问者只能查看文件列表
      </p>
      <div class="zf-admin-share-permission__switch">
        <span class="zf-admin-cell-stack">
          <span class="text-sm text-primary">忽略文件夹密码</span>
          <span class="text-xs text-placeholder">
            开启后访问该分享无需输入分享范围内的文件夹密码
          </span>
        </span>
        <el-switch v-model="draftIgnore" aria-label="忽略文件夹密码" />
      </div>
      <div class="zf-admin-share-permission__footer zf-btn-row">
        <el-button @click="visible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="save">保存</el-button>
      </div>
    </div>
  </el-popover>
</template>

<script setup lang="ts">
import { useShareDisplay } from '~/composables/share/useShareDisplay'
import MessageBox from '~/components/messageBox/messageBox'
import SharePermissionFields from '~/components/share/SharePermissionFields.vue'
import {
  updateAdminShareIgnoreFolderPasswordReq,
  updateAdminSharePermissionReq,
} from '~/api/admin/admin-share'
import { createBrowseOnlySharePermission, SHARE_PERMISSION_OPTIONS } from '~/utils/share-permission'
import type { SharePermission } from '~/types/share'
import type { ShareListRow } from '~/types/link-list-table'
import PencilIcon from '~icons/heroicons/pencil'

const props = defineProps<{
  row: ShareListRow
}>()

const { displayName } = useShareDisplay()
const permissionLabels = computed(() => {
  const permission = props.row.permission
  if (!permission) return ['—']
  const labels = SHARE_PERMISSION_OPTIONS.filter((option) => permission[option.key]).map(
    (option) => option.label
  )
  return labels.length ? labels : ['仅浏览']
})

const emit = defineEmits<{
  saved: []
}>()

const toast = useToast()
const visible = ref(false)
const saving = ref(false)
const draftPermission = ref<SharePermission>(createBrowseOnlySharePermission())
const draftIgnore = ref(false)

const currentPermission = () => ({
  ...createBrowseOnlySharePermission(),
  ...(props.row.permission || {}),
})

const resetDraft = () => {
  draftPermission.value = currentPermission()
  draftIgnore.value = !!props.row.ignoreFolderPassword
}

watch(visible, (value) => {
  if (value) resetDraft()
})

const confirmEnableIgnore = () =>
  MessageBox.confirm(
    '开启后，访问该分享的用户将不再需要输入分享范围内的文件夹密码，确认继续？',
    '确认开启忽略文件夹密码',
    {
      type: 'warning',
      confirmButtonText: '开启',
      cancelButtonText: '取消',
    }
  )
    .then(() => true)
    .catch(() => false)

const save = async () => {
  if (saving.value) return
  const permissionChanged =
    JSON.stringify(draftPermission.value) !== JSON.stringify(currentPermission())
  const ignoreChanged = draftIgnore.value !== !!props.row.ignoreFolderPassword
  if (!permissionChanged && !ignoreChanged) {
    visible.value = false
    return
  }
  const shareKey = props.row.shareKey
  const permission = { ...draftPermission.value }
  const ignoreFolderPassword = draftIgnore.value
  saving.value = true
  let permissionSaved = false
  try {
    if (ignoreChanged && ignoreFolderPassword && !(await confirmEnableIgnore())) return
    if (permissionChanged) {
      await updateAdminSharePermissionReq(shareKey, permission)
      permissionSaved = true
    }
    if (ignoreChanged) {
      await updateAdminShareIgnoreFolderPasswordReq(shareKey, { ignoreFolderPassword })
    }
    toast.success('分享权限已更新')
    visible.value = false
    emit('saved')
  } catch (error) {
    // 两项设置独立提交，第二步失败时列表仍需反映已生效的权限。
    if (permissionSaved) emit('saved')
    throw error
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.zf-admin-share-permission__pen {
  @apply h-3.5 w-3.5 shrink-0 text-placeholder;
}

.zf-admin-cell-trigger:hover .zf-admin-share-permission__pen {
  @apply text-zp;
}

.zf-admin-share-permission__title {
  @apply mb-3 text-sm font-semibold text-primary;
}

.zf-admin-share-permission__note {
  @apply mb-0 mt-2 text-xs text-placeholder;
}

.zf-admin-share-permission__switch {
  @apply mt-3 flex items-center justify-between gap-3 border-t border-border-light pt-3;
}

.zf-admin-share-permission__footer {
  @apply mt-4 flex justify-end gap-2;
}
</style>
