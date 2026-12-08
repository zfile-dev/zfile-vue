import { renameFileReq, renameFolderReq } from '~/api/home/file-operator'
import useStorageConfigStore from '~/stores/storage-config'
import useRouterData from '~/composables/useRouterData'
import useFileSelect from '~/composables/file/useFileSelect'
import useFileData from '~/composables/file/useFileData'
import useFilePwd from '~/composables/file/useFilePwd'
import MessageBox from '~/components/messageBox/messageBox'
import { concatPath } from '~/utils'
import { getErrorCode, getErrorMessage } from '~/utils/http-error'
import { runBlockingTask } from '~/composables/useBlockingTask'
import type { AxiosRequestConfig } from 'axios'
import { escapeHtml } from '~/utils/html'

interface RenameParam {
  storageKey?: string
  path: string
  name: string
  newName: string
  parentPathPassword?: string
  sourceFolderPassword?: string
  [key: string]: unknown
}

type RenameReqMethod = (_param: RenameParam, _config?: AxiosRequestConfig) => Promise<unknown>

export default function useFileRename() {
  const toast = useToast()
  const storageConfigStore = useStorageConfigStore()
  const { storageKey } = useRouterData()
  const { selectRow } = useFileSelect()
  const { loadFile } = useFileData()
  const { getPathPwd, popPassword, putPathPwdByPath } = useFilePwd()

  const isFolderPasswordError = (error: unknown) => {
    const code = getErrorCode(error)
    return (
      code === constant.responseCode.REQUIRED_PASSWORD ||
      code === constant.responseCode.INVALID_PASSWORD
    )
  }

  const retryRenameFolderWithPassword = async (
    param: RenameParam,
    reqMethod: RenameReqMethod,
    error: unknown
  ) => {
    const code = getErrorCode(error)
    const sourceFolderPath = concatPath(param.path, param.name)
    const { value, checkbox } = await (popPassword({
      title: code === constant.responseCode.INVALID_PASSWORD ? '密码错误' : '提示',
      message:
        code === constant.responseCode.INVALID_PASSWORD
          ? '文件夹密码错误，请重新输入：'
          : '此文件夹已加密，请输入密码后继续重命名：',
      defaultValue: getPathPwd(sourceFolderPath, { ignoreTempPassword: true }),
      initialInputErrorMessage:
        code === constant.responseCode.INVALID_PASSWORD ? '密码错误，请重新输入' : '',
    }) as Promise<{ value: string; checkbox: boolean }>)

    param.sourceFolderPassword = value
    putPathPwdByPath(sourceFolderPath, value, checkbox)
    try {
      await reqMethod(param, { showDefaultMsg: false })
    } catch (retryError) {
      if (isFolderPasswordError(retryError)) {
        await retryRenameFolderWithPassword(param, reqMethod, retryError)
        return
      }
      throw retryError
    }
  }

  const rename = () => {
    if (!storageConfigStore.permission.rename) {
      toast.warning('没有重命名文件或文件夹的权限')
      return
    }

    const row = selectRow.value
    if (row === null) {
      toast.warning('请选择一个文件或文件夹')
      return
    }
    if (row.type === 'FOLDER' && !storageConfigStore.folderConfig.metadata.supportRenameFolder) {
      toast.warning('当前存储源不支持重命名文件夹')
      return
    }

    MessageBox.prompt(`将 <b>${escapeHtml(row.name)}</b> 修改为：`, '重命名', {
      dangerouslyUseHTMLString: true,
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputValue: row.name,
      inputValidator(val) {
        return !!val
      },
      inputErrorMessage: '名称不能为空',
    }).then((result) => {
      if (!storageConfigStore.permission.rename) {
        toast.warning('没有重命名文件或文件夹的权限')
        return
      }

      const param: RenameParam = {
        storageKey: storageKey.value,
        path: row.path,
        name: row.name,
        newName: result.value,
      }

      let reqMethod: RenameReqMethod | undefined
      if (row.type === 'FILE') {
        param.parentPathPassword = getPathPwd(row.path)
        reqMethod = renameFileReq as RenameReqMethod
      } else if (row.type === 'FOLDER') {
        const sourceFolderPath = concatPath(row.path, row.name)
        param.parentPathPassword = getPathPwd(row.path)
        param.sourceFolderPassword = getPathPwd(sourceFolderPath)
        reqMethod = renameFolderReq as RenameReqMethod
      }

      if (!reqMethod) {
        return
      }

      runBlockingTask(
        () =>
          reqMethod(param, { showDefaultMsg: false })
            .then(() => {
              toast.success('重命名成功')
            })
            .catch((error) => {
              if (row.type !== 'FOLDER' || !isFolderPasswordError(error)) {
                toast.error(getErrorMessage(error, '重命名失败'))
                return
              }
              return retryRenameFolderWithPassword(param, reqMethod, error)
                .then(() => {
                  toast.success('重命名成功')
                })
                .catch((retryError) => {
                  if (retryError === 'cancel') {
                    return
                  }
                  toast.error(getErrorMessage(retryError, '重命名失败'))
                })
            })
            .finally(() => {
              loadFile()
            }),
        { text: '正在重命名…' }
      )
    })
  }

  return {
    rename,
  }
}
