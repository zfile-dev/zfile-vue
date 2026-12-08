import { ref } from 'vue'
import { downloadLogReq } from '~/api/admin/admin-setting'
import { formatLocalDateTime } from '~/utils'
import { runBlockingTask } from '~/composables/useBlockingTask'
import { downloadResponseBlob } from '~/utils/download'
import { getErrorMessage } from '~/utils/http-error'

interface UseSystemLogDownloadOptions {
  source?: string
}

export default function useSystemLogDownload(options: UseSystemLogDownloadOptions = {}) {
  const toast = useToast()
  const downloading = ref(false)
  const logPrefix = `[${options.source || 'SystemLogDownload'}]`

  const downloadSystemLogs = async () => {
    if (downloading.value) {
      return
    }

    downloading.value = true

    try {
      const res = await runBlockingTask(() => downloadLogReq(), {
        text: '正在打包诊断日志…',
        hint: '文件较大时需要一会儿，请勿关闭页面',
        variant: 'card',
      })
      const fileName = `ZFile 诊断日志 - ${formatLocalDateTime(new Date())}.zip`
      console.info(`${logPrefix} 开始下载系统诊断日志:`, fileName)
      downloadResponseBlob(res, decodeURI(fileName))
      toast.success('已开始下载')
    } catch (error) {
      console.error(`${logPrefix} 系统诊断日志下载失败:`, error)
      toast.error('下载日志失败：' + getErrorMessage(error, '未知错误'))
    } finally {
      downloading.value = false
    }
  }

  return {
    downloading,
    downloadSystemLogs,
  }
}
