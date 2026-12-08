<template>
  <span
    v-if="state !== 'none'"
    class="folder-pwd-badge"
    :class="state === 'recorded' ? 'folder-pwd-badge--recorded' : 'folder-pwd-badge--locked'"
    :title="tooltip"
    role="img"
    :aria-label="tooltip"
  >
    <i-heroicons-lock-open v-if="state === 'recorded'" />
    <i-heroicons-lock-closed v-else />
  </span>
</template>

<script setup lang="ts">
import useFilePwd from '~/composables/file/useFilePwd'
import useShareData from '~/composables/share/useShareData'
import { concatPath } from '~/utils'
import type { FileListItem } from '~/stores/file-data'

type FolderPasswordState = 'none' | 'locked' | 'recorded'

const props = defineProps<{
  item: FileListItem
  shareMode?: boolean
}>()

const { getPathPwd } = useFilePwd()
// 仅分享模式下取分享数据单例，避免普通模式意外初始化分享运行态
const shareData = props.shareMode ? useShareData() : null

const state = computed<FolderPasswordState>(() => {
  const item = props.item
  if (item?.type !== 'FOLDER' || item?.passwordProtected !== true) {
    return 'none'
  }

  const folderPath = concatPath(item.path || '/', item.name || '')
  const cachedPassword = shareData
    ? shareData.getShareFolderPassword(folderPath, true)
    : getPathPwd(folderPath, { ignoreTempPassword: true })
  return cachedPassword ? 'recorded' : 'locked'
})

const tooltip = computed(() =>
  state.value === 'recorded' ? '已保存密码（可能已失效）' : '此文件夹需要密码'
)
</script>

<style scoped lang="scss">
.folder-pwd-badge {
  @apply inline-flex items-center justify-center;

  svg {
    @apply h-4 w-4;
  }
}

.folder-pwd-badge--locked {
  @apply text-warning;
}

.folder-pwd-badge--recorded {
  @apply text-placeholder;
}
</style>
