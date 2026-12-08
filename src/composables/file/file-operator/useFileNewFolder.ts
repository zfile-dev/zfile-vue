import { newFolderReq } from '~/api/home/file-operator'
import useRouterData from '~/composables/useRouterData'
import useFileData from '~/composables/file/useFileData'
import useStorageConfigStore from '~/stores/storage-config'
import MessageBox from '~/components/messageBox/messageBox'
import { formatPathForDisplay } from '~/utils'
import { escapeHtml } from '~/utils/html'

interface NewFolderParam {
  storageKey?: string
  path: string
  name: string
  [key: string]: unknown
}

export default function useFileNewFolder() {
  const toast = useToast()
  const storageConfigStore = useStorageConfigStore()
  const { storageKey, currentPath } = useRouterData()
  const { loadFile } = useFileData()

  const newFolder = (basePath?: string | null) => {
    if (!storageConfigStore.permission.newFolder) {
      toast.warning('没有新建文件夹的权限')
      return Promise.resolve()
    }

    return new Promise<void>((resolve, reject) => {
      const targetBasePath = typeof basePath === 'string' ? basePath : currentPath.value

      MessageBox.prompt(
        `在 <b>${escapeHtml(formatPathForDisplay(targetBasePath))}</b> 下创建文件夹，请输入要创建的文件夹名称`,
        '新建文件夹',
        {
          dangerouslyUseHTMLString: true,
          confirmButtonText: '创建',
          cancelButtonText: '取消',
          inputValidator(val) {
            if (!val) {
              return '文件夹名称不能为空'
            }

            if (val.includes('/')) {
              return '文件夹名称不能包含「/」，不支持一次创建多级目录'
            }
            return true
          },
        }
      )
        .then((result) => {
          if (!storageConfigStore.permission.newFolder) {
            toast.warning('没有新建文件夹的权限')
            resolve()
            return
          }

          const param: NewFolderParam = {
            storageKey: storageKey.value,
            path: targetBasePath,
            name: result.value,
          }
          newFolderReq(param)
            .then(() => {
              toast.success('创建成功')
              resolve()
            })
            .catch((error) => {
              reject(error)
            })
            .finally(() => {
              loadFile()
            })
        })
        .catch((error) => {
          reject(error)
        })
    })
  }

  return {
    newFolder,
  }
}
