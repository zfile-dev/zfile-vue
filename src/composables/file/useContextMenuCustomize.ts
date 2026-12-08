import { createMenuCustomizeStore } from '~/composables/file/createMenuCustomizeStore'

const {
  config: contextMenuConfig,
  buildPartition,
  saveConfig,
  resetConfig,
} = createMenuCustomizeStore('zfile-context-menu-custom')

export const buildContextMenuPartition = buildPartition

export default function useContextMenuCustomize() {
  return {
    contextMenuConfig,
    saveContextMenuConfig: saveConfig,
    resetContextMenuConfig: resetConfig,
  }
}
