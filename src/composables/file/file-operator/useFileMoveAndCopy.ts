import { moveFolderReq, moveFileReq, copyFileReq, copyFolderReq } from '~/api/home/file-operator'
import { loadFileListReq } from '~/api/home/home'
import useStorageConfigStore from '~/stores/storage-config'
import useRouterData from '~/composables/useRouterData'
import useFileSelect from '~/composables/file/useFileSelect'
import useFilePwd from '~/composables/file/useFilePwd'
import useFileData from '~/composables/file/useFileData'
import useBatchOperatorResult, {
  type BatchOperatorResultItem,
} from '~/composables/file/useBatchOperatorResult'
import selectFolder from '~/components/file/selectFolder'
import type { SelectFolderConfirmResult } from '~/components/file/selectFolder/types'
import { openConflictDialog } from '~/components/file/upload/openConflictDialog'
import type { UploadConflictCheckResult, UploadConflictResolution } from '~/services/upload/types'
import { concatPath, formatPathForDisplay } from '~/utils'
import { getErrorMessage } from '~/utils/http-error'
import { reserveCopyName } from '~/utils/copyConflict'

interface BatchOperatorItem {
  success?: boolean
  [key: string]: unknown
}

interface MoveOrCopyParam {
  storageKey?: string
  path: string
  nameList: string[]
  targetPath: string
  targetNameList: string[]
  srcPathPassword: string
  sourceFolderPasswordList: string[]
  targetPathPassword: string
}

interface MoveOrCopyContext {
  storageKey: string
  basePath: string
}

type MoveOrCopyReqFun = (_param: MoveOrCopyParam) => Promise<{ data: BatchOperatorItem[] }>
type MoveOrCopyPermission = 'copy' | 'move'

interface MoveOrCopyBatchTask {
  itemType: Extract<FileItemType, 'FILE' | 'FOLDER'>
  sourcePath: string
  nameList: string[]
  targetNameList: string[]
  sizeList: number[]
  srcPathPassword: string
  sourceFolderPasswordList: string[]
}

interface MoveOrCopyReqMap {
  FILE: MoveOrCopyReqFun
  FOLDER: MoveOrCopyReqFun
}

interface TargetDirectoryItem {
  name?: string
  type?: FileItemType
}

interface TargetDirectoryResponse {
  data?: {
    files?: TargetDirectoryItem[]
  }
}

interface CopyCandidate {
  id: string
  name: string
  type: Extract<FileItemType, 'FILE' | 'FOLDER'>
  size: number
}

export default function useFileMoveAndCopy() {
  const toast = useToast()
  const storageConfigStore = useStorageConfigStore()
  const { storageKey, currentPath } = useRouterData()
  const { selectRows } = useFileSelect()
  const { getPathPwd } = useFilePwd()
  const { open: openBatchOperatorResultDialog } = useBatchOperatorResult()
  const { loadFile } = useFileData()

  const buildBatchTasks = (): MoveOrCopyBatchTask[] => {
    const taskMap = new Map<string, MoveOrCopyBatchTask>()

    selectRows.value.forEach((item) => {
      if (item.type !== 'FILE' && item.type !== 'FOLDER') {
        return
      }

      const sourcePath = item.path || '/'
      const taskKey = `${item.type}::${sourcePath}`
      const existingTask = taskMap.get(taskKey)

      if (existingTask) {
        existingTask.nameList.push(item.name)
        existingTask.targetNameList.push(item.name)
        existingTask.sizeList.push(item.size || 0)
        existingTask.sourceFolderPasswordList.push(
          item.type === 'FOLDER' ? getPathPwd(concatPath(sourcePath, item.name)) : ''
        )
        return
      }

      taskMap.set(taskKey, {
        itemType: item.type,
        sourcePath,
        nameList: [item.name],
        targetNameList: [item.name],
        sizeList: [item.size || 0],
        srcPathPassword: getPathPwd(sourcePath),
        sourceFolderPasswordList: [
          item.type === 'FOLDER' ? getPathPwd(concatPath(sourcePath, item.name)) : '',
        ],
      })
    })

    return Array.from(taskMap.values())
  }

  const buildSkippedResultItems = (
    batchTask: MoveOrCopyBatchTask,
    title: string
  ): BatchOperatorResultItem[] => {
    return batchTask.nameList.map((name) => ({
      success: false,
      path: batchTask.sourcePath,
      name,
      message: `目标文件夹与源文件夹相同，无法${title}`,
      type: batchTask.itemType,
    }))
  }

  const resolveBatchErrorMessage = (error: unknown, title: string) =>
    getErrorMessage(error, `${title}失败，请稍后重试`)

  const buildCopyCandidates = (batchTasks: MoveOrCopyBatchTask[]): CopyCandidate[] => {
    return batchTasks.flatMap((batchTask, batchIndex) =>
      batchTask.nameList.map((name, itemIndex) => ({
        id: `copy-${batchIndex}-${itemIndex}`,
        name,
        type: batchTask.itemType,
        size: batchTask.sizeList[itemIndex] || 0,
      }))
    )
  }

  const loadTargetDirectoryItems = async (
    context: MoveOrCopyContext,
    targetPath: string
  ): Promise<TargetDirectoryItem[]> => {
    const response = (await loadFileListReq({
      storageKey: context.storageKey,
      path: targetPath,
      password: getPathPwd(targetPath),
    })) as TargetDirectoryResponse
    return response.data?.files || []
  }

  const prepareCopyTasks = async (
    batchTasks: MoveOrCopyBatchTask[],
    context: MoveOrCopyContext,
    targetPath: string
  ): Promise<MoveOrCopyBatchTask[] | null> => {
    const targetItems = await loadTargetDirectoryItems(context, targetPath)
    const candidates = buildCopyCandidates(batchTasks)
    const existingItemMap = new Map(
      targetItems
        .filter((item): item is TargetDirectoryItem & { name: string } => Boolean(item.name))
        .map((item) => [item.name, item])
    )
    const reservedNames = new Set(existingItemMap.keys())
    const unavailableNames = new Set(existingItemMap.keys())
    const conflictCandidateIds = new Set<string>()
    const conflicts: UploadConflictCheckResult[] = []

    for (const candidate of candidates) {
      const existingItem = existingItemMap.get(candidate.name)
      const exists = Boolean(existingItem)
      const batchConflict = !exists && reservedNames.has(candidate.name)

      if (!exists && !batchConflict) {
        reservedNames.add(candidate.name)
        unavailableNames.add(candidate.name)
        continue
      }

      conflictCandidateIds.add(candidate.id)
      conflicts.push({
        id: candidate.id,
        path: targetPath,
        name: candidate.name,
        type: candidate.type,
        size: candidate.size,
        exists,
        existingType:
          existingItem?.type === 'FILE' || existingItem?.type === 'FOLDER'
            ? existingItem.type
            : undefined,
        suggestedName: reserveCopyName(candidate.name, candidate.type, reservedNames),
        directoryConflict: existingItem?.type === 'FOLDER',
        batchConflict,
        writable: true,
      })
    }

    let decisionMap = new Map<string, UploadConflictResolution>()
    if (conflicts.length > 0) {
      const decisions = await openConflictDialog(conflicts, {
        title: '复制冲突处理',
        description: `${conflicts.length} 个项目与目标位置的同名项冲突，可重命名保留或跳过`,
        cancelText: '取消复制',
        confirmText: '继续复制',
        availableActions: ['rename', 'skip'],
        strictRename: true,
        unavailableNames: Array.from(unavailableNames),
      })
      if (decisions === null) {
        return null
      }
      decisionMap = new Map(decisions.map((decision) => [decision.id, decision]))
    }

    return batchTasks
      .map((batchTask, batchIndex) => {
        const nameList: string[] = []
        const targetNameList: string[] = []
        const sizeList: number[] = []
        const sourceFolderPasswordList: string[] = []

        batchTask.nameList.forEach((name, itemIndex) => {
          const id = `copy-${batchIndex}-${itemIndex}`
          const decision = decisionMap.get(id)
          if (conflictCandidateIds.has(id) && (!decision || decision.action === 'skip')) {
            return
          }

          nameList.push(name)
          targetNameList.push(
            decision?.action === 'rename' && decision.finalName ? decision.finalName : name
          )
          sizeList.push(batchTask.sizeList[itemIndex] || 0)
          sourceFolderPasswordList.push(batchTask.sourceFolderPasswordList[itemIndex] || '')
        })

        return {
          ...batchTask,
          nameList,
          targetNameList,
          sizeList,
          sourceFolderPasswordList,
        }
      })
      .filter((batchTask) => batchTask.nameList.length > 0)
  }

  const moveOrCopy = async (
    title: string,
    reqMap: MoveOrCopyReqMap,
    permission: MoveOrCopyPermission
  ) => {
    if (!storageConfigStore.permission[permission]) {
      toast.warning(`没有${title}文件或文件夹的权限`)
      return
    }

    const context: MoveOrCopyContext = {
      storageKey: String(storageKey.value ?? ''),
      basePath: currentPath.value,
    }
    const batchTasks = buildBatchTasks()

    if (!batchTasks.length) {
      toast.warning(`请先选择要${title}的文件或文件夹`)
      return
    }

    let result: SelectFolderConfirmResult
    try {
      const selectedItems = selectRows.value.filter(
        (item) => item.type === 'FILE' || item.type === 'FOLDER'
      )
      const sourcePaths = new Set(batchTasks.map((item) => item.sourcePath))
      const itemSummary =
        selectedItems.length === 1
          ? `「${selectedItems[0].name}」`
          : `「${selectedItems[0].name}」等 ${selectedItems.length} 项`
      const sourceSummary =
        sourcePaths.size === 1
          ? `来自 ${formatPathForDisplay(batchTasks[0].sourcePath)}`
          : `来自 ${sourcePaths.size} 个目录`
      result = await selectFolder(
        title,
        context.storageKey,
        context.basePath,
        `${itemSummary} · ${sourceSummary}`
      )
    } catch {
      return
    }

    if (!storageConfigStore.permission[permission]) {
      result.controller.setLoading(false)
      result.controller.close()
      toast.warning(`没有${title}文件或文件夹的权限`)
      return
    }

    const targetPath = result.value
    let executableTasks =
      permission === 'copy'
        ? batchTasks
        : batchTasks.filter((item) => item.sourcePath !== targetPath)
    const skippedResults =
      permission === 'move'
        ? batchTasks
            .filter((item) => item.sourcePath === targetPath)
            .flatMap((item) => buildSkippedResultItems(item, title))
        : []

    if (skippedResults.length > 0) {
      console.info(`[文件${title}] 检测到同目录批次，已跳过`, {
        skippedBatchCount: skippedResults.length,
        targetPath,
      })
    }

    if (!executableTasks.length) {
      result.controller.setLoading(false)
      result.controller.close()
      toast.warning('目标文件夹与源文件夹相同')
      return
    }

    if (permission === 'copy') {
      try {
        const preparedTasks = await prepareCopyTasks(executableTasks, context, targetPath)
        if (preparedTasks === null) {
          result.controller.setLoading(false)
          result.controller.close()
          return
        }
        executableTasks = preparedTasks
      } catch (error) {
        result.controller.setLoading(false)
        result.controller.close()
        toast.error(resolveBatchErrorMessage(error, '复制冲突检测'))
        return
      }

      if (!executableTasks.length) {
        result.controller.setLoading(false)
        result.controller.close()
        toast.info('所有同名项目均已跳过')
        return
      }
    }

    const aggregatedResults: BatchOperatorResultItem[] = [...skippedResults]

    try {
      console.info(`[文件${title}] 开始执行批量任务`, {
        totalSelectedCount: selectRows.value.length,
        batchCount: executableTasks.length,
        skippedCount: skippedResults.length,
        targetPath,
      })

      for (const batchTask of executableTasks) {
        const param: MoveOrCopyParam = {
          storageKey: context.storageKey,
          path: batchTask.sourcePath,
          nameList: batchTask.nameList,
          targetPath,
          targetNameList: batchTask.targetNameList,
          srcPathPassword: batchTask.srcPathPassword,
          sourceFolderPasswordList: batchTask.sourceFolderPasswordList,
          targetPathPassword: getPathPwd(targetPath),
        }

        console.info(`[文件${title}] 执行批次`, {
          itemType: batchTask.itemType,
          sourcePath: batchTask.sourcePath,
          targetPath,
          count: batchTask.nameList.length,
          nameList: batchTask.nameList,
        })

        try {
          const reqFun = reqMap[batchTask.itemType]
          const res = await reqFun(param)
          const data = (res.data || []) as Omit<BatchOperatorResultItem, 'type'>[]
          aggregatedResults.push(
            ...data.map((item) => ({
              ...item,
              type: batchTask.itemType,
            }))
          )
        } catch (error) {
          const message = resolveBatchErrorMessage(error, title)
          console.error(`[文件${title}] 批次执行失败`, {
            itemType: batchTask.itemType,
            sourcePath: batchTask.sourcePath,
            targetPath,
            count: batchTask.nameList.length,
            error,
          })
          aggregatedResults.push(
            ...batchTask.nameList.map((name) => ({
              success: false,
              path: batchTask.sourcePath,
              name,
              message,
              type: batchTask.itemType,
            }))
          )
        }
      }

      const hasFail = aggregatedResults.some((item) => item.success === false)
      console.info(`[文件${title}] 批量任务执行完成`, {
        batchCount: executableTasks.length,
        totalResultCount: aggregatedResults.length,
        failCount: aggregatedResults.filter((item) => item.success === false).length,
      })

      if (hasFail) {
        openBatchOperatorResultDialog(aggregatedResults, title)
      } else {
        toast.success(`${title}成功`)
      }
    } finally {
      result.controller.setLoading(false)
      result.controller.close()
      loadFile()
    }
  }

  const copyTo = () => {
    if (!storageConfigStore.permission.copy) {
      toast.warning('没有复制文件或文件夹的权限')
      return
    }

    const hasSelectedFile = selectRows.value.some((item) => item.type === 'FILE')
    const hasSelectedFolder = selectRows.value.some((item) => item.type === 'FOLDER')

    if (hasSelectedFolder && storageConfigStore.folderConfig.metadata.supportCopyFolder === false) {
      toast.warning('当前存储源不支持复制文件夹')
      return
    }
    if (hasSelectedFile && storageConfigStore.folderConfig.metadata.supportCopyFile === false) {
      toast.warning('当前存储源不支持复制文件')
      return
    }
    moveOrCopy(
      '复制',
      {
        FILE: copyFileReq as MoveOrCopyReqFun,
        FOLDER: copyFolderReq as MoveOrCopyReqFun,
      },
      'copy'
    )
  }

  const moveTo = () => {
    if (!storageConfigStore.permission.move) {
      toast.warning('没有移动文件或文件夹的权限')
      return
    }

    const hasSelectedFolder = selectRows.value.some((item) => item.type === 'FOLDER')

    if (hasSelectedFolder && storageConfigStore.folderConfig.metadata.supportMoveFolder === false) {
      toast.warning('当前存储源不支持移动文件夹')
      return
    }
    moveOrCopy(
      '移动',
      {
        FILE: moveFileReq as MoveOrCopyReqFun,
        FOLDER: moveFolderReq as MoveOrCopyReqFun,
      },
      'move'
    )
  }

  return {
    moveTo,
    copyTo,
  }
}
