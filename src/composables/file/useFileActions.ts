import { computed, type Component, type ComputedRef } from 'vue'
import IconCheck from '~icons/mdi/check'
import { actionPermissionDeniedReason, menuSelectionScenes } from '~/utils/menu-selection'
import { concatPathAndEncodeAll } from '~/utils'

import useStorageConfigStore from '~/stores/storage-config'
import useFileSelect from '~/composables/file/useFileSelect'
import useFileData from '~/composables/file/useFileData'
import useFilePreview from '~/composables/file/useFilePreview'
import useFileOperator from '~/composables/file/useFileOperator'
import useFileLink from '~/composables/file/useFileLink'
import useFileShare from '~/composables/file/useFileShare'
import useFileUpload from '~/composables/file/upload/useFileUpload'
import useShareActions from '~/composables/file/useShareActions'
import useShareData from '~/composables/share/useShareData'
import useFavorite from '~/composables/file/useFavorite'
import useRouterData from '~/composables/useRouterData'
import { copyDownloadLinks } from '~/composables/file/useDownloadHelper'
import useMobileActionLayout from '~/composables/file/useMobileActionLayout'
import useActionBarCustomize from '~/composables/file/useActionBarCustomize'
import useSetting from '~/composables/header/useSetting'
import useFileSearch from '~/composables/file/useFileSearch'
import useEdition from '~/composables/useEdition'
import useFileDataStore from '~/stores/file-data'
import type { FileActionCatalogItem as ActionCatalogItem } from '~/types/action-bar'
import useContextMenuCustomize from '~/composables/file/useContextMenuCustomize'
import useFileContextMenu from '~/composables/file/useFileContextMenu'
import useGalleryViewMode from '~/composables/file/useGalleryViewMode'
import {
  GROUP_ORDER,
  hasMenuConfig,
  orderMenuSubItems,
  resolveMenuConfig,
} from '~/composables/file/menuCustomizeShared'
import type {
  ActionMode,
  SwitchViewTarget,
  SwitchGroupingTarget,
  ActionOption,
  ActionRow,
  ActionPermission,
  ActionSelectStatistics,
  ActionMetadata,
  ActionHandlers,
  ActionCtx,
  ActionDef,
  ActionSubItem,
  FileAction,
} from './useFileActions.types'
import { createActionDefs } from './useFileActions.defs'

export type { FileAction }

const sortByOrder = <T extends { order?: number }>(list: T[]): T[] => {
  return [...list].sort((a, b) => (a.order || 0) - (b.order || 0))
}

const toActionRowList = (rows: FileItem[]): ActionRow[] => {
  return (rows || []) as ActionRow[]
}

const toActionRow = (row: FileItem | null): ActionRow | null => {
  return row ? (row as ActionRow) : null
}

export default function useFileActions(options: ActionOption = {}) {
  const toast = useToast()
  const mode: ActionMode = options.mode || 'normal'
  const isShareMode = mode === 'share'

  const storageConfigStore = useStorageConfigStore()
  const { selectRow, selectRows, selectStatistics } = useFileSelect()
  const { openRow: normalOpenRow, loadFile } = useFileData()
  const { openKkFileView, openWithPreviewer } = useFilePreview()
  const {
    rename,
    downloadSingleFile,
    batchDownloadFiles,
    packageDownloadFiles,
    moveTo,
    copyTo,
    newFolder,
    newFile,
    batchDelete,
  } = useFileOperator()
  const { copyPathLinks, openGenerateLinkDialog } = useFileLink()
  const { openCreateShareDialog } = useFileShare()
  const { openUploadDialog, openUploadFolderDialog } = useFileUpload()
  const shareActions = isShareMode ? useShareActions() : null
  const shareData = isShareMode ? useShareData() : null
  const favorite = useFavorite()
  const { routeRef, storageKey } = useRouterData()
  const { openSettingVisible, zfileSettingCache } = useSetting()
  const fileDataStore = useFileDataStore()
  const { setGalleryModeManually } = useGalleryViewMode()
  const { showSearchResult, suspendSearch } = useFileSearch()
  const router = useRouter()

  const permissions = computed<ActionPermission>(() => {
    const source = storageConfigStore.userPermission
    return {
      open: Boolean(source.open),
      preview: Boolean(source.preview),
      download: Boolean(source.download),
      batchDownload: Boolean(source.batchDownload),
      packageDownload: Boolean(source.packageDownload),
      copyDownloadLink: Boolean(source.copyDownloadLink),
      pathLink: Boolean(source.pathLink),
      shortLink: Boolean(source.shortLink),
      bothLink: Boolean(source.bothLink),
      createShareLink: Boolean(source.createShareLink),
      rename: Boolean(source.rename),
      move: Boolean(source.move),
      copy: Boolean(source.copy),
      delete: Boolean(source.delete),
      newFolder: Boolean(source.newFolder),
      newFile: Boolean(source.newFile),
      upload: Boolean(source.upload),
      uploadFolder: Boolean(source.uploadFolder),
    }
  })

  const globalConfig = computed(() => {
    return (storageConfigStore.globalConfig || {}) as GlobalConfig
  })

  const shareOpenRow = (row: ActionRow | null) => {
    if (!row) {
      return
    }
    if (row.type === 'FOLDER') {
      shareActions?.openFolder(row)
    } else {
      shareActions?.previewFile(row)
    }
  }

  const downloadShareFile = () => {
    const row = toActionRow(selectRow.value)
    if (!row) {
      toast.warning('请选择要下载的文件')
      return
    }
    if (row.type === 'FOLDER') {
      toast.warning('暂不支持下载文件夹')
      return
    }
    shareActions?.downloadFile(row)
  }

  const batchDownloadShare = () => {
    shareActions?.batchDownload(toActionRowList(selectRows.value || []))
  }

  const packageDownloadShare = () => {
    shareActions?.packageDownload(toActionRowList(selectRows.value || []))
  }

  const copyShareDownload = async () => {
    const files = toActionRowList(selectRows.value || []).filter((item) => item.type === 'FILE')
    if (!files.length) {
      toast.warning('请选择文件')
      return
    }
    await shareActions?.copyDownloadLink(files)
  }

  const copyDownloadLink = () => {
    const rows = toActionRowList(selectRows.value || []).filter((item) => item.type === 'FILE')
    copyDownloadLinks(rows, {
      buildUrl: (row: ActionRow) => row.url,
      emptyMsg: '请选择文件',
      errorMsg: '未获取到下载链接',
      successMsg: '下载链接已复制',
    })
  }

  const openNewTab = (row: ActionRow | null) => {
    if (!row?.name && row?.type !== 'ROOT') {
      return
    }
    // ROOT 类型的 path 是 storageKey，直接用它构建 URL
    if (row.type === 'ROOT') {
      window.open('/' + row.path)
      return
    }
    if (!storageKey.value) {
      console.warn('[file-action] open-new-tab skipped: missing storageKey', {
        fileName: row.name,
        rowPath: row.path,
        mode,
      })
      return
    }

    const targetPath = concatPathAndEncodeAll('/', storageKey.value, row.path, row.name)
    console.info('[file-action] open-new-tab', {
      fileName: row.name,
      rowPath: row.path,
      targetPath,
      mode,
    })
    window.open(targetPath, '_blank')
  }

  const reload = () => {
    window.location.reload()
  }

  const refreshDirectory = () => {
    if (isShareMode) {
      const currentPath = String(routeRef.value?.query?.path || '/')
      shareData?.loadShareFiles(currentPath)
    } else {
      loadFile(undefined)
    }
  }

  const openWith = (previewerKey: string) => {
    const row = toActionRow(selectRow.value)

    if (!row || !previewerKey) {
      return
    }
    console.info('[file-action] open-with', {
      previewerKey,
      fileName: row.name,
      mode,
    })
    openWithPreviewer(row, previewerKey)
  }

  const openInFolder = (row: ActionRow | null) => {
    if (!row?.path) return
    suspendSearch()
    router.push(concatPathAndEncodeAll('/', storageKey.value, row.path))
  }

  const switchViewType = (targetType: SwitchViewTarget) => {
    if (targetType === 'gallery') {
      setGalleryModeManually(true)
      console.info('[file-action] switch-view', {
        targetType,
        viewType: zfileSettingCache.value?.view?.type,
        imgMode: fileDataStore.imgMode,
      })
      return
    }
    zfileSettingCache.value.view.type = targetType
    setGalleryModeManually(false)
    console.info('[file-action] switch-view', {
      targetType,
      viewType: zfileSettingCache.value?.view?.type,
      imgMode: fileDataStore.imgMode,
    })
  }

  const switchGroupingMode = (targetType: SwitchGroupingTarget) => {
    if (targetType === 'none') {
      zfileSettingCache.value.grouping.enabled = false
      console.info('[file-action] switch-grouping-mode', {
        targetType,
        enabled: zfileSettingCache.value.grouping.enabled,
        mode: zfileSettingCache.value.grouping.mode,
        includeFolder: zfileSettingCache.value.grouping.includeFolder,
      })
      return
    }
    zfileSettingCache.value.grouping.enabled = true
    zfileSettingCache.value.grouping.mode = targetType
    console.info('[file-action] switch-grouping-mode', {
      targetType,
      enabled: zfileSettingCache.value.grouping.enabled,
      mode: zfileSettingCache.value.grouping.mode,
      includeFolder: zfileSettingCache.value.grouping.includeFolder,
    })
  }

  const toggleGroupingIncludeFolder = () => {
    zfileSettingCache.value.grouping.includeFolder = !zfileSettingCache.value.grouping.includeFolder
    console.info('[file-action] toggle-grouping-include-folder', {
      enabled: zfileSettingCache.value.grouping.enabled,
      mode: zfileSettingCache.value.grouping.mode,
      includeFolder: zfileSettingCache.value.grouping.includeFolder,
    })
  }

  const openSetting = () => {
    console.info('[file-action] open-setting', {
      from: 'contextmenu',
      mode,
    })
    openSettingVisible()
  }

  const handlerSet: ActionHandlers = {
    openRow: isShareMode
      ? shareOpenRow
      : (row) => normalOpenRow(row as unknown as Parameters<typeof normalOpenRow>[0], true),
    openNewTab,
    openKkFileView: openKkFileView as unknown as (row: ActionRow) => void,
    downloadSingleFile: downloadSingleFile as unknown as (row?: ActionRow | null) => void,
    downloadShareFile,
    batchDownloadFiles: batchDownloadFiles as unknown as (rows?: ActionRow[] | null) => void,
    packageDownloadFiles: packageDownloadFiles as unknown as () => void,
    batchDownloadShare,
    packageDownloadShare,
    copyDownloadLink,
    copyPathLinks,
    copyShareDownload,
    openGenerateLinkDialog: openGenerateLinkDialog as (type: string) => void,
    openCreateShareDialog: openCreateShareDialog as () => void,
    rename: rename as () => void,
    moveTo: moveTo as () => void,
    copyTo: copyTo as () => void,
    newFolder: newFolder as unknown as (basePath?: string) => Promise<void>,
    newFile: newFile as unknown as (
      basePath?: string | null,
      presetType?: string | null
    ) => Promise<void>,
    openUploadDialog: openUploadDialog as () => void,
    openUploadFolderDialog: openUploadFolderDialog as () => void,
    batchDelete: batchDelete as () => void,
    reload,
    refreshDirectory,
    toggleFavorite: (row) => favorite.toggleFavorite(row),
    openWith,
    openInFolder,
    switchViewType,
    switchGroupingMode,
    toggleGroupingIncludeFolder,
    openSetting,
  }

  const license = useEdition()

  const actionDefs = createActionDefs({
    mode,
    proAuthorized: license.proAuthorized,
    zfileSettingCache,
    fileDataStore,
    favorite,
    showSearchResult,
  })

  const getCtx = (): ActionCtx => {
    return {
      mode,
      isShareMode,
      permission: permissions.value,
      globalConfig: globalConfig.value,
      selectRow: toActionRow(selectRow.value),
      selectRows: toActionRowList(selectRows.value || []),
      selectStatistics: selectStatistics.value as ActionSelectStatistics,
      metadata: (storageConfigStore.folderConfig?.metadata || {}) as ActionMetadata,
      handlers: handlerSet,
    }
  }

  const buildAction = (def: ActionDef, root?: ActionRow): FileAction | null => {
    if (root && !def.rootNavigation) return null
    if (def.pro && !license.proAuthorized.value) {
      return null
    }
    if (def.modes && !def.modes.includes(mode)) {
      return null
    }
    const ctx = getCtx()
    if (root) {
      // 挂载入口只作为本次导航的目标，不加入文件选区，也不使用父存储源的权限。
      ctx.selectRow = root
    } else {
      if (def.selectionVisible && !def.selectionVisible(ctx.selectStatistics)) return null
      if (actionPermissionDeniedReason(ctx.permission, ctx.selectStatistics, def.permissions)) {
        return null
      }
    }
    if (def.visible && !def.visible(ctx)) {
      return null
    }
    const label = typeof def.label === 'function' ? def.label(ctx) : def.label
    const shortLabel = typeof def.shortLabel === 'function' ? def.shortLabel(ctx) : def.shortLabel
    const icon =
      typeof def.icon === 'function'
        ? (def.icon as unknown as (_ctx: ActionCtx) => Component)(ctx)
        : def.icon
    const desc = typeof def.desc === 'function' ? def.desc(ctx) : def.desc
    const disabled = def.disabled ? def.disabled(ctx) : false
    const disabledReason = disabled
      ? typeof def.disabledReason === 'function'
        ? def.disabledReason(ctx)
        : def.disabledReason
      : undefined

    const action: FileAction = {
      key: def.key,
      label: label || '',
      shortLabel: shortLabel || undefined,
      icon,
      desc,
      shortcut: def.shortcut,
      group: def.group || 'main',
      order: def.order || 999,
      scope: def.scope || 'file',
      disabled,
      disabledReason,
      rawHandler: def.handler,
      subMenu: def.subMenu || false,
      subItems: def.getSubItems ? def.getSubItems(ctx) : [],
      handler: () => {},
    }

    action.handler = () => {
      console.info('[file-action]', {
        mode,
        key: action.key,
        total: ctx.selectRows.length,
      })
      action.rawHandler?.(root ? ctx : getCtx())
    }

    return action
  }

  const actions = computed<FileAction[]>(() => {
    return actionDefs
      .map((def) => buildAction(def))
      .filter((action): action is FileAction => Boolean(action))
  })

  const buildGroups = (list: FileAction[]): FileAction[][] => {
    const groupMap = new Map<string, FileAction[]>()
    list.forEach((action) => {
      const groupKey = action.group || 'main'
      if (!groupMap.has(groupKey)) {
        groupMap.set(groupKey, [])
      }
      groupMap.get(groupKey)?.push(action)
    })

    return Array.from(groupMap.entries())
      .sort(
        ([groupA], [groupB]) =>
          (GROUP_ORDER[groupA] || Number.MAX_SAFE_INTEGER) -
          (GROUP_ORDER[groupB] || Number.MAX_SAFE_INTEGER)
      )
      .map(([, items]) => sortByOrder(items))
  }

  const actionCatalog = computed<ActionCatalogItem[]>(() => {
    const ctx: ActionCtx = { ...getCtx(), selectRow: null, selectRows: [] }
    return actionDefs
      .filter((def) => !def.followKey && (!def.modes || def.modes.includes(mode)))
      .map((def) => ({
        key: def.key,
        label: (typeof def.label === 'function' ? def.label(ctx) : def.label) || def.key,
        shortLabel: typeof def.shortLabel === 'function' ? def.shortLabel(ctx) : def.shortLabel,
        desc: typeof def.desc === 'function' ? def.desc(ctx) : def.desc,
        shortcut: def.shortcut,
        icon:
          typeof def.icon === 'function'
            ? (def.icon as unknown as (_ctx: ActionCtx) => Component)(ctx)
            : def.icon,
        scope: def.scope || 'file',
        group: def.group || 'main',
        order: def.order || 999,
        selectionScenes: menuSelectionScenes
          .filter((scene) => !def.selectionVisible || def.selectionVisible(scene.statistics))
          .map((scene) => scene.key),
        proLocked: def.pro === true && !license.proAuthorized.value,
      }))
  })

  const promotableParentKeys = new Set(
    actionDefs.filter((def) => def.promotableSubItems).map((def) => def.key)
  )

  // 配置目录需要展示尚不可执行的子项，此处的权限只用于生成菜单元数据。
  const getCatalogCtx = (): ActionCtx => {
    const ctx = getCtx()
    return {
      ...ctx,
      permission: { ...ctx.permission, pathLink: true, shortLink: true, bothLink: true },
    }
  }

  const promotableSubCatalog = computed<ActionCatalogItem[]>(() => {
    const ctx = getCatalogCtx()
    const list: ActionCatalogItem[] = []
    for (const def of actionDefs) {
      if (!def.promotableSubItems || !def.getSubItems) {
        continue
      }
      if (def.modes && !def.modes.includes(mode)) {
        continue
      }
      const subItems = def.getSubItems(ctx).filter((sub) => sub.promotable !== false)
      for (const sub of subItems) {
        list.push({
          key: sub.key,
          label: sub.label,
          icon: mode === 'normal' && sub.isActive ? IconCheck : sub.icon,
          scope: def.scope || 'file',
          group: def.group || 'main',
          order: def.order || 999,
          parentKey: def.key,
          selectionScenes: menuSelectionScenes
            .filter((scene) => !def.selectionVisible || def.selectionVisible(scene.statistics))
            .map((scene) => scene.key),
          proLocked: def.pro === true && !license.proAuthorized.value,
        })
      }
    }
    return list
  })

  const promotableSubKeys = computed(
    () => new Set(promotableSubCatalog.value.map((item) => item.key))
  )

  const contextMenuCatalog = computed<ActionCatalogItem[]>(() => [
    ...actionCatalog.value,
    ...promotableSubCatalog.value,
  ])

  const { contextMenuConfig } = useContextMenuCustomize()
  const { contextMenuTargetFile, contextMenuRoot } = useFileContextMenu()
  const contextMenuActions = computed(() => {
    const root = contextMenuRoot.value
    if (!root) return actions.value
    return actionDefs
      .map((def) => buildAction(def, root as ActionRow))
      .filter((action): action is FileAction => Boolean(action))
  })

  const isContextMenuCustomized = computed(
    () => mode === 'normal' && hasMenuConfig(contextMenuConfig.value)
  )

  const contextMenuPartition = computed(() => {
    if (!isContextMenuCustomized.value) {
      return null
    }
    return resolveMenuConfig(contextMenuConfig.value, actionCatalog.value, promotableSubKeys.value)
  })

  const promotedSubKeySet = computed<Set<string>>(() => {
    const partition = contextMenuPartition.value
    if (!partition) {
      return new Set()
    }
    const valid = promotableSubKeys.value
    const set = new Set<string>()
    const collect = (keys: string[]) => {
      for (const key of keys) {
        if (valid.has(key)) {
          set.add(key)
        }
      }
    }
    partition.primaryGroups.forEach((group) => collect(group.keys))
    collect(partition.more)
    collect(partition.hidden)
    return set
  })

  const synthesizeFromSubItem = (parent: FileAction, sub: ActionSubItem): FileAction => ({
    key: sub.key,
    label: sub.label,
    icon: sub.icon,
    group: parent.group,
    order: parent.order,
    scope: parent.scope,
    disabled: false,
    subMenu: false,
    subItems: [],
    isActive: sub.isActive,
    handler: () => sub.handler(),
  })

  const buildSubItemIndex = (
    list: FileAction[]
  ): Map<string, { parent: FileAction; sub: ActionSubItem }> => {
    const index = new Map<string, { parent: FileAction; sub: ActionSubItem }>()
    for (const action of list) {
      if (!action.subMenu || !promotableParentKeys.has(action.key)) {
        continue
      }
      for (const sub of action.subItems) {
        index.set(sub.key, { parent: action, sub })
      }
    }
    return index
  }

  const resolveMenuKey = (
    key: string,
    actionMap: Map<string, FileAction>,
    subIndex: Map<string, { parent: FileAction; sub: ActionSubItem }>
  ): FileAction | undefined => {
    const action = actionMap.get(key)
    if (action) {
      if (action.subMenu && promotableParentKeys.has(action.key)) {
        const promoted = promotedSubKeySet.value
        const remaining = orderMenuSubItems(
          action.subItems.filter((sub) => !promoted.has(sub.key)),
          contextMenuPartition.value?.subOrders?.[action.key]
        )
        if (remaining.length === 0) {
          return undefined
        }
        return { ...action, subItems: remaining }
      }
      return action
    }
    const hit = subIndex.get(key)
    return hit ? synthesizeFromSubItem(hit.parent, hit.sub) : undefined
  }

  const sceneFilter = (action: FileAction): boolean =>
    contextMenuTargetFile.value ? true : action.scope === 'global'

  const followingDefs = actionDefs.filter((def) => def.followKey)
  const followingKeys = new Set(followingDefs.map((def) => def.key))
  const withFollowingActions = (
    items: FileAction[],
    actionMap: Map<string, FileAction>
  ): FileAction[] =>
    items.flatMap((item) => [
      item,
      ...followingDefs
        .filter((def) => def.followKey === item.key)
        .map((def) => actionMap.get(def.key))
        .filter((action): action is FileAction => action !== undefined && sceneFilter(action)),
    ])

  const contextMenuGroups = computed<FileAction[][]>(() => {
    const visibleActions = contextMenuActions.value
    const actionMap = new Map(visibleActions.map((action) => [action.key, action]))
    if (isContextMenuCustomized.value && contextMenuPartition.value) {
      const subIndex = buildSubItemIndex(visibleActions)
      const groups: FileAction[][] = []
      for (const group of contextMenuPartition.value.primaryGroups) {
        if (group.hidden) {
          continue
        }
        const items = group.keys
          .map((key) => resolveMenuKey(key, actionMap, subIndex))
          .filter((action): action is FileAction => action !== undefined && sceneFilter(action))
        if (items.length > 0) {
          groups.push(withFollowingActions(items, actionMap))
        }
      }
      return groups
    }
    return buildGroups(
      visibleActions.filter((action) => !followingKeys.has(action.key) && sceneFilter(action))
    ).map((group) => withFollowingActions(group, actionMap))
  })

  const contextMenuMore = computed<FileAction[]>(() => {
    if (!isContextMenuCustomized.value || !contextMenuPartition.value) {
      return []
    }
    const actionMap = new Map(contextMenuActions.value.map((action) => [action.key, action]))
    const subIndex = buildSubItemIndex(contextMenuActions.value)
    const items = contextMenuPartition.value.more
      .map((key) => resolveMenuKey(key, actionMap, subIndex))
      .filter((action): action is FileAction => action !== undefined && sceneFilter(action))
    return withFollowingActions(items, actionMap)
  })

  const { actionBarConfig } = useActionBarCustomize()

  const promotionAwareActions = computed<FileAction[]>(() => {
    const list = actions.value
    if (mode === 'normal' || !hasMenuConfig(actionBarConfig.value)) {
      return list
    }
    const partition = resolveMenuConfig(
      actionBarConfig.value,
      actionCatalog.value,
      promotableSubKeys.value
    )
    const valid = promotableSubKeys.value
    const promoted = new Set<string>()
    const collect = (keys: string[]) => {
      for (const key of keys) {
        if (valid.has(key)) {
          promoted.add(key)
        }
      }
    }
    partition.primaryGroups.forEach((group) => collect(group.keys))
    collect(partition.more)
    collect(partition.hidden)
    const subIndex = buildSubItemIndex(list)
    const result: FileAction[] = []
    for (const action of list) {
      if (action.subMenu && promotableParentKeys.has(action.key)) {
        const remaining = orderMenuSubItems(
          action.subItems.filter((sub) => !promoted.has(sub.key)),
          partition.subOrders?.[action.key]
        )
        if (remaining.length === 0) {
          continue
        }
        result.push({ ...action, subItems: remaining })
      } else {
        result.push(action)
      }
    }
    for (const key of promoted) {
      const hit = subIndex.get(key)
      if (hit) {
        result.push(synthesizeFromSubItem(hit.parent, hit.sub))
      }
    }
    return result
  })

  const { primaryActions, moreActions } = useMobileActionLayout(promotionAwareActions, {
    mode,
  }) as {
    primaryActions: ComputedRef<FileAction[]>
    moreActions: ComputedRef<FileAction[]>
  }

  return {
    actions,
    primaryActions,
    moreActions,
    isContextMenuCustomized,
    contextMenuGroups,
    contextMenuMore,
    actionCatalog,
    contextMenuCatalog,
    promotableSubKeys,
  }
}
