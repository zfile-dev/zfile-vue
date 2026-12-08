import { nextTick } from 'vue'
import { getElementPlusTableBody } from '~/utils/element-plus-table'

const TABLE_ROOT_SELECTOR = '[data-storage-rule-table]'
const CARD_ROOT_SELECTOR = '[data-storage-rule-cards]'

interface InitRuleSortOptions<T = unknown> {
  scene: string
  feature: string
  isPc: boolean
  list: T[]
  setSort: (_container: HTMLElement) => void
}

const resolveRuleSortContainer = (isPc: boolean): HTMLElement | null => {
  if (!isPc) {
    return document.querySelector<HTMLElement>(CARD_ROOT_SELECTOR)
  }

  const tableRoot = document.querySelector<HTMLElement>(TABLE_ROOT_SELECTOR)
  return tableRoot ? getElementPlusTableBody(tableRoot) : null
}

export const initRuleSort = <T = unknown>({
  scene,
  feature,
  isPc,
  list,
  setSort,
}: InitRuleSortOptions<T>) => {
  nextTick(() => {
    const container = resolveRuleSortContainer(isPc)
    if (!container) {
      console.warn(`[${feature}] 未找到拖拽排序容器`, {
        scene,
        ruleCount: list.length,
        terminal: isPc ? 'pc' : 'mobile',
      })
      return
    }

    setSort(container)
    console.debug(`[${feature}] 拖拽排序初始化完成`, {
      scene,
      ruleCount: list.length,
      terminal: isPc ? 'pc' : 'mobile',
    })
  })
}
