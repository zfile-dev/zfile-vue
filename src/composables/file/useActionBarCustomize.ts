import { createMenuCustomizeStore } from '~/composables/file/createMenuCustomizeStore'

const {
  config: actionBarConfig,
  buildPartition,
  saveConfig,
  resetConfig,
} = createMenuCustomizeStore('zfile-action-bar-custom')

export const buildInitialPartition = buildPartition

export default function useActionBarCustomize() {
  return {
    actionBarConfig,
    saveActionBarConfig: saveConfig,
    resetActionBarConfig: resetConfig,
  }
}
