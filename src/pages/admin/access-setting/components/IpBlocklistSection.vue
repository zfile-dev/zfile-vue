<template>
  <AdminSettingRow
    title="IP 黑名单"
    data-admin-search-keywords="封禁 IP 屏蔽 IP"
    description="一行一个，支持 IPv4、IPv6 和 CIDR 网段。"
    :label-for="`${formId}-rules`"
    block
    v-bind="changes.rowBinding('ipBlocklist')"
  >
    <el-input
      :id="`${formId}-rules`"
      v-model="config.accessIpBlocklist"
      type="textarea"
      :rows="5"
      class="font-mono"
      placeholder="1.2.3.4&#10;192.168.100.0/24&#10;2001:db8::/32"
    />
    <div
      class="mt-2 flex w-full flex-wrap items-center gap-x-3 gap-y-1 text-xs text-secondary"
      data-testid="admin-ip-blocklist-selfcheck"
    >
      <span class="inline-flex min-w-0 items-center gap-1.5" role="status">
        <span class="h-1.5 w-1.5 shrink-0 rounded-full" :class="selfCheck.dot"></span>
        <template v-if="clientIp">
          你的 IP <code class="break-all font-mono text-regular">{{ clientIp }}</code>
          <span :class="selfCheck.text">{{ selfCheck.label }}</span>
        </template>
        <template v-else>{{ clientIpLoading ? '正在识别你的 IP…' : '未识别到你的 IP' }}</template>
      </span>
      <BlocklistTestPopover
        rule-type="ip"
        :rules="config.accessIpBlocklist"
        label="测试 IP"
        trigger-text="测试其他 IP"
        placeholder="例如 1.2.3.4"
        test-id="admin-ip-blocklist-test"
      />
    </div>
    <template v-if="isSelfBlocked || (hasRules && selfCheckError)" #sub>
      <ZInfoCard v-if="isSelfBlocked" type="danger" size="sm">
        当前规则命中了您自己的 IP（<code class="code font-mono">{{ clientIp }}</code
        >），已禁止保存。请先移除，否则您将无法进入管理后台。
      </ZInfoCard>
      <p v-else class="text-sm text-danger" role="alert">
        {{ selfCheckError }}。请在「客户端 IP 识别」中重新检测后再保存。
      </p>
    </template>
  </AdminSettingRow>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import { useAccessFieldChanges } from '../access-fields'
import ZInfoCard from '~/components/ZInfoCard.vue'
import BlocklistTestPopover from './BlocklistTestPopover.vue'
import { testRuleMatcherReq } from '~/api/admin/admin-setting'

export interface IpBlocklistModel {
  accessIpBlocklist: string
}

const config = defineModel<IpBlocklistModel>('config', { required: true })
const formId = useId()
const changes = useAccessFieldChanges()

const props = defineProps<{
  clientIp?: string | null
  clientIpLoading: boolean
  clientIpError: string
}>()

const ruleCount = computed(() => {
  if (!config.value.accessIpBlocklist) return 0
  return config.value.accessIpBlocklist
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean).length
})

const hasRules = computed(() => ruleCount.value > 0)

const isSelfBlocked = ref(false)
const selfCheckReady = ref(false)
const selfCheckLoading = ref(false)
const selfCheckError = ref('')
let selfCheckRequestId = 0

const selfCheck = computed(() => {
  if (props.clientIpLoading || selfCheckLoading.value) {
    return { dot: 'bg-border-dark', text: 'text-secondary', label: '检测中…' }
  }
  if (isSelfBlocked.value) {
    return { dot: 'bg-danger', text: 'text-danger', label: '已命中规则' }
  }
  if (hasRules.value && selfCheckError.value) {
    return { dot: 'bg-warning', text: 'text-warning', label: '检测失败' }
  }
  return { dot: 'bg-success', text: 'text-secondary', label: '未命中' }
})

const checkSelfIpDebounced = useDebounceFn(
  async (requestId: number, rules: string, clientIp: string) => {
    if (requestId !== selfCheckRequestId) return
    try {
      const res = await testRuleMatcherReq({
        ruleType: 'ip',
        rules,
        testValue: clientIp,
      })
      if (requestId === selfCheckRequestId) {
        isSelfBlocked.value = Boolean(res.data)
        selfCheckReady.value = true
      }
    } catch (error) {
      if (requestId === selfCheckRequestId) {
        selfCheckError.value = '当前 IP 的黑名单检测失败'
        console.error('[IpBlocklist] 当前 IP 黑名单检测失败:', error)
      }
    } finally {
      if (requestId === selfCheckRequestId) {
        selfCheckLoading.value = false
      }
    }
  },
  300
)

const checkSelfIp = () => {
  const requestId = ++selfCheckRequestId
  isSelfBlocked.value = false
  selfCheckReady.value = false
  selfCheckLoading.value = false
  selfCheckError.value = ''

  const rules = config.value.accessIpBlocklist.trim()
  if (!rules) {
    selfCheckReady.value = true
    return
  }
  if (props.clientIpLoading) return
  if (props.clientIpError) {
    selfCheckError.value = props.clientIpError
    return
  }
  const myIp = props.clientIp?.trim()
  if (!myIp) {
    selfCheckError.value = '未识别到当前客户端 IP，无法检测黑名单'
    return
  }

  selfCheckLoading.value = true
  void checkSelfIpDebounced(requestId, rules, myIp)
}

watch(
  () => [
    config.value.accessIpBlocklist,
    props.clientIp,
    props.clientIpLoading,
    props.clientIpError,
  ],
  checkSelfIp,
  { immediate: true, flush: 'sync' }
)

defineExpose({
  isSelfBlocked,
  selfCheckReady,
})

onBeforeUnmount(() => {
  selfCheckRequestId++
})
</script>
