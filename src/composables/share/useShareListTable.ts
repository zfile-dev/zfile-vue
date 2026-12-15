import type { AdminUserFilterValue } from '~/types/admin/user-filter'
import { userFilterParams } from '~/utils/admin-user-filter'
import { ref } from 'vue'
import type ShareQrCodeDialog from '~/components/share/ShareQrCodeDialog.vue'
import { runBlockingTask } from '~/composables/useBlockingTask'
import MessageBox from '~/components/messageBox/messageBox'

import { formatLocalDateTime } from '~/utils'
import { downloadResponseBlob } from '~/utils/download'
import {
  getAdminShareListReq,
  deleteAllExpiredSharesReq,
  deleteAllSharesReq,
  batchDeleteAdminShareReq,
  exportAdminShareListReq,
} from '~/api/admin/admin-share'
import {
  getUserShareListReq,
  deleteShareReq,
  deleteExpiredSharesReq,
  deleteAllMySharesReq,
  exportUserShareListReq,
} from '~/api/home/share'

import { useLinkListTable } from '~/composables/link/useLinkListTable'
import { useShareDisplay } from '~/composables/share/useShareDisplay'
import { useShareCopy } from '~/composables/share/useShareCopy'
import type { ShareLinkInfo } from '~/types/share'
import type { LinkListTableEmit, LinkListTableProps, ShareListRow } from '~/types/link-list-table'

const CLEAN_ALL_KEYWORD = '清空全部分享'

const isFolderShare = (row: ShareListRow) =>
  row.shareEntries.length ? row.shareEntries[0].type === 'FOLDER' : row.shareType === 'FOLDER'

export function useShareListTable(props: LinkListTableProps, emit: LinkListTableEmit) {
  const toast = useToast()
  const { displayName } = useShareDisplay()
  const { buildShareUrl, ...shareCopy } = useShareCopy()
  const isAdmin = () => props.mode === 'admin'

  const table = useLinkListTable<
    ShareLinkInfo,
    ShareListRow,
    { ignoreFolderPassword: string; userFilter: AdminUserFilterValue }
  >(props, emit, {
    fetcher: (params) => (isAdmin() ? getAdminShareListReq : getUserShareListReq)(params),
    normalize: (item) => ({
      ...item,
      storageKey: item.storageKey ?? undefined,
      shareEntries: item.shareEntries ?? [],
    }),
    pathField: 'sharePath',
    extraFilters: { ignoreFolderPassword: 'all', userFilter: null },
    extraParams: (filters) => {
      if (!isAdmin()) return {}
      const params: Record<string, unknown> = {}
      if (filters.ignoreFolderPassword !== 'all') {
        params.ignoreFolderPassword = filters.ignoreFolderPassword
      }
      return { ...params, ...userFilterParams(filters.userFilter) }
    },
  })
  const { isAdminMode, tableRef, fetchList, buildQueryParams, getSelectionRows } = table

  const qrDialogRef = ref<InstanceType<typeof ShareQrCodeDialog>>()

  const openShare = (item: ShareListRow) => {
    window.open(buildShareUrl(item), '_blank')
  }

  const openQrCode = (item: ShareListRow) => {
    qrDialogRef.value?.openDialog({
      url: buildShareUrl(item),
      title: '分享二维码',
      subtitle: displayName(item),
      filename: `share-${item.shareKey}-qrcode.png`,
    })
  }

  const deleteShare = (item: ShareListRow) => {
    return deleteShareReq(item.shareKey).then(() => {
      toast.success('分享已删除')
      return fetchList()
    })
  }

  const batchDeleteShares = () => {
    const selectionRows = getSelectionRows()
    if (selectionRows.length === 0) {
      toast.warning('请至少选择一条数据')
      return
    }

    MessageBox.confirm(`是否确认删除选中的 ${selectionRows.length} 条分享？`, '删除分享', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      danger: true,
    }).then(() => {
      const shareKeys = selectionRows.map((item) => item.shareKey).filter(Boolean)
      return batchDeleteAdminShareReq({ shareKeys }).then(() => {
        toast.success('删除成功')
        tableRef.value?.clearSelection()
        return fetchList()
      })
    })
  }

  const exportShares = () => {
    const request = isAdminMode.value ? exportAdminShareListReq : exportUserShareListReq
    const fileNamePrefix = isAdminMode.value ? 'ZFile 分享导出' : 'ZFile 我的分享导出'
    runBlockingTask(() => request(buildQueryParams()), { text: '正在导出…' })
      .then((res) => {
        const fileName = `${fileNamePrefix} - ${formatLocalDateTime(new Date())}.xlsx`
        downloadResponseBlob(res, decodeURI(fileName))
        toast.success('已开始下载')
      })
      .catch(() => {
        toast.error('导出失败，请重试')
      })
  }

  const cleanExpiredLoading = ref(false)
  const handleDeleteExpiredShares = () => {
    if (cleanExpiredLoading.value) {
      return
    }

    MessageBox.confirm('确认清理所有已过期分享？', '清理过期分享', {
      confirmButtonText: '清理',
      cancelButtonText: '取消',
      type: 'warning',
      danger: true,
    })
      .then(() => {
        cleanExpiredLoading.value = true
        const request = isAdminMode.value ? deleteAllExpiredSharesReq : deleteExpiredSharesReq
        return request().then((res) => {
          const deletedCount = Number(res?.data ?? 0)
          toast.success(`已清理 ${deletedCount} 个过期分享`)
          return fetchList({ resetPage: false })
        })
      })
      .finally(() => {
        cleanExpiredLoading.value = false
      })
  }

  /** 管理员模式清空全站分享，用户模式只清空本人的分享。 */
  const cleanAllLoading = ref(false)
  const handleDeleteAllShares = () => {
    if (cleanAllLoading.value) {
      return
    }

    const scopeText = isAdminMode.value ? '全站所有用户的全部分享' : '您的全部分享'
    MessageBox.prompt(
      `此操作将永久删除${scopeText}，不可恢复（不限是否过期）。如需继续，请在下方准确输入「${CLEAN_ALL_KEYWORD}」确认。`,
      '高危操作确认',
      {
        type: 'warning',
        danger: isAdminMode.value,
        confirmButtonText: '确认清空',
        cancelButtonText: '取消',
        inputPlaceholder: `请输入 ${CLEAN_ALL_KEYWORD}`,
        inputValidator: (value: unknown) =>
          String(value ?? '').trim() === CLEAN_ALL_KEYWORD || `请准确输入「${CLEAN_ALL_KEYWORD}」`,
        inputErrorMessage: `请准确输入「${CLEAN_ALL_KEYWORD}」`,
      }
    )
      .then(() => {
        cleanAllLoading.value = true
        const request = isAdminMode.value ? deleteAllSharesReq : deleteAllMySharesReq
        return request().then((res) => {
          const deletedCount = Number(res?.data ?? 0)
          toast.success(`已清空 ${deletedCount} 个分享`)
          return fetchList({ resetPage: true })
        })
      })
      .catch(() => {})
      .finally(() => {
        cleanAllLoading.value = false
      })
  }

  const handleCleanCommand = (command: string) => {
    if (command === 'expired') handleDeleteExpiredShares()
    else if (command === 'all') handleDeleteAllShares()
  }

  return {
    ...table,
    ...shareCopy,
    isFolderShare,
    qrDialogRef,
    openShare,
    openQrCode,
    deleteShare,
    batchDeleteShares,
    exportShares,
    cleanExpiredLoading,
    handleCleanCommand,
    cleanAllLoading,
  }
}
