import { ref } from 'vue'
import useUploadGuard from '~/composables/file/upload/useUploadGuard'
import {
  collectFilesFromEvent,
  type UploadEntry,
} from '~/composables/file/upload/dataTransferParser'

type UploadSource = 'drop' | 'paste'
type UploadEvent = ClipboardEvent | DragEvent
type UploadHandler = (files: UploadEntry[], ctx: { source: UploadSource }) => void | Promise<void>
type UploadHook = (ctx: UploadContext) => boolean | void
type UploadCollectHook = (source: UploadSource) => void

interface UploadContext {
  event: UploadEvent
  source: UploadSource
}

interface UseDropPasteUploadOptions {
  enableDrop?: boolean
  enablePaste?: boolean
  onFiles?: UploadHandler
  beforeDrop?: UploadHook
  beforePaste?: UploadHook
  onCollectStart?: UploadCollectHook
  onCollectFail?: UploadCollectHook
  targetSelector?: string
}

const uploadGuard = useUploadGuard()

export default function useDropPasteUpload(options: UseDropPasteUploadOptions = {}) {
  const enableDrop = options.enableDrop !== false
  const enablePaste = options.enablePaste !== false
  const targetSelector = options.targetSelector || 'body'
  const onFiles = typeof options.onFiles === 'function' ? options.onFiles : null
  const beforeDropHook = typeof options.beforeDrop === 'function' ? options.beforeDrop : null
  const beforePasteHook = typeof options.beforePaste === 'function' ? options.beforePaste : null
  const onCollectStart = options.onCollectStart || null
  const onCollectFail = options.onCollectFail || null

  const dropState = ref(false)
  const dropDenied = ref(false)
  const dragItemCount = ref(0)
  let dropArea: HTMLElement | null = null
  let isBound = false
  let dragLeaveTimer: ReturnType<typeof setTimeout> | null = null

  const logEvent = (stage: string, payload: Record<string, unknown>) => {
    console.info(`[drop-upload][${stage}]`, payload)
  }

  const logError = (stage: string, payload: Record<string, unknown>, err: unknown) => {
    console.error(`[drop-upload][${stage}]`, payload, err)
  }

  const resolveDropArea = (): HTMLElement => {
    if (dropArea) {
      return dropArea
    }
    dropArea = (document.querySelector(targetSelector) as HTMLElement | null) || document.body
    return dropArea
  }

  const addDragClass = () => {
    resolveDropArea().classList.add('dragging-over')
  }

  const removeDragClass = () => {
    resolveDropArea().classList.remove('dragging-over')
  }

  const cancelDragLeaveReset = () => {
    if (dragLeaveTimer === null) {
      return
    }
    clearTimeout(dragLeaveTimer)
    dragLeaveTimer = null
  }

  const resetDragState = () => {
    cancelDragLeaveReset()
    removeDragClass()
    dropState.value = false
    dropDenied.value = false
    dragItemCount.value = 0
  }

  const syncDragItemCount = (event: DragEvent) => {
    const items = event.dataTransfer?.items
    if (!items) {
      return
    }
    dragItemCount.value = Array.from(items).filter((item) => item.kind === 'file').length
  }

  const markDropDenied = (event: DragEvent) => {
    if (!enableDrop || !isFileDragEvent(event) || !uploadGuard.isDropDeniedByPermission()) {
      return false
    }
    cancelDragLeaveReset()
    event.preventDefault()
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'none'
    }
    dropDenied.value = true
    return true
  }

  const shouldHandleDrop = (ctx: UploadContext): boolean => {
    if (!enableDrop) {
      return false
    }
    if (!uploadGuard.canDropUpload(ctx)) {
      return false
    }

    return !(beforeDropHook && beforeDropHook(ctx) === false)
  }

  const shouldHandlePaste = (ctx: UploadContext): boolean => {
    if (!enablePaste) {
      return false
    }
    if (!uploadGuard.canPasteUpload(ctx)) {
      return false
    }

    return !(beforePasteHook && beforePasteHook(ctx) === false)
  }

  const isFileDragEvent = (event: DragEvent): boolean => {
    const types = event.dataTransfer?.types
    if (types && Array.from(types).includes('Files')) {
      return true
    }
    if (event.type !== 'drop') {
      return false
    }
    const files = event.dataTransfer?.files
    return Boolean(files && files.length > 0)
  }

  const handleDropOrPaste = (event: Event) => {
    if (!(event instanceof DragEvent) && !(event instanceof ClipboardEvent)) {
      return
    }

    const source: UploadSource = event.type === 'paste' ? 'paste' : 'drop'
    const ctx: UploadContext = { event, source }
    const checker = source === 'paste' ? shouldHandlePaste : shouldHandleDrop
    const dropEvent = event instanceof DragEvent ? event : null
    const clipboardEvent = event instanceof ClipboardEvent ? event : null

    // 即使不允许上传，也需要阻止浏览器对「文件 drop」的默认行为（避免打开文件/离开页面）
    const shouldPreventDefaultForDrop =
      source === 'drop' && dropEvent ? isFileDragEvent(dropEvent) : false
    if (shouldPreventDefaultForDrop) {
      event.stopPropagation()
      event.preventDefault()
    }

    if (!checker(ctx)) {
      if (shouldPreventDefaultForDrop) {
        resetDragState()
      }
      return
    }

    resetDragState()

    // paste 事件不应无条件阻止默认行为，避免影响输入框粘贴；drop 在上面已按需处理
    if (source === 'paste') {
      event.stopPropagation()
      event.preventDefault()
    }

    onCollectStart?.(source)

    const items = clipboardEvent?.clipboardData?.items || dropEvent?.dataTransfer?.items
    logEvent('collect.start', { source, totalItems: items?.length || 0 })

    collectFilesFromEvent(event)
      .then((fileList) => {
        if (!fileList || fileList.length === 0) {
          logEvent('collect.empty', { source })
          onCollectFail?.(source)
          return
        }

        if (!onFiles) {
          logEvent('collect.no-handler', { source, count: fileList.length })
          onCollectFail?.(source)
          return
        }

        logEvent('collect.success', { source, count: fileList.length })
        Promise.resolve(onFiles(fileList, { source })).catch((err: unknown) => {
          logError('collect.handler-error', { source }, err)
        })
      })
      .catch((err: unknown) => {
        logError('collect.fail', { source }, err)
        onCollectFail?.(source)
      })
  }

  const bindEvents = (): (() => void) | null => {
    if (isBound || (enableDrop === false && enablePaste === false)) {
      return null
    }

    const area = resolveDropArea()

    const dragEnterHandler = (event: Event) => {
      if (!(event instanceof DragEvent)) {
        return
      }
      if (!isFileDragEvent(event) || !enableDrop || !shouldHandleDrop({ event, source: 'drop' })) {
        markDropDenied(event)
        return
      }
      cancelDragLeaveReset()
      addDragClass()
      event.stopPropagation()
      event.preventDefault()
      syncDragItemCount(event)
      dropState.value = true
    }

    const dragOverHandler = (event: Event) => {
      if (!(event instanceof DragEvent)) {
        return
      }
      if (!isFileDragEvent(event) || !enableDrop || !shouldHandleDrop({ event, source: 'drop' })) {
        markDropDenied(event)
        return
      }
      cancelDragLeaveReset()
      event.stopPropagation()
      event.preventDefault()
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = 'copy'
      }
      syncDragItemCount(event)
      dropState.value = true
    }

    const dragLeaveHandler = (event: Event) => {
      if (!(event instanceof DragEvent)) {
        return
      }
      if (!enableDrop || (!dropState.value && !dropDenied.value)) {
        return
      }
      event.stopPropagation()
      event.preventDefault()
      cancelDragLeaveReset()
      // 子元素边界会产生连续的 dragleave/dragenter；仅在后续没有拖拽事件时确认离开。
      dragLeaveTimer = setTimeout(() => {
        resetDragState()
      }, 50)
    }

    const windowBlurHandler = () => {
      resetDragState()
    }

    const visibilityChangeHandler = () => {
      if (document.visibilityState === 'hidden') {
        resetDragState()
      }
    }

    area.addEventListener('dragenter', dragEnterHandler, false)
    area.addEventListener('dragover', dragOverHandler, false)
    area.addEventListener('dragleave', dragLeaveHandler, false)
    window.addEventListener('blur', windowBlurHandler, false)
    document.addEventListener('visibilitychange', visibilityChangeHandler, false)

    if (enableDrop) {
      // 用捕获阶段拦截 drop，防止局部处理器停止冒泡后触发浏览器默认打开文件。
      area.addEventListener('drop', handleDropOrPaste, true)
    }
    if (enablePaste) {
      area.addEventListener('paste', handleDropOrPaste, false)
    }

    isBound = true

    const cleanup = () => {
      area.removeEventListener('dragenter', dragEnterHandler, false)
      area.removeEventListener('dragover', dragOverHandler, false)
      area.removeEventListener('dragleave', dragLeaveHandler, false)
      window.removeEventListener('blur', windowBlurHandler, false)
      document.removeEventListener('visibilitychange', visibilityChangeHandler, false)
      if (enableDrop) {
        area.removeEventListener('drop', handleDropOrPaste, true)
      }
      if (enablePaste) {
        area.removeEventListener('paste', handleDropOrPaste, false)
      }
      resetDragState()
      isBound = false
    }

    return cleanup
  }

  let cleanupFn: (() => void) | null = null

  const init = () => {
    if (cleanupFn) {
      return
    }
    cleanupFn = bindEvents()
  }

  const dispose = () => {
    if (cleanupFn) {
      cleanupFn()
      cleanupFn = null
    }
  }

  return {
    dropState,
    dropDenied,
    dragItemCount,
    init,
    dispose,
  }
}
