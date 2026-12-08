import type { RouteLocationNormalizedLoaded } from 'vue-router'
import { isEmpty } from '~/utils'
import { loadStorageReadmeReq, saveStorageReadmeReq } from '~/api/admin/admin-storage'
import type { StorageRuleMatchMode } from '~/composables/admin/storage/storage-rule-match-mode'
import useStorageRuleList from './useStorageRuleList'

export interface StorageReadmeRule {
  id?: number
  description: string
  expression: string
  readmeText: string
  displayMode: string
  pathMode?: string
  storageId: string | number
  matchMode?: StorageRuleMatchMode
  matchTarget?: string
  effectiveStartTime?: string
  effectiveEndTime?: string
}

export default function useStorageReadme(route: RouteLocationNormalizedLoaded) {
  return useStorageRuleList<StorageReadmeRule>({
    route,
    load: loadStorageReadmeReq,
    save: (storageId, payload) => saveStorageReadmeReq(storageId, payload),
    isComplete: (rule) =>
      !(isEmpty(rule.description) || isEmpty(rule.expression) || isEmpty(rule.readmeText)),
    buildPayload: (list) => {
      list.forEach((valueElement, index) => {
        valueElement.id = index + 1
      })
      return list
    },
    createItem: ({ storageId, length }) => ({
      description: '表达式 ' + (length + 1),
      expression: '',
      readmeText: '',
      displayMode: 'top',
      storageId,
    }),
  })
}
