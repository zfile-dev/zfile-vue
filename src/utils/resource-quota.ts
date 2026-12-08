export type QuotaResourceLabel = '用户' | '存储源'

export interface ResourceQuotaNotice {
  title: string
  description: string
}

export const isQuotaReached = (
  currentCount: number | null | undefined,
  maxCount: number | null | undefined
): boolean => maxCount != null && maxCount > 0 && currentCount != null && currentCount >= maxCount

export const buildResourceQuotaNotice = (
  resourceLabel: QuotaResourceLabel,
  currentCount: number,
  maxCount: number
): ResourceQuotaNotice => {
  const title =
    currentCount > maxCount
      ? `已超过免费版 ${maxCount} 个${resourceLabel}上限（当前 ${currentCount} 个）`
      : `已达免费版 ${maxCount} 个${resourceLabel}上限`
  const description = `已有${resourceLabel}可继续正常使用和编辑，不可继续新增或复制。升级 Pro 或 Max 版可解除数量限制。`
  return { title, description }
}

export const buildQuotaLimitTooltip = (
  resourceLabel: QuotaResourceLabel,
  maxCount: number,
  actionLabel: '新增' | '复制'
): string => `免费版最多支持 ${maxCount} 个${resourceLabel}，升级 Pro 或 Max 版可继续${actionLabel}`
