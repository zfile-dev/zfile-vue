export type ImageRequestPriority = 'current' | 'visible' | 'preload'

export interface ImageRequestOptions {
  priority: ImageRequestPriority
  canStart?: () => boolean
  onSkip?: () => void
  start: (_complete: () => void) => (() => void) | void
}
