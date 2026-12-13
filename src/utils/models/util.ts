import { openManualCopyDialog } from '~/composables/useManualCopyDialog'

export const openPage = (url: string) => {
  window.open(url)
}

export const splitByKeyword = (text: string, keyword: string) => {
  const needle = keyword.trim().toLowerCase()
  const haystack = text.toLowerCase()
  if (!needle || haystack.length !== text.length) return [{ text, hit: false }]
  const parts: { text: string; hit: boolean }[] = []
  let from = 0
  let index = haystack.indexOf(needle)
  while (index !== -1) {
    if (index > from) parts.push({ text: text.slice(from, index), hit: false })
    parts.push({ text: text.slice(index, index + needle.length), hit: true })
    from = index + needle.length
    index = haystack.indexOf(needle, from)
  }
  if (from < text.length || parts.length === 0) parts.push({ text: text.slice(from), hit: false })
  return parts
}

export const isSharePoint = (type: string) => type.indexOf('sharepoint') !== -1

export const copyToClipboard = async (
  text: string,
  successMsg: string | false = '已复制',
  signal?: AbortSignal
) => {
  if (signal?.aborted) return false
  const toast = useToast()
  let clipboardError: unknown

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      if (successMsg) toast.success(successMsg)
      return true
    } catch (error) {
      clipboardError = error
    }
  }

  if (signal?.aborted) return false

  if (typeof document !== 'undefined') {
    const activeElement = document.activeElement
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.readOnly = true
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    textarea.style.pointerEvents = 'none'
    document.body.appendChild(textarea)

    try {
      textarea.focus()
      textarea.select()
      textarea.setSelectionRange(0, textarea.value.length)
      if (document.execCommand('copy')) {
        if (successMsg) toast.success(successMsg)
        return true
      }
    } catch (error) {
      clipboardError = clipboardError ?? error
    } finally {
      textarea.remove()
      if (activeElement instanceof HTMLElement) {
        activeElement.focus({ preventScroll: true })
      }
    }
  }

  console.error(
    '[copyToClipboard] 自动复制失败',
    clipboardError ?? new Error('浏览器未提供可用的剪贴板写入能力')
  )
  openManualCopyDialog(text, signal)
  return false
}

type EllipsisPosition = 'start' | 'middle' | 'end'

export const formatEllipsis = (
  value: string,
  maxLength: number,
  position: EllipsisPosition = 'end'
) => {
  if (typeof value !== 'string') {
    value = value == null ? '' : String(value)
  }

  const input = value
  if (maxLength <= 0) {
    return ''
  }
  if (input.length <= maxLength) {
    return input
  }

  if (maxLength === 1) {
    return '…'
  }

  const visibleCount = maxLength - 1

  if (position === 'start') {
    return `…${input.slice(-visibleCount)}`
  }

  if (position === 'middle') {
    const prefixLength = Math.ceil(visibleCount / 2)
    const suffixLength = Math.floor(visibleCount / 2)
    const suffix = suffixLength > 0 ? input.slice(-suffixLength) : ''
    return `${input.slice(0, prefixLength)}…${suffix}`
  }

  return `${input.slice(0, visibleCount)}…`
}
