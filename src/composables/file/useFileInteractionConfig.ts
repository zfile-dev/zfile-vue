import { isMobile, touchNavigation } from '~/utils/models/window'
import useSetting from '~/composables/header/useSetting'
import useStorageConfigStore from '~/stores/storage-config'

const useTouchActions = computed(() => isMobile.value || touchNavigation.value)
const ACTION_MODE_CONTEXT = 'context'
const ACTION_MODE_TOOLBAR = 'toolbar'
const ACTION_MODE_BOTH = 'both'

type ActionMode =
  | typeof ACTION_MODE_CONTEXT
  | typeof ACTION_MODE_TOOLBAR
  | typeof ACTION_MODE_BOTH
  | string
type InteractionKey = 'previewMode' | 'fileClickMode' | 'folderClickMode' | 'actionMode'

interface InteractionValue {
  previewMode: string | null
  fileClickMode: string | null
  folderClickMode: string | null
  actionMode: ActionMode | null
  hideToolbarWhenContextMenuOpen?: boolean
}

type InteractionOverride = Partial<InteractionValue>

const createEmptyInteraction = (): InteractionValue => ({
  previewMode: null,
  fileClickMode: null,
  folderClickMode: null,
  actionMode: null,
  hideToolbarWhenContextMenuOpen: true,
})

export default function useFileInteractionConfig() {
  const storageConfigStore = useStorageConfigStore()
  const { zfileSettingCache } = useSetting()

  const system = computed<InteractionValue>(() => {
    const globalConfig = storageConfigStore.globalConfig || {}
    const mobileFileClickMode = (globalConfig.mobileFileClickMode as string | undefined) || null
    const mobileFolderClickMode =
      (globalConfig.mobileFolderClickMode as string | undefined) || mobileFileClickMode
    const fileClickMode = (globalConfig.fileClickMode as string | undefined) || null
    const folderClickMode = (globalConfig.folderClickMode as string | undefined) || fileClickMode

    const previewMode = globalConfig.standalonePreview ? 'page' : 'dialog'
    if (useTouchActions.value) {
      return {
        previewMode,
        fileClickMode: mobileFileClickMode,
        folderClickMode: mobileFolderClickMode,
        actionMode: (globalConfig.mobileActionMode as ActionMode | undefined) || ACTION_MODE_BOTH,
      }
    }
    return {
      previewMode,
      fileClickMode,
      folderClickMode,
      actionMode: (globalConfig.actionMode as ActionMode | undefined) || ACTION_MODE_CONTEXT,
    }
  })

  const override = computed<InteractionOverride>(() => zfileSettingCache.value?.interaction || {})

  const effective = computed<InteractionValue>(() => {
    const sys = system.value
    const ov = override.value
    return {
      previewMode: ov.previewMode || sys.previewMode,
      fileClickMode: ov.fileClickMode || sys.fileClickMode,
      folderClickMode: ov.folderClickMode || sys.folderClickMode,
      actionMode: ov.actionMode || sys.actionMode,
    }
  })

  const contextMenuEnabled = computed(() => {
    const mode = effective.value.actionMode
    return mode === ACTION_MODE_CONTEXT || mode === ACTION_MODE_BOTH
  })

  const toolbarEnabled = computed(() => {
    const mode = effective.value.actionMode
    return mode === ACTION_MODE_TOOLBAR || mode === ACTION_MODE_BOTH
  })

  const hideToolbarWhenContextMenuOpen = computed({
    get: () => zfileSettingCache.value?.interaction?.hideToolbarWhenContextMenuOpen !== false,
    set: (value: boolean) => {
      const interaction = (zfileSettingCache.value.interaction ||
        createEmptyInteraction()) as InteractionValue
      interaction.hideToolbarWhenContextMenuOpen = value
      zfileSettingCache.value.interaction = interaction
    },
  })

  const setOverride = (key: InteractionKey, value: string | null) => {
    const interaction = (zfileSettingCache.value.interaction ||
      createEmptyInteraction()) as InteractionValue
    interaction[key] = value
    zfileSettingCache.value.interaction = interaction
    console.info('[interaction] set override', {
      device: useTouchActions.value ? 'mobile' : 'pc',
      key,
      value,
    })
  }

  const clearOverride = (key: InteractionKey) => {
    const interaction = zfileSettingCache.value.interaction as InteractionValue | undefined
    if (!interaction) {
      return
    }
    interaction[key] = null
    console.info('[interaction] clear override', {
      device: useTouchActions.value ? 'mobile' : 'pc',
      key,
    })
  }

  return {
    system,
    override,
    effective,
    contextMenuEnabled,
    toolbarEnabled,
    hideToolbarWhenContextMenuOpen,
    setOverride,
    clearOverride,
  }
}
