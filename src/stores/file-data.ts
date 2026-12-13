import {
  getFileType,
  getFileSuffix,
  getAvailablePreviewers,
  sortPreviewersByPriority,
} from '../utils'
import { defineStore } from 'pinia'
import type { DirectoryCacheInfo } from '~/types/home'

import useStorageConfigStore from './storage-config'

interface StorageSource {
  id?: number | string | null
  type: {
    description: string
    key: string
  }
}

export interface FileListItem {
  name: string
  displayName?: string
  type: string
  url?: string
  downloadUrl?: string | null
  path?: string
  fullPath?: string
  size?: number
  time?: string
  icon?: string
  preview?: boolean | null
  fileType?: string
  passwordProtected?: boolean
  availablePreviewers?: Array<{ key: string; name: string; priority: number }>
  thumbnailUrl?: string | null
  [key: string]: unknown
}

const LARGE_LIST_THRESHOLD = 2000
const LARGE_LIST_INITIAL_SIZE = 400

const resolveInitialLoadSize = (total: number, configuredSize: number): number => {
  if (total <= 0) {
    return 0
  }

  const normalizedConfiguredSize = Number(configuredSize)
  const safeConfiguredSize =
    Number.isNaN(normalizedConfiguredSize) || normalizedConfiguredSize <= 0
      ? total
      : normalizedConfiguredSize

  if (total <= LARGE_LIST_THRESHOLD) {
    return Math.min(safeConfiguredSize, total)
  }

  return Math.min(safeConfiguredSize, LARGE_LIST_INITIAL_SIZE, total)
}

export const resolveFileIconName = (
  item: Pick<FileListItem, 'type' | 'name' | 'displayName' | 'fileType'>
): string => {
  if (item.type === 'BACK' || item.type === 'FOLDER' || item.type === 'ROOT') {
    return String(item.type).toLowerCase()
  }

  const effectiveName = item.displayName || item.name
  const fileSuffix = getFileSuffix(effectiveName)

  const suffixIcon = constant.getFileIconName(fileSuffix)
  if (suffixIcon) {
    return suffixIcon
  }

  const fileType = item.fileType
  const fileTypeIcon = fileType ? constant.getFileIconName(fileType) : null
  if (fileTypeIcon) {
    return fileTypeIcon
  }

  const categoryType = getFileType(effectiveName)
  const categoryIcon = categoryType ? constant.getFileIconName(categoryType) : null
  if (categoryIcon) {
    return categoryIcon
  }

  return 'file'
}

const processFileItem = (
  item: FileListItem,
  previewerPriorityMap: Record<string, number> | null,
  kkFileViewConfigured: boolean,
  onlyOfficeConfigured: boolean
): FileListItem => {
  if (item.type === 'FILE' && item.preview !== null) {
    const effectiveName = item.displayName || item.name
    const previewers = sortPreviewersByPriority(
      getAvailablePreviewers(effectiveName).filter(
        (previewer) =>
          (previewer.key !== 'kkfileview' || kkFileViewConfigured) &&
          (previewer.key !== 'office' || onlyOfficeConfigured)
      ),
      previewerPriorityMap
    )

    item.availablePreviewers = previewers

    const defaultPreviewer = previewers[0]
    if (defaultPreviewer) {
      item.fileType = defaultPreviewer.key
      item.preview = constant.previewFileType.indexOf(defaultPreviewer.key) !== -1
    } else {
      item.fileType = undefined
      item.preview = false
    }
  }

  if (!item.icon) {
    item.icon = resolveFileIconName(item)
  }
  return item
}

const parsePreviewerPriorityMap = (raw: string): Record<string, number> | null => {
  const parsed = JSON.parse(raw) as Record<string, unknown>
  const normalized = Object.entries(parsed).reduce<Record<string, number>>((acc, [key, value]) => {
    if (typeof value === 'number' && Number.isFinite(value)) {
      acc[key] = value
    }
    return acc
  }, {})

  return Object.keys(normalized).length > 0 ? normalized : null
}

const useFileDataStore = defineStore('fileDataStore', {
  state: () => {
    return {
      currentClickRow: {} as FileListItem | Record<string, never>,
      currentRightClickRow: {} as FileListItem | Record<string, never>,
      currentStorageSource: {
        id: null,
        type: {
          description: '',
          key: '',
        },
      } as StorageSource,
      imgMode: false,
      newImgMode: false,
      oldStorageKey: null as string | null,
      searchParam: '',
      fileListSource: [] as FileListItem[],
      cacheInfo: null as DirectoryCacheInfo | null,
      loadFileSize: -1,
      hasLoadedMore: false,
      audioArray: [] as FileListItem[],
    }
  },
  getters: {
    filterFileByType: (state) => {
      return (type: string) => {
        return state.fileListSource.filter(function (item) {
          if (item.type === 'BACK') {
            return false
          }
          const effectiveName = item.displayName || item.name
          const suffix = effectiveName.substring(effectiveName.lastIndexOf('.') + 1).toLowerCase()
          return (constant.fileTypeMap as Record<string, string[]>)[type].indexOf(suffix) !== -1
        })
      }
    },
    fileList: (state) => {
      if (state.loadFileSize === -1) return []
      let firstIsBack = state.fileListSource[0]?.type === 'BACK'
      let toSize = firstIsBack ? state.loadFileSize + 1 : state.loadFileSize
      toSize = toSize > state.fileListSource.length ? state.fileListSource.length : toSize
      return state.fileListSource.slice(0, toSize)
    },
    getFileUrlByName: (state) => {
      return (name: string) => {
        const item = state.fileListSource.find((item) => item.name === name)
        if (item) {
          return item.url || ''
        }
        return ''
      }
    },
  },
  actions: {
    updateCurrentStorageSource(val: StorageSource) {
      this.currentStorageSource = val
    },
    updateCacheInfo(val: DirectoryCacheInfo | null) {
      this.cacheInfo = val
    },
    updateAudioList(val: FileListItem[]) {
      this.audioArray = val
    },
    updateCurrentClickRow(val: FileListItem | Record<string, never>) {
      this.currentClickRow = val
    },
    updateCurrentRightClickRow(val: FileListItem | Record<string, never>) {
      this.currentRightClickRow = val
    },
    updateFileList(val: FileListItem[]) {
      const storageConfigStore = useStorageConfigStore()
      const kkFileViewConfigured = Boolean(storageConfigStore.globalConfig.kkFileViewUrl?.trim())
      const onlyOfficeConfigured = Boolean(storageConfigStore.globalConfig.onlyOfficeUrl?.trim())
      let previewerPriorityMap: Record<string, number> | null = null
      try {
        const priorityStr = storageConfigStore.globalConfig?.previewerPriority
        if (priorityStr) {
          previewerPriorityMap = parsePreviewerPriorityMap(priorityStr)
        }
      } catch (e) {
        // 解析失败，使用默认优先级
      }
      this.fileListSource = val.map((item) =>
        processFileItem(item, previewerPriorityMap, kkFileViewConfigured, onlyOfficeConfigured)
      )

      const loadSize = resolveInitialLoadSize(
        this.fileListSource.length,
        storageConfigStore.globalConfig.maxShowSize
      )
      this.loadFileSize = loadSize
      this.hasLoadedMore = false

      if (
        this.fileListSource.length > LARGE_LIST_THRESHOLD &&
        loadSize < this.fileListSource.length
      ) {
        console.info('[file-list] large-directory-degrade', {
          total: this.fileListSource.length,
          initialLoadSize: loadSize,
          threshold: LARGE_LIST_THRESHOLD,
        })
      }
    },
    updateOldStorageKey(val: string | null) {
      this.oldStorageKey = val
    },
    updateLoadFileSize(val: number) {
      this.hasLoadedMore = true
      this.loadFileSize = val
    },
  },
})

export default useFileDataStore
