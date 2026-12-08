import { computed, ref, watch, type Ref } from 'vue'
import { storageParamsReq } from '~/api/admin/admin-storage'
import { convertStr, toNumberOrNull } from '~/utils'
import type { FieldShowMap, StorageItem, StorageSourceParam } from '../types'

export const useStorageSourceParams = (storageItem: Ref<StorageItem>, isEditMode: Ref<boolean>) => {
  const storageSourceParamList = ref<StorageSourceParam[]>([])
  const fieldShowMap = ref<FieldShowMap>({})
  const paramsLoading = ref(false)
  let requestSeq = 0

  const loadStorageSourceParamList = (storageType: string) => {
    const seq = ++requestSeq
    if (!storageType) {
      paramsLoading.value = false
      storageSourceParamList.value = []
      fieldShowMap.value = {}
      return
    }

    paramsLoading.value = true
    storageParamsReq({ storageType })
      .then((res: any) => {
        if (seq !== requestSeq || storageItem.value.type !== storageType) return
        storageSourceParamList.value = res.data

        // 隐藏字段可能以默认值强制生效，其他字段的显示条件仍需读取它。
        const forcedHiddenFieldKeys = new Set(
          storageSourceParamList.value
            .filter((param) => param.hidden === true && param.defaultValue)
            .map((param) => param.key)
        )

        for (const storageSourceParam of storageSourceParamList.value) {
          const currentValue = storageItem.value.storageSourceAllParam[storageSourceParam.key]
          // 旧存储源可能缺少后来新增的参数，此时应显示服务端默认值。
          if (
            storageSourceParam.defaultValue &&
            (!isEditMode.value ||
              currentValue == null ||
              (storageSourceParam.hidden === true && currentValue === ''))
          ) {
            storageSourceParam.defaultValue = convertStr(storageSourceParam.defaultValue)
            storageItem.value.storageSourceAllParam[storageSourceParam.key] =
              storageSourceParam.defaultValue
          } else if (
            storageSourceParam.key === 'redirectUri' &&
            !storageItem.value.storageSourceAllParam[storageSourceParam.key]
          ) {
            storageItem.value.storageSourceAllParam[storageSourceParam.key] =
              storageSourceParam.defaultValue
          }

          if (storageSourceParam.type === 'number') {
            storageItem.value.storageSourceAllParam[storageSourceParam.key] = toNumberOrNull(
              storageItem.value.storageSourceAllParam[storageSourceParam.key]
            )
          }

          if (storageSourceParam.hidden === true) {
            fieldShowMap.value[storageSourceParam.key] = false
            continue
          }

          if (storageSourceParam.condition === '') {
            fieldShowMap.value[storageSourceParam.key] = true
          } else {
            fieldShowMap.value[storageSourceParam.key] = computed(() => {
              const predicate = (
                conditionFieldRaw: string,
                conditionValueRaw: string,
                conditionSymbol: string
              ) => {
                let conditionField = conditionFieldRaw
                const ignoreRelatedField = conditionField.endsWith('?')
                if (ignoreRelatedField) {
                  conditionField = conditionField.replace('?', '')
                }
                if (
                  !ignoreRelatedField &&
                  !forcedHiddenFieldKeys.has(conditionField) &&
                  fieldShowMap.value[conditionField] === false
                ) {
                  return false
                }

                const conditionValue = convertStr(conditionValueRaw)

                if (conditionSymbol === '==') {
                  if (conditionValue === '') {
                    return (
                      storageItem.value.storageSourceAllParam[conditionField] === conditionValue ||
                      storageItem.value.storageSourceAllParam[conditionField] === null
                    )
                  }
                  return storageItem.value.storageSourceAllParam[conditionField] === conditionValue
                } else if (conditionSymbol === '!=') {
                  return storageItem.value.storageSourceAllParam[conditionField] !== conditionValue
                } else {
                  return true
                }
              }

              const parseConditionItem = (item: string) => {
                let conditionSymbol = ''
                if (item.indexOf('==') !== -1) {
                  conditionSymbol = '=='
                } else if (item.indexOf('!=') !== -1) {
                  conditionSymbol = '!='
                } else {
                  console.warn(`不支持的存储源条件表达式: ${item}`)
                }

                const [conditionField, conditionValue] = item.split(conditionSymbol)
                return predicate(conditionField, conditionValue, conditionSymbol)
              }

              const condition = storageSourceParam.condition || ''
              if (condition.indexOf('||') !== -1) {
                return condition.split('||').some((item) => parseConditionItem(item))
              } else if (condition.indexOf('&&') !== -1) {
                return condition.split('&&').every((item) => parseConditionItem(item))
              } else {
                return parseConditionItem(condition)
              }
            })
          }
        }
      })
      .finally(() => {
        if (seq === requestSeq) paramsLoading.value = false
      })
  }

  watch(
    () => storageItem.value.type,
    (newVal) => {
      loadStorageSourceParamList(newVal)
    }
  )

  return { storageSourceParamList, fieldShowMap, paramsLoading }
}
