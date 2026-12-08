import type { RouteLocationNormalizedLoaded } from 'vue-router'
import { isEmpty } from '~/utils'
import { loadStorageFilterReq, saveStorageFilterReq } from '~/api/admin/admin-storage'
import type { StorageRuleMatchMode } from '~/composables/admin/storage/storage-rule-match-mode'
import useStorageRuleList from './useStorageRuleList'

export interface StorageFilterRule {
  id?: number
  mode: 'hidden' | 'inaccessible' | 'disable_download' | string
  expression: string
  storageId: string | number
  description: string
  matchMode?: StorageRuleMatchMode
  matchTarget?: string
  effectiveStartTime?: string
  effectiveEndTime?: string
}

export default function useStorageFilter(route: RouteLocationNormalizedLoaded) {
  return useStorageRuleList<StorageFilterRule>({
    route,
    load: loadStorageFilterReq,
    save: (storageId, payload) => saveStorageFilterReq(storageId, payload),
    isComplete: (rule) => !isEmpty(rule.expression),
    createItem: ({ storageId, length }) => ({
      mode: 'hidden',
      expression: '',
      storageId,
      description: '表达式 ' + length,
    }),
  })
}
