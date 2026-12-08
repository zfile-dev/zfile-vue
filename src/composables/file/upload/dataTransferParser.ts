export type UploadEntryFile = File & {
  dropUploadPath?: string
  path?: string
}

export type EmptyDirectoryEntry = {
  path: string
  isEmptyDirectory: true
}

export type UploadEntry = UploadEntryFile | EmptyDirectoryEntry
type FileTreeNode = UploadEntry | FileTreeNode[]
type DataTransferItemWithEntry = DataTransferItem & {
  getAsEntry?: () => FileSystemEntry | null
}

const readEntriesSync = (dirReader: FileSystemDirectoryReader): Promise<FileSystemEntry[]> => {
  return new Promise((resolve) => {
    dirReader.readEntries((res) => {
      resolve(res)
    })
  })
}

const fileSync = (item: FileSystemFileEntry): Promise<UploadEntryFile> => {
  return new Promise((resolve) => {
    item.file((res) => resolve(res as UploadEntryFile))
  })
}

const flattenArray = (array: FileTreeNode[], result: UploadEntry[]) => {
  for (let i = 0; i < array.length; i++) {
    const current = array[i]
    if (Array.isArray(current)) {
      flattenArray(current, result)
    } else {
      result.push(current)
    }
  }
}

const getFileTree = async (entry: FileSystemEntry): Promise<FileTreeNode | undefined> => {
  const path = entry.fullPath || ''
  const dir: FileTreeNode[] = []
  if (entry.isFile) {
    const resFile = await fileSync(entry as FileSystemFileEntry)
    resFile.dropUploadPath = path
    return resFile
  }
  if (entry.isDirectory) {
    const dirReader = (entry as FileSystemDirectoryEntry).createReader()
    const entries: FileSystemEntry[] = []
    let batch: FileSystemEntry[]
    while ((batch = await readEntriesSync(dirReader)).length > 0) {
      entries.push(...batch)
    }
    if (entries.length === 0) {
      return { path, isEmptyDirectory: true }
    }
    for (let i = 0; i < entries.length; i++) {
      const item = await getFileTree(entries[i])
      if (item) {
        dir.push(item)
      }
    }
    return dir
  }
  return undefined
}

const getFilesByDataTransferItemList = async (
  dataTransferItemList?: DataTransferItemList | null
): Promise<UploadEntry[]> => {
  const toast = useToast()
  const fileList: UploadEntry[] = []
  const directoryEntryList: FileSystemEntry[] = []

  if (!dataTransferItemList) {
    return fileList
  }

  const items = Array.from(dataTransferItemList)
  for (let index = 0; index < items.length; index++) {
    const itemInfo = items[index]
    let item: FileSystemEntry | null = null
    if (itemInfo.webkitGetAsEntry) {
      item = itemInfo.webkitGetAsEntry()
      if (!item) {
        const file = itemInfo.getAsFile?.()
        if (file) {
          fileList.push(file as UploadEntryFile)
          continue
        }
      }
    } else if ((itemInfo as DataTransferItemWithEntry).getAsEntry) {
      item = (itemInfo as DataTransferItemWithEntry).getAsEntry?.() || null
    } else {
      toast.warning('浏览器不支持拖拽/粘贴上传')
      return []
    }
    if (item) {
      directoryEntryList.push(item)
    }
  }

  if (directoryEntryList.length > 0) {
    for (let index = 0; index < directoryEntryList.length; index++) {
      const entryItem = directoryEntryList[index]
      const fileTree = await getFileTree(entryItem)
      if (!fileTree) {
        continue
      }
      if (Array.isArray(fileTree)) {
        flattenArray(fileTree, fileList)
      } else {
        fileList.push(fileTree)
      }
    }
  }

  return fileList
}

const collectFilesFromEvent = async (event: ClipboardEvent | DragEvent): Promise<UploadEntry[]> => {
  const items =
    event instanceof ClipboardEvent ? event.clipboardData?.items : event.dataTransfer?.items
  return getFilesByDataTransferItemList(items)
}

export { collectFilesFromEvent }
