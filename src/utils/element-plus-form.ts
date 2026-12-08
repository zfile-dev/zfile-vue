const FORM_ITEM_SELECTOR = '.el-form-item'

export const ELEMENT_PLUS_FORM_ITEM_LABEL_SELECTOR = '.el-form-item__label'

export const getElementPlusFormItem = (element: Element): HTMLElement | null => {
  return element.closest<HTMLElement>(FORM_ITEM_SELECTOR)
}
