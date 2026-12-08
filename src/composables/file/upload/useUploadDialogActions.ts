import MessageBox from '~/components/messageBox/messageBox'
import useFileUpload from '~/composables/file/upload/useFileUpload'

export default function useUploadDialogActions() {
  const toast = useToast()
  const {
    pauseAllUploadTask,
    resumeAllUploadTask,
    cancelAllUploadTask,
    uploadMockMode,
    loadMockUploadTasks,
    clearMockUploadTasks,
    clearALlFinishedUploadFile,
    clearALlErrorUploadFile,
    uploadProgressInfoStatistics,
  } = useFileUpload()

  const clearFinishedInDialog = () => {
    const deleteCount = clearALlFinishedUploadFile()
    if (deleteCount > 0) {
      toast.success(`已清理 ${deleteCount} 个已完成任务`)
      return
    }
    toast.info('没有已完成任务')
  }

  const clearErrorInDialog = () => {
    const deleteCount = clearALlErrorUploadFile()
    if (deleteCount > 0) {
      toast.success(`已清理 ${deleteCount} 个失败任务`)
      return
    }
    toast.info('没有失败任务')
  }

  const loadMockInDialog = () => {
    const result = loadMockUploadTasks()
    if (result?.enabled) {
      toast.success(`已生成 ${result.count} 个样例任务（仅用于预览样式，不会真实上传）`)
      return
    }
    toast.warning('仅开发环境支持生成样例任务')
  }

  const clearMockInDialog = () => {
    const result = clearMockUploadTasks()
    if (result?.cleared) {
      toast.success(`已清空样例任务（${result.count} 个）`)
      return
    }
    toast.info('当前未开启预览模式')
  }

  const pauseAllInDialog = () => {
    const result = pauseAllUploadTask()
    const pausedCount = result?.pausedCount || 0
    const skippedNotResumableUploading = result?.skippedNotResumableUploading || 0

    if (pausedCount === 0 && skippedNotResumableUploading === 0) {
      toast.info('没有可暂停的任务')
      return
    }
    if (skippedNotResumableUploading > 0) {
      toast.warning(
        `已暂停 ${pausedCount} 个任务，${skippedNotResumableUploading} 个任务不支持暂停，仍在上传中`
      )
      return
    }
    toast.success(`已暂停 ${pausedCount} 个任务`)
  }

  const resumeAllInDialog = () => {
    const result = resumeAllUploadTask()
    const resumedCount = result?.resumedCount || 0
    if (resumedCount > 0) {
      toast.success(`已恢复 ${resumedCount} 个任务`)
      return
    }
    toast.info('没有已暂停的任务')
  }

  const cancelAllInDialog = () => {
    const cancelableCount =
      (uploadProgressInfoStatistics.value?.totalUploading || 0) +
      (uploadProgressInfoStatistics.value?.totalWaiting || 0)

    if (cancelableCount <= 0) {
      toast.info('没有可取消的任务')
      return
    }

    MessageBox.confirm(
      `将取消 ${cancelableCount} 个未完成的任务，已上传完成的文件不受影响。`,
      '取消全部上传',
      {
        confirmButtonText: '取消全部',
        cancelButtonText: '继续上传',
        type: 'warning',
        callback: (action) => {
          if (action !== 'confirm') {
            return
          }

          const result = cancelAllUploadTask()
          const canceledCount = result?.canceledCount ?? cancelableCount
          toast.success(`已取消 ${canceledCount} 个任务`)

          const errorCount = uploadProgressInfoStatistics.value?.totalError || 0
          if (errorCount > 0) {
            MessageBox.confirm(`发现 ${errorCount} 个失败任务，是否一并清理？`, '清理失败任务', {
              confirmButtonText: '清理失败任务',
              cancelButtonText: '保留',
              type: 'warning',
              danger: true,
              callback: (cleanupAction) => {
                if (cleanupAction === 'confirm') {
                  clearErrorInDialog()
                }
              },
            })
          }
        },
      }
    )
  }

  return {
    uploadMockMode,
    clearFinishedInDialog,
    clearErrorInDialog,
    loadMockInDialog,
    clearMockInDialog,
    pauseAllInDialog,
    resumeAllInDialog,
    cancelAllInDialog,
  }
}
