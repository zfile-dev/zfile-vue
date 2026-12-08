import type { RouteLocationNormalizedLoaded } from 'vue-router'
import { loadStoragePasswordReq, saveStoragePasswordReq } from '~/api/admin/admin-storage'
import { isEmpty } from '~/utils'
import {
  buildPasswordExpression,
  normalizePasswordRule,
  type PasswordMatchMode,
} from './password-rule-mode'
import useStorageRuleList from './useStorageRuleList'

export interface StoragePasswordRule {
  id?: number
  description: string
  expression: string
  matchMode?: PasswordMatchMode
  matchTarget?: string
  password: string
  storageId: string | number
  effectiveStartTime?: string
  effectiveEndTime?: string
}

export default function useStoragePassword(route: RouteLocationNormalizedLoaded) {
  return useStorageRuleList<StoragePasswordRule>({
    route,
    load: loadStoragePasswordReq,
    save: (storageId, payload) => saveStoragePasswordReq(storageId, payload),
    normalize: (rule) => normalizePasswordRule(rule),
    isComplete: (rule) =>
      !(isEmpty(rule.description) || isEmpty(rule.expression) || isEmpty(rule.password)),
    buildPayload: (list) =>
      list.map((valueElement, index) => ({
        ...valueElement,
        id: index + 1,
        expression: buildPasswordExpression(
          valueElement.matchMode,
          valueElement.matchTarget,
          valueElement.expression
        ),
      })),
    createItem: ({ storageId, length }) => ({
      description: '表达式 ' + (length + 1),
      expression: '',
      matchMode: 'FOLDER_AND_DESCENDANTS',
      matchTarget: '',
      password: '',
      storageId,
    }),
  })
}
