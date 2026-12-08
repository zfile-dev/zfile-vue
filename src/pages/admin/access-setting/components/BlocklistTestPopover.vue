<template>
  <AdminTestPopover :label="label" :test-id="testId">
    <template #reference>
      <el-button link type="primary" class="!text-xs" :data-testid="`${testId}-trigger`">
        {{ triggerText }}
      </el-button>
    </template>
    <template v-if="fillValue" #label-action>
      <el-button link type="primary" class="!text-xs" @click="fill">
        {{ fillText }}
      </el-button>
    </template>
    <template #default="{ inputId }">
      <el-input :id="inputId" v-model.trim="testValue" :placeholder="placeholder" @input="runTest">
        <template #suffix>
          <i-heroicons-x-circle
            v-if="testValue && checked && matchedRule !== null"
            class="h-4 w-4 text-danger"
          />
          <i-heroicons-check-circle
            v-else-if="testValue && checked && matchedRule === null"
            class="h-4 w-4 text-success"
          />
        </template>
      </el-input>
    </template>
    <template #result>
      <span v-if="!testValue" class="text-secondary">输入后立即显示结果。</span>
      <span v-else-if="!rules.trim()" class="text-secondary">请先填写规则后再测试。</span>
      <span v-else-if="loading" class="text-secondary">正在校验规则匹配…</span>
      <span v-else-if="matchedRule" class="text-danger">
        命中规则 <code class="code font-mono">{{ matchedRule }}</code
        >，会被拒绝访问。
      </span>
      <span v-else-if="checked" class="text-success">未命中任何规则，可以正常访问。</span>
      <span v-else-if="failed" class="text-danger">校验失败，请稍后重试。</span>
    </template>
  </AdminTestPopover>
</template>

<script setup lang="ts">
import AdminTestPopover from '~/components/admin/shared/AdminTestPopover.vue'
import useRuleMatchTest from '~/composables/admin/useRuleMatchTest'

const props = withDefaults(
  defineProps<{
    ruleType: 'ip' | 'springSimple'
    rules: string
    label: string
    triggerText: string
    placeholder: string
    testId: string
    fillValue?: string
    fillText?: string
  }>(),
  {
    fillValue: '',
    fillText: '',
  }
)

const { testValue, matchedRule, checked, loading, failed, runTest } = useRuleMatchTest(
  () => props.ruleType,
  () => props.rules,
  'BlocklistTest'
)

const fill = () => {
  testValue.value = props.fillValue
  void runTest()
}
</script>
