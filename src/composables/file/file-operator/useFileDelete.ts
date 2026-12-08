import { batchDeleteReq } from '~/api/home/file-operator'
import useStorageConfigStore from '~/stores/storage-config'
import useRouterData from '~/composables/useRouterData'
import useFileSelect from '~/composables/file/useFileSelect'
import useFilePwd from '~/composables/file/useFilePwd'
import useFileData from '~/composables/file/useFileData'
import useBatchOperatorResult, {
  type BatchOperatorResultItem,
} from '~/composables/file/useBatchOperatorResult'
import MessageBox from '~/components/messageBox/messageBox'
import { concatPath } from '~/utils'
import { runBlockingTask } from '~/composables/useBlockingTask'

interface DeleteRequestItem {
  path: string
  name: string
  type: FileItemType
  password: string
  parentPathPassword: string
  sourceFolderPassword?: string
}

interface BatchDeleteParam {
  storageKey?: string
  deleteItems: DeleteRequestItem[]
}

interface BatchOperatorItem {
  success: boolean
  path: string
  name: string
  message?: string
  code?: string
  passwordPath?: string
}

interface BatchDeleteResponse {
  data: BatchOperatorItem[]
}

interface DeleteSnapshot {
  storageKey: string
  deleteItems: DeleteRequestItem[]
  fileCount: number
  folderCount: number
}

export default function useFileDelete() {
  const toast = useToast()
  const storageConfigStore = useStorageConfigStore()
  const { storageKey } = useRouterData()
  const { selectRows } = useFileSelect()
  const { getPathPwd } = useFilePwd()
  const { open: openBatchOperatorResultDialog } = useBatchOperatorResult()
  const { loadFile } = useFileData()

  const batchDelete = () => {
    if (!storageConfigStore.permission.delete) {
      return
    }

    const deleteSnapshot: DeleteSnapshot = {
      storageKey: String(storageKey.value ?? ''),
      deleteItems: selectRows.value.map((item) => ({
        path: item.path,
        name: item.name,
        type: item.type,
        password: getPathPwd(item.path),
        parentPathPassword: getPathPwd(item.path),
        sourceFolderPassword:
          item.type === 'FOLDER' ? getPathPwd(concatPath(item.path, item.name)) : '',
      })),
      fileCount: selectRows.value.filter((item) => item.type === 'FILE').length,
      folderCount: selectRows.value.filter((item) => item.type === 'FOLDER').length,
    }

    if (deleteSnapshot.deleteItems.length === 0) {
      toast.warning('请至少选择一个文件或文件夹')
      return
    }

    let deleteConfirmMsg =
      deleteSnapshot.deleteItems.length === 1 ? '是否确认删除 ' : '是否确认批量删除 '

    if (deleteSnapshot.folderCount > 0) {
      deleteConfirmMsg += ` ${deleteSnapshot.folderCount} 个文件夹`
    }

    if (deleteSnapshot.folderCount > 0 && deleteSnapshot.fileCount > 0) {
      deleteConfirmMsg += '，'
    }

    if (deleteSnapshot.fileCount > 0) {
      deleteConfirmMsg += `${deleteSnapshot.fileCount} 个文件`
    }

    if (
      deleteSnapshot.folderCount > 0 &&
      !storageConfigStore.folderConfig.metadata.supportDeleteNotEmptyFolder
    ) {
      deleteConfirmMsg += '<span class="font-bold text-red-400">（不支持删除非空文件夹）</span>'
    }

    deleteConfirmMsg += '?'

    MessageBox.confirm(deleteConfirmMsg, '删除文件', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      dangerouslyUseHTMLString: true,
      confirmOnPressEnter: false,
      danger: true,
      callback: (action: string) => {
        if (action === 'confirm') {
          const param: BatchDeleteParam = {
            storageKey: deleteSnapshot.storageKey,
            deleteItems: deleteSnapshot.deleteItems,
          }

          runBlockingTask(
            () =>
              batchDeleteReq(param)
                .then((res: BatchDeleteResponse) => {
                  const data = res.data || []
                  const itemTypeMap = new Map<string, BatchOperatorResultItem['type']>()

                  deleteSnapshot.deleteItems.forEach((item) => {
                    if (item.type === 'FILE' || item.type === 'FOLDER') {
                      itemTypeMap.set(`${item.path}\u0000${item.name}`, item.type)
                    }
                  })

                  const operatorResults = data.map((item) => ({
                    ...item,
                    type: itemTypeMap.get(
                      `${item.path}\u0000${item.name}`
                    ) as BatchOperatorResultItem['type'],
                  }))
                  const hasFail = operatorResults.some((item) => item.success === false)

                  if (hasFail) {
                    openBatchOperatorResultDialog(operatorResults, '删除')
                  } else {
                    toast.success('删除成功')
                  }
                })
                .finally(() => {
                  loadFile()
                }),
            { text: '正在删除…' }
          )
        }
      },
    })
  }

  return {
    batchDelete,
  }
}
