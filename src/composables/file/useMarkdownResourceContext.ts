import { loadFileItemReq } from '~/api/home/home'
import { getShareFilePreviewUrlReq } from '~/api/home/share'
import useFilePwd from '~/composables/file/useFilePwd'
import useShareData from '~/composables/share/useShareData'
import useRouterData from '~/composables/useRouterData'
import { getParentPath } from '~/utils'
import { normalizeRouteValue } from '~/utils/route-value'
import type { MarkdownResourceContext } from '~/types/markdown'

export default function useMarkdownResourceContext() {
  const { storageKey, routeRef } = useRouterData()
  const { getPathPwd } = useFilePwd()
  const { sharePassword, bindShareFolderPassword } = useShareData()

  return (filePath: string): MarkdownResourceContext | undefined => {
    const key = storageKey.value
    if (!key) return undefined
    const shareKey = normalizeRouteValue(routeRef.value?.params.shareKey, '')
    const password = sharePassword.value
    const getFolderPassword = shareKey ? bindShareFolderPassword() : getPathPwd
    return {
      filePath,
      async loadUrl(path) {
        const folderPassword = getFolderPassword(getParentPath(path))
        if (shareKey) {
          const response = await getShareFilePreviewUrlReq({
            shareKey,
            path,
            sharePassword: password,
            folderPassword,
          })
          return response.data
        }
        const response = await loadFileItemReq({ storageKey: key, path, password: folderPassword })
        const item = response.data.data
        if (!item || item.type !== 'FILE' || !item.url) {
          throw new Error('资源不存在或没有访问权限')
        }
        return item.url
      },
    }
  }
}
