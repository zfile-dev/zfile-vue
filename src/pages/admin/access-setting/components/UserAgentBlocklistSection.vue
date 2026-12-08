<template>
  <AdminSettingRow
    title="User-Agent 黑名单"
    description="一行一个，支持 * 通配符。"
    :label-for="`${formId}-rules`"
    block
    v-bind="changes.rowBinding('uaBlocklist')"
  >
    <template #action>
      <RulePresetDropdown
        :presets="UA_PRESETS"
        :current="config.accessUaBlocklist"
        test-id="admin-ua-blocklist-presets"
        @apply="appendRule"
      />
    </template>
    <el-input
      :id="`${formId}-rules`"
      v-model="config.accessUaBlocklist"
      type="textarea"
      :rows="5"
      class="font-mono"
      placeholder="*Thunder*&#10;Mozilla/5.0*&#10;*spider*"
    />
    <div
      class="mt-2 flex w-full flex-wrap items-center gap-x-3 gap-y-1 text-xs text-secondary"
      data-testid="admin-ua-blocklist-selfcheck"
    >
      <span class="inline-flex min-w-0 items-center gap-1.5" role="status">
        <span
          class="h-1.5 w-1.5 shrink-0 rounded-full"
          :class="selfCheck.dot"
          aria-hidden="true"
        ></span>
        <el-tooltip :content="userAgent" placement="top">
          <span tabindex="0" class="cursor-help border-b border-dashed border-border-dark">
            你的浏览器 UA
          </span>
        </el-tooltip>
        <span :class="selfCheck.text">{{ selfCheck.label }}</span>
        <el-button v-if="selfCheckError" link type="primary" size="small" @click="checkSelfUa">
          重新检测
        </el-button>
      </span>
      <BlocklistTestPopover
        rule-type="springSimple"
        :rules="config.accessUaBlocklist"
        label="测试 User-Agent"
        trigger-text="测试其他 UA"
        placeholder="例如 Mozilla/5.0 ThunderClient"
        test-id="admin-ua-blocklist-test"
        :fill-value="userAgent"
        fill-text="填入当前浏览器 UA"
      />
    </div>
    <template v-if="isSelfBlocked" #sub>
      <ZInfoCard type="danger" size="sm">
        当前规则命中了您正在使用的浏览器
        User-Agent，已禁止保存。请先移除，否则您将无法进入管理后台。
      </ZInfoCard>
    </template>
  </AdminSettingRow>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import { useAccessFieldChanges } from '../access-fields'
import ZInfoCard from '~/components/ZInfoCard.vue'
import { testRuleMatcherReq } from '~/api/admin/admin-setting'
import BlocklistTestPopover from './BlocklistTestPopover.vue'
import RulePresetDropdown, { type RulePreset } from './RulePresetDropdown.vue'
import { splitLines } from '../client-ip'

export interface UserAgentBlocklistModel {
  accessUaBlocklist: string
}

const config = defineModel<UserAgentBlocklistModel>('config', { required: true })
const formId = useId()
const changes = useAccessFieldChanges()

const props = defineProps<{
  userAgent: string
}>()

const isSelfBlocked = ref(false)
const selfCheckReady = ref(false)
const selfCheckError = ref(false)
let selfCheckRequestId = 0

const selfCheck = computed(() => {
  if (isSelfBlocked.value) return { dot: 'bg-danger', text: 'text-danger', label: '已命中规则' }
  if (selfCheckError.value) return { dot: 'bg-warning', text: 'text-warning', label: '检测失败' }
  if (!selfCheckReady.value) return { dot: 'bg-border-dark', text: '', label: '检测中…' }
  return { dot: 'bg-success', text: '', label: '未命中' }
})

const checkSelfUaDebounced = useDebounceFn(
  async (requestId: number, rules: string, myUa: string) => {
    if (requestId !== selfCheckRequestId) return
    try {
      const res = await testRuleMatcherReq({ ruleType: 'springSimple', rules, testValue: myUa })
      if (requestId !== selfCheckRequestId) return
      isSelfBlocked.value = !!res.data
      selfCheckReady.value = true
    } catch (err) {
      if (requestId !== selfCheckRequestId) return
      selfCheckError.value = true
      console.error('[UaBlocklist] 当前浏览器黑名单检测失败:', err)
    }
  },
  300
)

const checkSelfUa = () => {
  const requestId = ++selfCheckRequestId
  isSelfBlocked.value = false
  selfCheckReady.value = false
  selfCheckError.value = false
  const rules = config.value.accessUaBlocklist?.trim() || ''
  const myUa = props.userAgent?.trim()
  if (!rules || !myUa) {
    selfCheckReady.value = true
    return
  }
  void checkSelfUaDebounced(requestId, rules, myUa)
}

watch(() => [config.value.accessUaBlocklist, props.userAgent], checkSelfUa, {
  immediate: true,
  flush: 'sync',
})

defineExpose({
  isSelfBlocked,
  selfCheckReady,
  selfCheckError,
})

const appendRule = (newRules: string) => {
  const rules = new Set(splitLines(config.value.accessUaBlocklist || ''))
  splitLines(newRules).forEach((rule) => rules.add(rule))
  config.value.accessUaBlocklist = Array.from(rules).join('\n')
}

const UA_PRESETS: RulePreset[] = [
  { key: 'thunder', label: '屏蔽迅雷', rules: '*Thunder*\n*xunlei*' },
  { key: 'scanner', label: '屏蔽扫描器', rules: '*sqlmap*\n*nikto*\n*dirbuster*\n*nmap*' },
]
</script>
