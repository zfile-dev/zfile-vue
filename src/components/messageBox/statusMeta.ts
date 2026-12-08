import type { Component } from 'vue'
import IconCheckCircleSolid from '~icons/heroicons/check-circle-solid'
import IconExclamationTriangleSolid from '~icons/heroicons/exclamation-triangle-solid'
import IconInformationCircleSolid from '~icons/heroicons/information-circle-solid'
import IconXCircleSolid from '~icons/heroicons/x-circle-solid'
import type { MessageType } from './confirm/types'

export interface MessageBoxStatusMeta {
  icon: Component
  colorClass: string
  softBgClass: string
}

export const MESSAGE_BOX_STATUS_META: Record<Exclude<MessageType, ''>, MessageBoxStatusMeta> = {
  info: {
    icon: IconInformationCircleSolid,
    colorClass: 'text-info',
    softBgClass: 'bg-info-soft',
  },
  success: {
    icon: IconCheckCircleSolid,
    colorClass: 'text-success',
    softBgClass: 'bg-success-soft',
  },
  warning: {
    icon: IconExclamationTriangleSolid,
    colorClass: 'text-warning',
    softBgClass: 'bg-warning-soft',
  },
  error: {
    icon: IconXCircleSolid,
    colorClass: 'text-danger',
    softBgClass: 'bg-danger-soft',
  },
}
