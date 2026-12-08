import useStorageConfigStore from '~/stores/storage-config'
import type { KkFileViewOptions } from '~/utils/models/path'

export default function useKkFileViewOptions() {
  const storageConfigStore = useStorageConfigStore()

  const getPreviewOptions = (): KkFileViewOptions => {
    const { globalConfig, loginInfo } = storageConfigStore
    const options: KkFileViewOptions = { key: globalConfig.kkFileViewAccessKey }
    if (globalConfig.kkFileViewWatermarkEnabled) {
      const template = globalConfig.kkFileViewWatermarkText
      if (typeof template !== 'string' || !template.trim()) {
        throw new Error('kkFileView 水印模板不能为空白')
      }
      const values = {
        siteName: globalConfig.siteName,
        username: loginInfo.isLogin ? loginInfo.username : '访客',
        nickname: loginInfo.isLogin ? loginInfo.nickname || loginInfo.username : '访客',
        time: new Date().toLocaleString('zh-CN', { hour12: false }),
      }
      options.watermarkTxt = template.replace(
        /\{(siteName|username|nickname|time)\}/g,
        (_match, key: keyof typeof values) => values[key]
      )
    }
    return options
  }

  return { getPreviewOptions }
}
