import { nextTick, onScopeDispose, watch } from 'vue'
import MessageBox from '~/components/messageBox/messageBox'

interface DialogFormGuardOptions {
  visible: () => boolean
  formData: () => unknown
  loading: () => boolean
}

export const useDialogFormGuard = (options: DialogFormGuardOptions) => {
  let baseline: string | undefined
  let initialized = false
  let confirming = false
  let revision = 0

  watch(
    [options.visible, () => options.formData() !== undefined, options.loading],
    async ([visible, enabled, loading]) => {
      const currentRevision = ++revision
      if (!visible || !enabled) {
        initialized = false
        baseline = undefined
        return
      }
      if (initialized || loading) return
      await nextTick()
      if (currentRevision !== revision || !options.visible() || options.loading()) return
      baseline = JSON.stringify(options.formData())
      initialized = true
    },
    { immediate: true, flush: 'post' }
  )

  onScopeDispose(() => {
    revision++
  })

  const resetFormSnapshot = () => {
    baseline = JSON.stringify(options.formData())
    initialized = options.visible() && options.formData() !== undefined
  }

  const guardClose = (done: () => void) => {
    if (confirming) return
    if (
      !initialized ||
      options.formData() === undefined ||
      JSON.stringify(options.formData()) === baseline
    ) {
      done()
      return
    }
    confirming = true
    const currentRevision = revision
    void MessageBox.confirm('当前表单有未保存的修改，确定放弃修改并关闭吗？', '放弃修改', {
      type: 'warning',
      danger: true,
      confirmButtonText: '放弃修改',
      cancelButtonText: '继续编辑',
    })
      .then(() => {
        if (currentRevision === revision && options.visible()) done()
      })
      .catch((error: unknown) => {
        if (error !== 'cancel' && error !== 'close') {
          console.error('确认放弃表单修改失败', error)
        }
      })
      .finally(() => {
        confirming = false
      })
  }

  return { guardClose, resetFormSnapshot }
}
