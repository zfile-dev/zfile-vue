import type { UploadEntry, UploadEntryFile } from '~/composables/file/upload/dataTransferParser'

type DirectoryPickerWindow = Window & {
  showDirectoryPicker?: (options?: {
    mode?: 'read' | 'readwrite'
  }) => Promise<FileSystemDirectoryHandle>
}

type IterableDirectoryHandle = FileSystemDirectoryHandle & {
  values: () => AsyncIterable<FileSystemHandle>
}

const getDirectoryPicker = () => {
  if (typeof window === 'undefined') {
    return undefined
  }
  return (window as DirectoryPickerWindow).showDirectoryPicker
}

const isDirectoryPickerSupported = () => typeof getDirectoryPicker() === 'function'

const requestDirectoryHandle = async (): Promise<FileSystemDirectoryHandle | null> => {
  const showDirectoryPicker = getDirectoryPicker()
  if (!showDirectoryPicker) {
    return null
  }
  try {
    return await showDirectoryPicker.call(window, { mode: 'read' })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return null
    }
    throw error
  }
}

const collectDirectory = async (
  handle: FileSystemDirectoryHandle,
  path: string,
  result: UploadEntry[]
) => {
  let isEmpty = true
  for await (const child of (handle as IterableDirectoryHandle).values()) {
    isEmpty = false
    const childPath = `${path}/${child.name}`
    if (child.kind === 'file') {
      const file = (await (child as FileSystemFileHandle).getFile()) as UploadEntryFile
      file.dropUploadPath = childPath
      result.push(file)
    } else {
      await collectDirectory(child as FileSystemDirectoryHandle, childPath, result)
    }
  }
  if (isEmpty) {
    result.push({ path, isEmptyDirectory: true })
  }
}

const collectEntriesFromDirectoryHandle = async (
  handle: FileSystemDirectoryHandle
): Promise<UploadEntry[]> => {
  const result: UploadEntry[] = []
  await collectDirectory(handle, `/${handle.name}`, result)
  return result
}

export { collectEntriesFromDirectoryHandle, isDirectoryPickerSupported, requestDirectoryHandle }
