import type { ComputedRef } from 'vue'
import type { GalleryMode } from '~/utils/gallery-mode'

export interface StorageSourceAllParam {
  [key: string]: any
}

export interface StorageItem {
  [key: string]: any
  id?: number
  reauthorized?: boolean
  orderNum: number | null
  name: string
  key?: string
  mountPath?: string | null
  type: string
  remark: string
  alias: string
  galleryMode: GalleryMode
  galleryAutoRatio: number
  galleryAutoMinImageCount: number
  enable: boolean
  searchEnable: boolean
  searchMode: string
  storageSourceAllParam: StorageSourceAllParam
}

export interface SupportStorageType {
  [key: string]: any
  key: string
  description: string
}

export interface StorageSourceParam {
  [key: string]: any
  key: string
  name: string
  type: string
  group: string
  subGroup?: string
  subGroupName?: string
  order?: number
  required?: boolean
  hidden?: boolean
  condition?: string
  defaultValue?: any
}

export interface StorageEditStepConfig {
  key: string
  title: string
  icon: any
  groupKeys: string[]
  systemFields: string[]
  hideWhenEmpty?: boolean
  defaultSubGroup?: string
  defaultSubGroupName?: string
}

export interface StorageEditStep extends StorageEditStepConfig {
  fields: StorageSourceParam[]
}

export type FieldShowMap = Record<string, boolean | ComputedRef<boolean>>
