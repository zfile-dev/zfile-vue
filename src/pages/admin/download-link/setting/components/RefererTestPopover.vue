<template>
  <AdminTestPopover
    label="输入一个完整的 Referer，检查是否允许下载"
    test-id="admin-link-referer-test"
  >
    <template #reference>
      <el-button link type="primary" class="!text-xs" data-testid="admin-link-referer-test-trigger">
        测试来源
      </el-button>
    </template>
    <template #default="{ inputId }">
      <el-input
        :id="inputId"
        v-model.trim="testValue"
        placeholder="例如 https://www.baidu.com/s?wd=zfile"
        @input="runTest"
      >
        <template #suffix>
          <i-heroicons-x-circle
            v-if="testValue && checked && blocked"
            class="h-4 w-4 text-danger"
          />
          <i-heroicons-check-circle
            v-else-if="testValue && checked && !blocked"
            class="h-4 w-4 text-success"
          />
        </template>
      </el-input>
    </template>
    <template #result>
      <span v-if="!testValue" class="text-secondary">输入后立即显示结果。</span>
      <span v-else-if="!rules.trim()" class="text-secondary">请先填写规则后再测试。</span>
      <span v-else-if="loading" class="text-secondary">正在校验规则匹配…</span>
      <span v-else-if="failed" class="text-danger">校验失败，请稍后重试。</span>
      <span v-else-if="checked" :class="blocked ? 'text-danger' : 'text-success'">
        <template v-if="matchedRule">
          命中规则 <code class="code font-mono">{{ matchedRule }}</code
          >，
        </template>
        <template v-else>未命中任何规则，</template>
        {{ blocked ? '将拦截下载。' : '允许下载。' }}
      </span>
    </template>
  </AdminTestPopover>
</template>

<script setup lang="ts">
import AdminTestPopover from '~/components/admin/shared/AdminTestPopover.vue'
import useRuleMatchTest from '~/composables/admin/useRuleMatchTest'

const props = defineProps<{
  rules: string
  mode: 'off' | 'white_list' | 'black_list'
}>()

const { testValue, matchedRule, checked, loading, failed, runTest } = useRuleMatchTest(
  'antPath',
  () => props.rules,
  'RefererTest'
)

const blocked = computed(() =>
  props.mode === 'white_list' ? matchedRule.value === null : matchedRule.value !== null
)
</script>
