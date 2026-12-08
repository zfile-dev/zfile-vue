const TABLE_BODY_SELECTOR = '.el-table__body-wrapper tbody'
const TABLE_SCROLLBAR_SELECTOR = '.el-scrollbar__bar'

export const getElementPlusTableBody = (tableRoot: ParentNode): HTMLElement | null => {
  return tableRoot.querySelector<HTMLElement>(TABLE_BODY_SELECTOR)
}

export const isElementPlusTableScrollbarTarget = (target: Element): boolean => {
  return target.closest(TABLE_SCROLLBAR_SELECTOR) !== null
}
