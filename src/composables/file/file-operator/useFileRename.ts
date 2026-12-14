import { renameFileReq, renameFolderReq } from '~/api/home/file-operator'
import useStorageConfigStore from '~/stores/storage-config'
import useRouterData from '~/composables/useRouterData'
import useFileSelect from '~/composables/file/useFileSelect'
import useFileData from '~/composables/file/useFileData'
import useFilePwd from '~/composables/file/useFilePwd'
import MessageBox from '~/components/messageBox/messageBox'
import { concatPath } from '~/utils'
import { getErrorCode, getErrorMessage } from '~/utils/http-error'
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

    const folder = row.type === 'FOLDER'
    if (!folder && row.type !== 'FILE') return
    const sourceStorage = storageKey.value
    const reqMethod = (folder ? renameFolderReq : renameFileReq) as RenameReqMethod

    MessageBox.prompt(`将 <b>${escapeHtml(row.name)}</b> 修改为：`, '重命名', {
      dangerouslyUseHTMLString: true,
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputValue: row.name,
      inputValidator: (value) => Boolean(value.trim()),
      inputErrorMessage: '名称不能为空',
      selectBasenameOnError: !folder,
      async beforeConfirm(newName) {
        if (storageKey.value !== sourceStorage || !storageConfigStore.permission.rename) {
          return '当前目录不可重命名，请重新打开文件列表'
        }
        const param: RenameParam = {
          storageKey: sourceStorage,
          path: row.path,
          name: row.name,
          newName,
          parentPathPassword: getPathPwd(row.path),
        }
        if (folder) param.sourceFolderPassword = getPathPwd(concatPath(row.path, row.name))
        try {
          await reqMethod(param, { showDefaultMsg: false })
        } catch (error) {
          if (!folder || !isFolderPasswordError(error)) return getErrorMessage(error, '重命名失败')
          try {
            await retryRenameFolderWithPassword(param, reqMethod, error)
          } catch (retryError) {
            if (retryError === 'cancel' || retryError === 'close') return '已取消密码验证，未重命名'
            return getErrorMessage(retryError, '重命名失败')
          }
        }
      },
    }).then(
      () => {
        toast.success('重命名成功')
        loadFile()
      },
      (reason) => {
        if (reason !== 'cancel' && reason !== 'close') toast.error('无法打开重命名窗口')
      }
    )
  }

  return {
    rename,
  }
}
