import useStorageConfigStore from '~/stores/storage-config'
import useRouterData from '~/composables/useRouterData'
import { hasEditableFocus } from '~/composables/file/useFileViewGuards'
import { hasBlockingModalLayer } from '~/composables/useModalLayer'

interface UploadGuardContext {
  event?: Event | ClipboardEvent | DragEvent
  source?: string
}

const GUARD_STAGE = {
  STORAGE: 'deny.storageKey',
  PERMISSION: 'deny.permission',
  DIALOG: 'deny.dialog',
  EDITABLE: 'deny.editable-focus',
  NO_FILE: 'deny.no-file',
}

const storageConfigStore = useStorageConfigStore()
const { storageKey } = useRouterData()

export default function useUploadGuard() {
  const logGuard = (stage: string, ctx: UploadGuardContext) => {
    console.info(`[upload-guard][${stage}]`, ctx)
  }

  const canUploadCommon = (ctx: UploadGuardContext = {}) => {
    if (!storageKey.value) {
      logGuard(GUARD_STAGE.STORAGE, ctx)
      return false
    }
    if (!storageConfigStore.permission.upload) {
      logGuard(GUARD_STAGE.PERMISSION, ctx)
      return false
    }
    if (hasBlockingModalLayer('upload')) {
      logGuard(GUARD_STAGE.DIALOG, ctx)
      return false
    }
    return true
  }

  const canDropUpload = (ctx: UploadGuardContext = {}) => {
    return canUploadCommon(ctx)
  }

  const canPasteUpload = (ctx: UploadGuardContext = {}) => {
    if (!canUploadCommon(ctx)) {
      return false
    }
    if (hasEditableFocus()) {
      logGuard(GUARD_STAGE.EDITABLE, ctx)
      return false
    }
    const clipboardEvent = ctx.event instanceof ClipboardEvent ? ctx.event : null
    const items = clipboardEvent?.clipboardData?.items
    const hasFileItem = Array.from(items || []).some((item) => item.kind === 'file')
    if (!hasFileItem) {
      logGuard(GUARD_STAGE.NO_FILE, ctx)
      return false
    }
    return true
  }

  const isDropDeniedByPermission = () => {
    return (
      !!storageKey.value &&
      !storageConfigStore.permission.upload &&
      !hasBlockingModalLayer('upload')
    )
  }

  return {
    canDropUpload,
    canPasteUpload,
    isDropDeniedByPermission,
  }
}
