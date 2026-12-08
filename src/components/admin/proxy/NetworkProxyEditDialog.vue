<template>
  <ZDialog
    :form-data="form"
    :model-value="visible"
    dialog-class="zf-network-proxy-dialog zf-dialog-max-h-80 zf-dialog-body-scroll"
    size="sm"
    append-to-body
    close-on-back
    top="5vh"
    :loading="saveLoading"
    :show-footer="false"
    @update:model-value="(v) => emit('update:visible', v)"
    @open="onOpen"
    @opened="focusFirstInput"
  >
    <template #header>
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-2">
          <h3 class="text-base font-semibold leading-6 text-primary">
            {{ isEdit ? '编辑网络代理' : '新增网络代理' }}
          </h3>
          <el-tag type="primary" size="small" effect="light">{{ currentProtocolLabel }}</el-tag>
        </div>
        <p class="mt-0.5 truncate text-xs text-secondary">供存储源出站请求与外部服务访问复用</p>
      </div>
    </template>

    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      autocomplete="off"
      scroll-to-error
      class="zf-dialog-form zf-network-proxy-form"
      @submit.prevent
    >
      <el-form-item label="代理名称" prop="name">
        <el-input
          ref="nameInputRef"
          v-model="form.name"
          placeholder="便于识别的代理名称，如：香港节点-HTTP"
        />
      </el-form-item>

      <el-form-item label="代理协议" prop="type">
        <ZFilterSegment
          :model-value="form.type"
          :options="PROXY_TYPE_OPTIONS"
          :responsive="false"
          block
          aria-label="代理协议"
          @update:model-value="form.type = String($event)"
        />
      </el-form-item>

      <div class="grid grid-cols-1 gap-x-3 gap-y-4 sm:grid-cols-4">
        <el-form-item label="主机（IP / 域名）" prop="host" class="sm:col-span-3">
          <el-input v-model.trim="form.host" placeholder="127.0.0.1" class="font-mono" />
        </el-form-item>
        <el-form-item label="端口" prop="port" class="sm:col-span-1">
          <el-input-number
            v-model="form.port"
            :min="1"
            :max="65535"
            :controls="false"
            align="left"
            class="w-full font-mono"
            placeholder="7890"
          />
        </el-form-item>
      </div>

      <div class="overflow-hidden rounded-zf-md border border-border-light bg-surface">
        <button
          type="button"
          class="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-zf-hover focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-zp"
          :aria-expanded="advancedOpen"
          @click="advancedOpen = !advancedOpen"
        >
          <span class="flex items-center gap-2 text-xs font-medium text-regular">
            <AdjustmentsHorizontalIcon class="h-4 w-4 text-secondary" aria-hidden="true" />
            <span>认证与备注</span>
          </span>
          <span class="flex min-w-0 items-center gap-2">
            <span
              class="truncate text-xs"
              :class="
                hasAdvancedValues
                  ? 'rounded-zf-sm bg-zp/10 px-1.5 py-0.5 font-medium text-zp'
                  : 'text-secondary'
              "
            >
              {{ advancedSummary }}
            </span>
            <ChevronDownIcon
              class="h-4 w-4 shrink-0 text-secondary transition-transform duration-200"
              :class="{ 'rotate-180': advancedOpen }"
              aria-hidden="true"
            />
          </span>
        </button>

        <div
          v-if="advancedOpen"
          class="bg-zf-tile/40 space-y-3 border-t border-border-light px-3.5 py-3"
        >
          <div class="grid grid-cols-1 gap-x-3 gap-y-3 sm:grid-cols-2">
            <el-form-item label="账号（选填）" prop="username">
              <el-input v-model.trim="form.username" placeholder="无认证留空" autocomplete="off" />
            </el-form-item>

            <el-form-item label="密码（选填）" prop="password">
              <el-input
                v-model="form.password"
                type="password"
                show-password
                autocomplete="new-password"
                placeholder="无认证留空"
              />
            </el-form-item>
          </div>

          <el-form-item label="备注（选填）" prop="remark">
            <el-input
              v-model="form.remark"
              type="textarea"
              :rows="2"
              placeholder="说明用途或所在地区"
            />
          </el-form-item>
        </div>
      </div>

      <div
        class="flex items-start gap-2 rounded-zf-md border border-border-light bg-zf-tile px-3 py-2 text-xs leading-5 text-regular"
      >
        <span class="mt-1.5 h-2 w-2 shrink-0 rounded-full" :class="summaryDotClass" />
        <div class="min-w-0">
          <template v-if="hasHostAndPort">
            <span>代理地址：</span>
            <code class="code break-all">{{ proxyUriPreview }}</code>
            <span> · {{ authStatusText }}</span>
          </template>
          <template v-else>
            <span>填写主机与端口后即可预览完整代理地址并测试连通性。</span>
          </template>
        </div>
      </div>
    </el-form>

    <template #footer="{ close }">
      <div class="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex min-h-8 min-w-0 items-center gap-2">
          <el-button
            class="shrink-0"
            :icon="BeakerIcon"
            :loading="checking"
            @click="onTestConnection"
          >
            测试连接
          </el-button>
          <div class="min-w-0" aria-live="polite" aria-atomic="true">
            <el-popover
              v-if="checkResult"
              v-model:visible="checkDetailsVisible"
              placement="top-start"
              trigger="click"
              :width="360"
              :popper-style="{ maxWidth: 'calc(100vw - 32px)' }"
              :popper-options="{
                modifiers: [{ name: 'preventOverflow', options: { padding: 16 } }],
              }"
            >
              <template #reference>
                <button
                  ref="checkResultTrigger"
                  type="button"
                  class="flex min-h-8 max-w-full items-center gap-1.5 rounded-zf-sm px-1 text-xs text-regular hover:bg-zf-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
                  :aria-label="
                    checkResult.success ? '连接成功，查看测试详情' : '连接失败，查看原因'
                  "
                >
                  <span
                    class="h-1.5 w-1.5 shrink-0 rounded-full"
                    :class="checkResult.success ? 'bg-success' : 'bg-danger'"
                    aria-hidden="true"
                  />
                  <span class="truncate">
                    {{
                      checkResult.success
                        ? `${checkResult.costMs.toLocaleString()} ms · 详情`
                        : '失败 · 查看原因'
                    }}
                  </span>
                  <i-heroicons-chevron-up class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </button>
              </template>
              <section class="text-left" aria-label="代理测试详情">
                <div class="mb-3 flex items-center justify-between gap-3">
                  <div class="flex items-center gap-2 text-sm font-semibold text-primary">
                    <span
                      class="h-2 w-2 rounded-full"
                      :class="checkResult.success ? 'bg-success' : 'bg-danger'"
                      aria-hidden="true"
                    />
                    {{ checkResult.success ? '连接成功' : '连接失败' }}
                  </div>
                  <button
                    type="button"
                    class="zf-icon-btn zf-icon-btn--sm"
                    aria-label="收起测试详情"
                    @click="closeCheckDetails"
                  >
                    <i-heroicons-x-mark class="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <div class="overflow-y-auto" :style="{ maxHeight: '50dvh' }" tabindex="0">
                  <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm leading-6">
                    <dt class="text-secondary">耗时</dt>
                    <dd class="text-regular">{{ checkResult.costMs.toLocaleString() }} ms</dd>
                    <template v-if="checkResult.httpStatus != null">
                      <dt class="text-secondary">状态码</dt>
                      <dd class="text-regular">HTTP {{ checkResult.httpStatus }}</dd>
                    </template>
                    <template v-if="checkResult.targetUrl">
                      <dt class="text-secondary">目标地址</dt>
                      <dd class="break-words text-regular">{{ checkResult.targetUrl }}</dd>
                    </template>
                  </dl>
                  <ZInfoCard v-if="!checkResult.success" type="danger" size="sm" class="mt-3">
                    {{ checkResult.message || '未知错误' }}
                  </ZInfoCard>
                </div>
              </section>
            </el-popover>
          </div>
        </div>
        <div class="flex shrink-0 items-center justify-end gap-2.5">
          <el-button @click="close">取消</el-button>
          <el-button type="primary" :loading="saveLoading" @click="onSave">保存代理</el-button>
        </div>
      </div>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import type { FormInstance, FormRules, InputInstance } from 'element-plus'
import AdjustmentsHorizontalIcon from '~icons/heroicons/adjustments-horizontal'
import BeakerIcon from '~icons/heroicons/beaker'
import ChevronDownIcon from '~icons/heroicons/chevron-down'
import { checkProxyReq, saveProxyReq } from '~/api/admin/admin-proxy'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import { useDialogBackClose } from '~/components/common/dialog/useDialogBackClose'
import ZFilterSegment from '~/components/ZFilterSegment.vue'
import { useInputAutofocus } from '~/composables/useInputAutofocus'
import { useModalLayerRegistration } from '~/composables/useModalLayer'
import {
  DEFAULT_PROXY_TEST_TARGET_URL,
  PROXY_TYPE_OPTIONS,
  type NetworkProxyForm,
  type NetworkProxyItem,
  type ProxyCheckResult,
} from '~/types/admin/network-proxy'

interface ProxyCheckResponse {
  data?: ProxyCheckResult
}

const props = defineProps<{
  visible: boolean
  proxy: NetworkProxyItem | null
  testTargetUrl?: string
  testConnectTimeoutSecond?: number
  testReadTimeoutSecond?: number
}>()

const emit = defineEmits<{
  (_e: 'update:visible', _value: boolean): void
  (_e: 'saved'): void
}>()

const toast = useToast()

const formRef = ref<FormInstance>()
const nameInputRef = ref<InputInstance>()
const focusFirstInput = useInputAutofocus(
  () => nameInputRef.value,
  () => props.visible
)

const saveLoading = ref(false)
const checking = ref(false)
const checkResult = ref<ProxyCheckResult | null>(null)
const checkDetailsVisible = ref(false)
const checkResultTrigger = ref<HTMLButtonElement>()
const advancedOpen = ref(false)
let checkRequestId = 0

const closeCheckDetails = () => {
  checkDetailsVisible.value = false
  checkResultTrigger.value?.focus()
}

useModalLayerRegistration(checkDetailsVisible, {
  source: 'network-proxy-check-details',
  onEscape: closeCheckDetails,
})
useDialogBackClose({ visible: () => checkDetailsVisible.value, close: closeCheckDetails })

const resetCheckResult = () => {
  checkRequestId += 1
  checkDetailsVisible.value = false
  checkResult.value = null
  checking.value = false
}

const isEdit = computed(() => props.proxy != null)

const buildForm = (): NetworkProxyForm => {
  const proxy = props.proxy
  if (!proxy) {
    return { name: '', type: 'HTTP', host: '', port: null, username: '', password: '', remark: '' }
  }
  return {
    id: proxy.id,
    name: proxy.name ?? '',
    type: proxy.type ?? 'HTTP',
    host: proxy.host ?? '',
    port: proxy.port ?? null,
    username: proxy.username ?? '',
    password: proxy.password ?? '',
    remark: proxy.remark ?? '',
  }
}

const form = reactive<NetworkProxyForm>(buildForm())

const currentProtocolLabel = computed(
  () => PROXY_TYPE_OPTIONS.find((item) => item.value === form.type)?.label || form.type || 'HTTP'
)

const hasAuth = computed(() => Boolean((form.username || '').trim() || form.password))
const hasRemark = computed(() => Boolean((form.remark || '').trim()))
const hasAdvancedValues = computed(() => hasAuth.value || hasRemark.value)

const advancedSummary = computed(
  () => `${hasAuth.value ? '已配置认证' : '无认证'} · ${hasRemark.value ? '含备注' : '无备注'}`
)

const hasHostAndPort = computed(() => Boolean(form.host.trim() && form.port != null))

const proxyUriPreview = computed(() => {
  const scheme = (form.type || 'HTTP').toLowerCase()
  const authPrefix = hasAuth.value ? `${(form.username || '').trim() || 'user'}:***@` : ''
  return `${scheme}://${authPrefix}${form.host.trim()}:${form.port}`
})

const authStatusText = computed(() => (hasAuth.value ? '启用账号密码认证' : '无认证直连'))

const summaryDotClass = computed(() => {
  if (checkResult.value) {
    return checkResult.value.success ? 'bg-success' : 'bg-danger'
  }
  return hasHostAndPort.value ? 'bg-success' : 'bg-border-dark'
})

watch(
  [
    form,
    () => props.visible,
    () => props.testTargetUrl,
    () => props.testConnectTimeoutSecond,
    () => props.testReadTimeoutSecond,
  ],
  resetCheckResult,
  { deep: true, flush: 'sync' }
)
onBeforeUnmount(resetCheckResult)

const rules: FormRules<NetworkProxyForm> = {
  name: [{ required: true, message: '请输入代理名称', trigger: 'blur' }],
  type: [{ required: true, message: '请选择协议', trigger: 'change' }],
  host: [{ required: true, message: '请输入主机 IP / 域名', trigger: 'blur' }],
  port: [{ required: true, message: '请输入端口', trigger: 'blur', type: 'number' }],
}

const onOpen = () => {
  delete form.id
  Object.assign(form, buildForm())
  advancedOpen.value = Boolean(
    (form.username || '').trim() || form.password || (form.remark || '').trim()
  )
  checkResult.value = null
  formRef.value?.clearValidate()
}

const onTestConnection = async () => {
  if (!formRef.value) return
  const valid = await formRef.value.validateField(['host', 'port']).catch(() => false)
  if (!valid) return
  checking.value = true
  const requestId = ++checkRequestId
  checkDetailsVisible.value = false
  checkResult.value = null
  const targetUrl = props.testTargetUrl?.trim()
  try {
    const payload = {
      type: form.type,
      host: form.host,
      port: form.port,
      username: form.username,
      password: form.password,
      targetUrl: targetUrl || undefined,
      connectTimeoutSecond: props.testConnectTimeoutSecond,
      readTimeoutSecond: props.testReadTimeoutSecond,
      ...(isEdit.value && props.proxy ? { proxyId: props.proxy.id } : {}),
    }
    const res = (await checkProxyReq(payload)) as ProxyCheckResponse
    if (requestId !== checkRequestId) return
    checkResult.value = res?.data ?? {
      success: false,
      costMs: 0,
      message: '检测请求失败',
      targetUrl: targetUrl || DEFAULT_PROXY_TEST_TARGET_URL,
    }
  } catch {
    if (requestId !== checkRequestId) return
    checkResult.value = {
      success: false,
      costMs: 0,
      message: '检测请求失败',
      targetUrl: targetUrl || DEFAULT_PROXY_TEST_TARGET_URL,
    }
  } finally {
    if (requestId === checkRequestId) checking.value = false
  }
}

const onSave = () => {
  formRef.value?.validate((valid) => {
    if (!valid) {
      return
    }
    saveLoading.value = true
    saveProxyReq({
      id: form.id,
      name: form.name,
      type: form.type,
      host: form.host,
      port: form.port,
      username: form.username,
      password: form.password,
      remark: form.remark,
    })
      .then(() => {
        toast.success('保存成功')
        emit('saved')
        emit('update:visible', false)
      })
      .finally(() => {
        saveLoading.value = false
      })
  })
}
</script>

<style scoped>
.zf-network-proxy-form {
  gap: 1rem;
}
</style>
