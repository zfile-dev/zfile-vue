import { copyToClipboard } from '~/utils'
import useGlobalConfigStore from '~/stores/global-config'

interface DownloadHelperRow {
  name?: string
  type?: string
  path?: string
  url?: string
  [key: string]: unknown
}

interface ExtractFileUrlsResult<T extends DownloadHelperRow> {
  files: T[]
  urls: string[]
}

interface CopyDownloadLinksOptions<T extends DownloadHelperRow> {
  buildUrl?: (_row: T) => string | undefined
  emptyMsg?: string
  errorMsg?: string
  successMsg?: string
}

export const toAbsoluteDownloadUrl = (url: string, serverAddress: string): string => {
  if (/^[a-z][a-z\d+.-]*:\/\//i.test(url)) {
    return url
  }
  if (url.startsWith('//')) {
    return `${window.location.protocol}${url}`
  }
  return `${serverAddress}${url.startsWith('/') ? '' : '/'}${url}`
}

export const extractFileUrls = <T extends DownloadHelperRow>(
  rows: T[] = [],
  buildUrl?: (_row: T) => string | undefined
): ExtractFileUrlsResult<T> => {
  const files = (rows || []).filter((item) => item && item.type === 'FILE')
  const urls = files
    .map((item) => item.url || buildUrl?.(item))
    .filter((url): url is string => Boolean(url))
  return { files, urls }
}

export const copyDownloadLinks = async <T extends DownloadHelperRow>(
  rows: T[],
  options: CopyDownloadLinksOptions<T> = {}
) => {
  const toast = useToast()
  const {
    buildUrl,
    emptyMsg = '请选择文件',
    errorMsg = '未获取到下载链接',
    successMsg = '下载链接已复制',
  } = options
  const { files, urls } = extractFileUrls(rows, buildUrl)
  if (!files.length) {
    toast.warning(emptyMsg)
    return
  }
  if (!urls.length) {
    toast.error(errorMsg)
    return
  }
  const globalConfigStore = useGlobalConfigStore()
  const absoluteUrls = urls.map((url) =>
    toAbsoluteDownloadUrl(url, globalConfigStore.serverAddress)
  )
  console.info('[download-helper] copy links', { total: files.length })
  await copyToClipboard(absoluteUrls.join('\n'), successMsg)
}
