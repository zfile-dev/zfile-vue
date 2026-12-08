import type { ComputedRef, Ref } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import MessageBox from '~/components/messageBox/messageBox'
import useBeforeUnloadGuard from '~/composables/admin/useBeforeUnloadGuard'

interface UseUnsavedChangesGuardOptions {
  loading?: Ref<boolean>
  saving?: Ref<boolean>
  saveDisabled?: Ref<boolean>
  save?: () => unknown
}

const settled = (flag: Ref<boolean>) =>
  new Promise<void>((resolve) => {
    if (!flag.value) return resolve()
    const stop = watch(flag, (value) => {
      if (value) return
      stop()
      resolve()
    })
  })

const confirmLeave = async (canSave: boolean) => {
  try {
    if (canSave) {
      await MessageBox.confirm('离开前要保存这些更改吗？', '有未保存的更改', {
        type: 'warning',
        confirmButtonText: '保存并离开',
        secondaryButtonText: '不保存，直接离开',
        cancelButtonText: '留在此页',
        distinguishCancelAndClose: true,
      })
      return 'save'
    }
    await MessageBox.confirm('离开此页面后，这些更改将丢失。', '有未保存的更改', {
      type: 'warning',
      danger: true,
      confirmButtonText: '不保存，直接离开',
      cancelButtonText: '留在此页',
    })
    return 'discard'
  } catch (action) {
    return action === 'secondary' ? 'discard' : 'stay'
  }
}

export default function useUnsavedChangesGuard(
  dirty: Ref<boolean> | ComputedRef<boolean>,
  options: UseUnsavedChangesGuardOptions = {}
) {
  const confirmNavigation = async () => {
    if (options.saving) await settled(options.saving)
    if (options.loading?.value || !dirty.value) return true
    const decision = await confirmLeave(!!options.save && !options.saveDisabled?.value)
    if (decision !== 'save') return decision === 'discard'
    try {
      await options.save?.()
    } catch (err) {
      console.error('[UnsavedChangesGuard] 保存失败，留在当前页面:', err)
    }
    return !dirty.value
  }

  onBeforeRouteLeave(confirmNavigation)

  useBeforeUnloadGuard(dirty)
  return confirmNavigation
}
