import type { AdminSearchTarget } from './admin-search'
import {
  ELEMENT_PLUS_FORM_ITEM_LABEL_SELECTOR,
  getElementPlusFormItem,
} from '~/utils/element-plus-form'

const ANCHOR_SETTLE_MS = 300
const TAB_FALLBACK_MS = 2000
const SEARCH_HEADING_SELECTOR = 'h2, h3'
const SEARCH_LABEL_SELECTOR = `[data-admin-search-field], [data-setting-item-title], h2, h3, h4, label, ${ELEMENT_PLUS_FORM_ITEM_LABEL_SELECTOR}`
const SEARCH_SECTION_SELECTOR = '[data-admin-search-section], section'

const normalizeSearchTargetText = (value: string) =>
  value.replace(/\s+/g, '').replace(/^\*/, '').toLocaleLowerCase()

const findSearchLabel = (
  root: Element,
  label: string,
  selector: string
): HTMLElement | undefined => {
  const normalizedLabel = normalizeSearchTargetText(label)
  const candidates = Array.from(root.querySelectorAll(selector)).filter(
    (candidate): candidate is HTMLElement =>
      candidate instanceof HTMLElement && candidate.getClientRects().length > 0
  )
  const getText = (candidate: HTMLElement) => normalizeSearchTargetText(candidate.textContent || '')
  return (
    candidates.find(
      (candidate) =>
        candidate.dataset.adminSearchField === label || getText(candidate) === normalizedLabel
    ) || candidates.find((candidate) => getText(candidate).startsWith(normalizedLabel))
  )
}

const resolveSearchContainer = (element: HTMLElement): HTMLElement =>
  element.closest<HTMLElement>('[data-admin-search-field]') ||
  getElementPlusFormItem(element) ||
  element.closest<HTMLElement>('[data-setting-item]') ||
  (element.matches('h4, label') ? element.parentElement : null) ||
  element

const findSearchElement = (root: Element, target: AdminSearchTarget): HTMLElement | null => {
  const contextHeading = target.context
    ? findSearchLabel(root, target.context, SEARCH_HEADING_SELECTOR)
    : null
  const scopes = [contextHeading?.closest(SEARCH_SECTION_SELECTOR), root].filter(
    (scope): scope is Element => Boolean(scope)
  )
  const selectors =
    target.type === 'section'
      ? [SEARCH_HEADING_SELECTOR, SEARCH_LABEL_SELECTOR]
      : [SEARCH_LABEL_SELECTOR]

  for (const scope of scopes) {
    for (const selector of selectors) {
      const label = findSearchLabel(scope, target.focus, selector)
      if (label)
        return label.matches(SEARCH_HEADING_SELECTOR) ? label : resolveSearchContainer(label)
    }
  }
  return null
}

export function createSearchTargetResolver(root: HTMLElement, target: AdminSearchTarget) {
  const tab = target.tab || (target.type === 'tab' ? target.focus : '')
  const findTab = () => {
    if (!tab) return null
    const key = CSS.escape(tab)
    const item = root.querySelector<HTMLElement>(`#tab-${key}, [data-admin-search-target="${key}"]`)
    if (!item || item.closest('[aria-busy="true"]')) return null
    return item.closest<HTMLElement>('label') ?? item
  }
  const started = performance.now()
  let anchorSince = 0

  return () => {
    if (target.type === 'page') {
      return Array.from(root.querySelectorAll<HTMLElement>('h1')).find(
        (heading) => heading.getClientRects().length && !heading.closest('[aria-busy="true"]')
      )
    }
    if (target.type === 'tab') return findTab()
    const field = findSearchElement(root, target)
    if (field) return field

    const now = performance.now()
    for (const focus of target.anchors ?? []) {
      const anchor = findSearchElement(root, { ...target, focus })
      if (!anchor) continue
      if (!anchorSince) anchorSince = now
      return now - anchorSince >= ANCHOR_SETTLE_MS ? anchor : null
    }
    anchorSince = 0
    return now - started >= TAB_FALLBACK_MS ? findTab() : null
  }
}
