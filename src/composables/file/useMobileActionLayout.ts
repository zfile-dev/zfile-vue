import { computed, type ComputedRef, type Ref } from 'vue'
import { currentPageWidth } from '~/utils'
import useActionBarCustomize from '~/composables/file/useActionBarCustomize'
import { flattenVisibleGroups, orderMenuSubItems } from '~/composables/file/menuCustomizeShared'
import { actionBarSlotsForWidth } from '~/utils/action-bar-layout'

// 槽位计算使用 MobileActionBar 的按钮宽度、间距和横向内边距。
export {
  ACTION_BAR_BUTTON_WIDTH_MOBILE,
  ACTION_BAR_BUTTON_WIDTH_PC,
} from '~/utils/action-bar-layout'

interface MobileActionLayoutOptions {
  mode?: string
}

interface ActionItemLike {
  key: string
  order?: number
}

export default function useMobileActionLayout<T extends ActionItemLike>(
  actionsRef: Ref<T[]> | ComputedRef<T[]>,
  options: MobileActionLayoutOptions = {}
) {
  const mode = options.mode || 'mobile'
  const enableLayout = mode === 'mobile' || mode === 'share'

  const { actionBarConfig } = useActionBarCustomize()

  const sortByOrder = (list: T[]) => [...list].sort((a, b) => (a.order || 0) - (b.order || 0))

  const layoutSource = computed<{ displayCandidates: T[]; forcedMore: T[] }>(() => {
    if (!enableLayout) {
      return { displayCandidates: [], forcedMore: [] }
    }
    const actionList = actionsRef?.value || []
    const visibleMap = new Map(actionList.map((action) => [action.key, action]))
    const pick = (keys: string[]) =>
      keys.map((key) => visibleMap.get(key)).filter((action): action is T => Boolean(action))

    const config = actionBarConfig.value
    if (config.enabled) {
      const displayKeys =
        config.primaryGroups.length > 0
          ? flattenVisibleGroups(config.primaryGroups)
          : (config.primary ?? [])
      // 已隐藏分组的操作仍算已归类，以免回退到“更多”。
      const allPrimaryKeys =
        config.primaryGroups.length > 0
          ? config.primaryGroups.flatMap((group) => group.keys)
          : (config.primary ?? [])
      const groupHiddenKeys = config.primaryGroups
        .filter((group) => group.hidden)
        .flatMap((group) => group.keys)
      const primarySet = new Set(allPrimaryKeys)
      const hiddenSet = new Set([...config.hidden, ...groupHiddenKeys])
      const moreSet = new Set(config.more)
      const fallbackKeys = actionList
        .map((action) => action.key)
        .filter((key) => !primarySet.has(key) && !hiddenSet.has(key) && !moreSet.has(key))
      const seen = new Set<string>()
      const forcedKeys = [...config.more, ...fallbackKeys].filter((key) => {
        if (seen.has(key)) {
          return false
        }
        seen.add(key)
        return true
      })
      return { displayCandidates: pick(displayKeys), forcedMore: pick(forcedKeys) }
    }

    return { displayCandidates: sortByOrder(actionList), forcedMore: [] }
  })

  const layoutSplit = computed<{ primary: T[]; more: T[] }>(() => {
    const { displayCandidates, forcedMore } = layoutSource.value
    const slots = actionBarSlotsForWidth(currentPageWidth.value || 0)
    const moreButtonNeeded = displayCandidates.length > slots || forcedMore.length > 0
    const primaryLimit = moreButtonNeeded ? Math.max(slots - 1, 2) : slots
    return {
      primary: displayCandidates.slice(0, primaryLimit),
      more: orderMenuSubItems(
        [...displayCandidates.slice(primaryLimit), ...forcedMore],
        actionBarConfig.value.enabled ? actionBarConfig.value.moreOrder : undefined
      ),
    }
  })

  const primaryActions = computed<T[]>(() => layoutSplit.value.primary)

  const moreActions = computed<T[]>(() => layoutSplit.value.more)

  return {
    primaryActions,
    moreActions,
  }
}
