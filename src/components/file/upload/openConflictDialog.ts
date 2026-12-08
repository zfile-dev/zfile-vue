import { createApp, h, ref } from 'vue'
import ConflictDialog from './ConflictDialog.vue'
import type { UploadConflictCheckResult, UploadConflictResolution } from '~/services/upload/types'

type ConflictAction = UploadConflictResolution['action']

interface OpenConflictDialogOptions {
  title: string
  description: string
  cancelText: string
  confirmText: string
  availableActions: ConflictAction[]
  strictRename?: boolean
  unavailableNames?: string[]
}

export const openConflictDialog = (
  conflicts: UploadConflictCheckResult[],
  options: OpenConflictDialogOptions
): Promise<UploadConflictResolution[] | null> => {
  return new Promise((resolve) => {
    const mountNode = document.createElement('div')
    const visible = ref(true)
    let settled = false

    const instance = createApp({
      render() {
        return h(ConflictDialog, {
          visible: visible.value,
          conflicts,
          dialogTitle: options.title,
          dialogDescription: options.description,
          cancelText: options.cancelText,
          confirmText: options.confirmText,
          availableActions: options.availableActions,
          strictRename: options.strictRename,
          unavailableNames: options.unavailableNames,
          'onUpdate:visible': (value: boolean) => {
            visible.value = value
          },
          onConfirm: (resolutions: UploadConflictResolution[]) => {
            finish(resolutions)
          },
          onCancel: () => {
            finish(null)
          },
        })
      },
    })

    const finish = (result: UploadConflictResolution[] | null) => {
      if (settled) {
        return
      }
      settled = true
      visible.value = false
      instance.unmount()
      mountNode.remove()
      resolve(result)
    }

    document.body.appendChild(mountNode)
    instance.mount(mountNode)
  })
}
