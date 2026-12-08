import type { Component } from 'vue'

export interface PropsType {
  title?: string
  modelValue?: boolean
  dialogClass?: string
  titleClass?: string
  showFullBtn?: boolean
  hiddenCloseBtn?: boolean
  showMinimizeBtn?: boolean
  loading?: boolean
  confirmText?: string
  cancelText?: string
  destroyOnClose?: boolean
  draggable?: boolean
  beforeClose?: DialogBeforeCloseFn
  formData?: unknown
  formLoading?: boolean
  autoFullScreen?: boolean
  showFooter?: boolean
  showHeader?: boolean
  closeOnBack?: boolean
  closeOnClickModal?: boolean
  closeOnPressEscape?: boolean
  layout?: DialogLayout
  /** 控制弹窗打开时能否继续通过拖拽或粘贴上传文件。 */
  allowFileUpload?: boolean
  /** 显式 width 优先于 size。 */
  size?: DialogSize
  icon?: Component
  subtitle?: string
  iconTone?: DialogIconTone
}

export declare type DialogCloseType = 'cancel' | 'close'
export declare type DialogLayout = 'default' | 'flush' | 'canvas'
export declare type DialogBeforeCloseFn = (done: () => void, type: DialogCloseType) => void
export declare type DialogSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl'
export declare type DialogIconTone = 'primary' | 'success' | 'warning' | 'danger'
export declare type DrawerSize = 'sm' | 'md' | 'lg'
export declare type DrawerVariant = 'panel' | 'sheet'
export declare type DrawerLayout = 'default' | 'flush'
