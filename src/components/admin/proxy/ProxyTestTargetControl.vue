<template>
  <el-popover
    v-model:visible="visible"
    placement="bottom-end"
    :width="isMobile ? 320 : 380"
    trigger="click"
    popper-class="[--el-popover-border-radius:var(--zf-radius-lg)]"
  >
    <template #reference>
      <el-button
        link
        type="primary"
        class="proxy-test-target-trigger"
        aria-label="打开代理测试设置"
        data-testid="proxy-pool-test-settings"
      >
        <AdjustmentsHorizontalIcon class="mr-1.5 h-4 w-4" aria-hidden="true" />
        <span>测试设置</span>
        <span v-if="dirty" class="proxy-test-target-trigger__dot" aria-hidden="true" />
        <span v-if="dirty" class="sr-only">有未保存修改</span>
        <ChevronDownIcon class="ml-1.5 h-3.5 w-3.5 shrink-0 text-placeholder" aria-hidden="true" />
      </el-button>
    </template>

    <div class="proxy-test-target-panel">
      <div class="mb-3">
        <div class="text-sm font-semibold text-primary">测试设置</div>
        <p class="mt-1 text-xs leading-5 text-secondary">
          配置代理连通性检测参数，不影响存储源实际请求。
        </p>
      </div>

      <div class="proxy-test-setting-list">
        <div class="proxy-test-setting-row proxy-test-setting-row--url">
          <div class="text-sm font-medium text-primary">测试目标地址</div>
          <p class="mt-0.5 text-xs leading-5 text-secondary">
            使用稳定、无需登录的 HTTPS 地址，请勿包含敏感参数。
          </p>
          <el-input
            :model-value="modelValue"
            aria-label="代理测试目标地址"
            placeholder="留空使用默认地址"
            :prefix-icon="LinkIcon"
            :size="panelControlSize"
            class="zf-input--comfortable mt-2"
            clearable
            @update:model-value="emit('update:modelValue', $event)"
          />
        </div>

        <div class="proxy-test-setting-row">
          <div class="min-w-0 flex-1">
            <div class="text-sm font-medium text-primary">连接超时</div>
            <p class="mt-0.5 text-xs text-secondary">等待代理建立连接的最长时间</p>
          </div>
          <el-input-number
            :model-value="connectTimeoutSecond"
            :min="1"
            :max="MAX_PROXY_TEST_TIMEOUT_SECOND"
            :size="panelControlSize"
            :controls="false"
            align="left"
            class="!w-24 shrink-0"
            aria-label="代理测试连接超时秒数"
            @update:model-value="updateConnectTimeout"
          >
            <template #suffix>秒</template>
          </el-input-number>
        </div>

        <div class="proxy-test-setting-row">
          <div class="min-w-0 flex-1">
            <div class="text-sm font-medium text-primary">响应超时</div>
            <p class="mt-0.5 text-xs text-secondary">连接成功后等待目标响应的最长时间</p>
          </div>
          <el-input-number
            :model-value="readTimeoutSecond"
            :min="1"
            :max="MAX_PROXY_TEST_TIMEOUT_SECOND"
            :size="panelControlSize"
            :controls="false"
            align="left"
            class="!w-24 shrink-0"
            aria-label="代理测试响应超时秒数"
            @update:model-value="updateReadTimeout"
          >
            <template #suffix>秒</template>
          </el-input-number>
        </div>
      </div>

      <div class="mt-3 flex items-center justify-between gap-2">
        <el-button :size="panelControlSize" text :disabled="!canReset" @click="resetDefaults">
          恢复默认
        </el-button>
        <el-button
          type="primary"
          :size="panelControlSize"
          :icon="dirty ? CloudArrowUpIcon : undefined"
          :disabled="!dirty"
          :loading="loading"
          @click="onSave"
        >
          保存设置
        </el-button>
      </div>
    </div>
  </el-popover>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import LinkIcon from '~icons/heroicons/link'
import CloudArrowUpIcon from '~icons/heroicons/cloud-arrow-up'
import AdjustmentsHorizontalIcon from '~icons/heroicons/adjustments-horizontal'
import ChevronDownIcon from '~icons/heroicons/chevron-down'
import { isMobile } from '~/utils'
import {
  DEFAULT_PROXY_TEST_CONNECT_TIMEOUT_SECOND,
  DEFAULT_PROXY_TEST_READ_TIMEOUT_SECOND,
  DEFAULT_PROXY_TEST_TARGET_URL,
  MAX_PROXY_TEST_TIMEOUT_SECOND,
} from '~/types/admin/network-proxy'

const props = withDefaults(
  defineProps<{
    modelValue: string
    connectTimeoutSecond: number
    readTimeoutSecond: number
    loading?: boolean
    dirty?: boolean
  }>(),
  {
    loading: false,
    dirty: false,
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'update:connectTimeoutSecond': [value: number]
  'update:readTimeoutSecond': [value: number]
  save: []
}>()

const visible = ref(false)
const panelControlSize = computed(() => (isMobile.value ? 'default' : 'small'))

const canReset = computed(
  () =>
    props.modelValue.trim() !== DEFAULT_PROXY_TEST_TARGET_URL ||
    props.connectTimeoutSecond !== DEFAULT_PROXY_TEST_CONNECT_TIMEOUT_SECOND ||
    props.readTimeoutSecond !== DEFAULT_PROXY_TEST_READ_TIMEOUT_SECOND
)

const updateConnectTimeout = (value: number | undefined) => {
  emit('update:connectTimeoutSecond', value ?? DEFAULT_PROXY_TEST_CONNECT_TIMEOUT_SECOND)
}

const updateReadTimeout = (value: number | undefined) => {
  emit('update:readTimeoutSecond', value ?? DEFAULT_PROXY_TEST_READ_TIMEOUT_SECOND)
}

const resetDefaults = () => {
  emit('update:modelValue', DEFAULT_PROXY_TEST_TARGET_URL)
  emit('update:connectTimeoutSecond', DEFAULT_PROXY_TEST_CONNECT_TIMEOUT_SECOND)
  emit('update:readTimeoutSecond', DEFAULT_PROXY_TEST_READ_TIMEOUT_SECOND)
}

const onSave = () => {
  emit('save')
  visible.value = false
}
</script>

<style scoped lang="scss">
@use '../storage/setting-dropdown' as sd;

.proxy-test-target-trigger {
  .proxy-test-target-trigger__dot {
    @apply ml-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-zp;
  }
}

.proxy-test-setting-list {
  @include sd.list;
}

.proxy-test-setting-row {
  @include sd.row;
}

.proxy-test-setting-row--url {
  @apply block;
}
</style>
