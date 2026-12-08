import type { MaybeRefOrGetter } from 'vue'
import { ref, toValue, watch } from 'vue'
import { useDebounceFn } from '@vueuse/core'
import { testRuleMatcherReq } from '~/api/admin/admin-setting'
import type { TestRuleMatcherRequest } from '~/types/admin-setting'

export default function useRuleMatchTest(
  ruleType: MaybeRefOrGetter<TestRuleMatcherRequest['ruleType']>,
  rules: MaybeRefOrGetter<string>,
  logTag: string
) {
  const testValue = ref('')
  const matchedRule = ref<string | null>(null)
  const checked = ref(false)
  const loading = ref(false)
  const failed = ref(false)
  let requestId = 0

  const runTest = useDebounceFn(async () => {
    const currentRules = toValue(rules).trim()
    const value = testValue.value.trim()
    const currentId = ++requestId
    failed.value = false
    if (!currentRules || !value) {
      matchedRule.value = null
      checked.value = false
      loading.value = false
      return
    }

    loading.value = true
    try {
      const res = await testRuleMatcherReq({
        ruleType: toValue(ruleType),
        rules: currentRules,
        testValue: value,
      })
      if (currentId === requestId) {
        matchedRule.value = res.data || null
        checked.value = true
      }
    } catch (err) {
      if (currentId === requestId) {
        matchedRule.value = null
        checked.value = false
        failed.value = true
        console.error(`[${logTag}] 测试规则失败:`, err)
      }
    } finally {
      if (currentId === requestId) loading.value = false
    }
  }, 250)

  watch(
    () => toValue(rules),
    () => {
      if (testValue.value) void runTest()
    }
  )

  return { testValue, matchedRule, checked, loading, failed, runTest }
}
