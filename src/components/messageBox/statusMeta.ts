import type { Component } from 'vue'
import IconCheckCircleSolid from '~icons/heroicons/check-circle-solid'
import IconExclamationTriangleSolid from '~icons/heroicons/exclamation-triangle-solid'
import IconInformationCircleSolid from '~icons/heroicons/information-circle-solid'
import IconXCircleSolid from '~icons/heroicons/x-circle-solid'
import IconCheck from '~icons/lucide/circle-check'
import IconError from '~icons/lucide/circle-x'
import IconInfo from '~icons/lucide/info'
import IconWarning from '~icons/lucide/triangle-alert'
import type { MessageType } from './confirm/types'

export interface MessageBoxStatusMeta {
  icon: Component
  compactIcon: Component
  colorClass: string
  softBgClass: string
}

export const MESSAGE_BOX_STATUS_META: Record<Exclude<MessageType, ''>, MessageBoxStatusMeta> = {
  info: {
    icon: IconInformationCircleSolid,
    compactIcon: IconInfo,
    colorClass: 'text-info',
    softBgClass: 'bg-info-soft',
  },
  success: {
    icon: IconCheckCircleSolid,
    compactIcon: IconCheck,
    colorClass: 'text-success',
    softBgClass: 'bg-success-soft',
  },
  warning: {
    icon: IconExclamationTriangleSolid,
    compactIcon: IconWarning,
    colorClass: 'text-warning',
    softBgClass: 'bg-warning-soft',
  },
  error: {
    icon: IconXCircleSolid,
    compactIcon: IconError,
    colorClass: 'text-danger',
    softBgClass: 'bg-danger-soft',
  },
}
