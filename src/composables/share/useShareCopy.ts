import { ref } from 'vue'
import type { ShareListRow } from '~/types/link-list-table'
import { useShareDisplay } from '~/composables/share/useShareDisplay'
import { copyToClipboard } from '~/utils'

export function useShareCopy() {
  const toast = useToast()
  const { getSharePath } = useShareDisplay()

  const buildShareUrl = (item: ShareListRow) => {
    const base = window.location.origin
    return `${base.replace(/\/$/, '')}/share/${encodeURIComponent(item.shareKey)}`
  }

  const copyLink = (item: ShareListRow) => {
    const url = buildShareUrl(item)
    return copyToClipboard(url, '分享链接已复制')
  }

  const copyLinkWithPassword = (item: ShareListRow) => {
    if (!item.password) {
      toast.warning('未获取到访问密码')
      return Promise.resolve()
    }
    const url = `${buildShareUrl(item)}?pwd=${encodeURIComponent(item.password)}`
    return copyToClipboard(url, '带密码链接已复制')
  }

  const copySharePath = (item: ShareListRow) => {
    const path = getSharePath(item)
    return copyToClipboard(path, '分享路径已复制')
  }

  const copyShareKey = (item: ShareListRow) => {
    return copyToClipboard(item.shareKey, '分享码已复制')
  }

  const copyMenuShareKey = ref<string | null>(null)
  const handleCopyMenuVisible = (visible: boolean, row: ShareListRow) => {
    if (visible) copyMenuShareKey.value = row.shareKey
    else if (copyMenuShareKey.value === row.shareKey) copyMenuShareKey.value = null
  }

  const handleCopyCommand = (command: string, item: ShareListRow) => {
    if (!item) {
      return Promise.resolve()
    }

    if (command === 'copy-key') return copyShareKey(item)
    if (command === 'copy-path') return copySharePath(item)

    if (command === 'copy-link') {
      return copyLink(item)
    }

    if (command === 'copy-link-password') {
      return copyLinkWithPassword(item)
    }

    return Promise.resolve()
  }

  return {
    buildShareUrl,
    copyLink,
    copyMenuShareKey,
    handleCopyMenuVisible,
    handleCopyCommand,
  }
}
