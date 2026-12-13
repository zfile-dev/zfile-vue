<template>
  <AdminSettingRow
    title="API Key"
    control-width="lg"
    description="所有客户端共用一个 Key，保存后的权限变更会立即影响所有客户端。"
  >
    <div class="flex w-full min-w-0 flex-wrap items-center justify-end gap-3">
      <template v-if="config.hasKey">
        <code class="break-all rounded-zf-sm bg-zf-tile px-2 py-1 text-sm text-primary">{{
          config.keyMasked
        }}</code>
        <el-tooltip content="删除 Key" placement="top">
          <el-button
            type="danger"
            text
            circle
            :icon="TrashIcon"
            :disabled="disabled"
            :loading="busy"
            aria-label="删除 Key"
            data-testid="mcp-delete-key"
            @click="deleteKey"
          />
        </el-tooltip>
      </template>
      <el-button
        v-else
        type="primary"
        :icon="PlusIcon"
        :disabled="createDisabled"
        :loading="busy"
        data-testid="mcp-create-key"
        @click="createKey"
      >
        生成 Key
      </el-button>
    </div>
    <template v-if="!config.hasKey && dirty" #extra>
      <p class="text-xs text-secondary">请先保存或重置 MCP 设置，再生成 Key。</p>
    </template>
    <template v-if="config.hasKey" #sub>
      <dl class="flex flex-wrap justify-end gap-x-3 gap-y-1 text-xs leading-5 text-secondary">
        <div class="flex items-baseline gap-x-1 whitespace-nowrap">
          <dt>创建时间</dt>
          <dd class="tabular-nums">{{ config.keyCreateTime || '—' }}</dd>
        </div>
        <div class="flex items-baseline gap-x-1 whitespace-nowrap">
          <dt>最近使用时间</dt>
          <dd class="tabular-nums">{{ config.keyLastUsedTime || '尚未使用' }}</dd>
        </div>
      </dl>
    </template>
  </AdminSettingRow>

  <ZDialog
    :model-value="!!keyDialog"
    title="API Key 已生成"
    size="md"
    destroy-on-close
    close-on-click-modal
    @close="closeKey"
  >
    <div v-if="keyDialog" class="space-y-4">
      <ZInfoCard type="warning" size="sm">仅展示这一次，关闭后无法再查看</ZInfoCard>
      <p class="text-sm text-regular">{{ permissionSummary }}</p>
      <div class="flex items-start gap-3 rounded-zf-md bg-zf-tile p-3">
        <code
          class="min-w-0 flex-1 select-all break-all text-sm text-primary"
          data-testid="mcp-created-key"
          >{{ keyDialog.plainKey }}</code
        >
        <ZCopyButton
          :text="keyDialog.plainKey"
          label="API Key"
          :signal="keyDialog.controller.signal"
        />
      </div>
      <McpClientConfig
        v-if="address"
        :address="address"
        :api-key="keyDialog.plainKey"
        :signal="keyDialog.controller.signal"
      />
    </div>
    <template #footer="{ close }">
      <el-button type="primary" @click="close">关闭</el-button>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import { createMcpKeyReq, deleteMcpKeyReq, hasHttpResponse } from '~/api/admin/admin-mcp'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import MessageBox from '~/components/messageBox/messageBox'
import ZCopyButton from '~/components/ZCopyButton.vue'
import ZInfoCard from '~/components/ZInfoCard.vue'
import type { McpConfigResult } from '~/types/admin/mcp'
import PlusIcon from '~icons/heroicons/plus'
import TrashIcon from '~icons/heroicons/trash'
import McpClientConfig from './McpClientConfig.vue'

const props = defineProps<{
  config: McpConfigResult
  address: string
  disabled: boolean
  dirty: boolean
  savedScopes: string[]
}>()
const createDisabled = computed(() => props.disabled || props.dirty)
const permissionSummary = computed(() => {
  const status = props.config.enabled ? '当前' : '服务尚未启用，启用后'
  const scopes = props.savedScopes.length
    ? '可用权限为' + props.savedScopes.join('、')
    : '没有可用权限'
  return status + scopes + '。'
})
const emit = defineEmits<{ refresh: [] }>()
const keyDialog = shallowRef<{ plainKey: string; controller: AbortController }>()
const busy = ref(false)
const toast = useToast()
const clearKey = () => {
  keyDialog.value?.controller.abort()
  keyDialog.value = undefined
}

let mounted = true
onBeforeUnmount(() => {
  mounted = false
  clearKey()
})

const closeKey = () => {
  clearKey()
  emit('refresh')
}

const createKey = async () => {
  if (busy.value || createDisabled.value || keyDialog.value) return
  busy.value = true
  try {
    const { data } = await createMcpKeyReq()
    if (mounted) keyDialog.value = { plainKey: data.plainKey, controller: new AbortController() }
  } catch (err) {
    if (!hasHttpResponse(err)) {
      toast.error('生成 Key 失败')
    }
    emit('refresh')
  } finally {
    busy.value = false
  }
}

const deleteKey = async () => {
  if (busy.value || props.disabled) return
  busy.value = true
  try {
    const confirmed = await MessageBox.confirm(
      '删除后旧 Key 立即失效。要恢复客户端连接，需重新生成 Key 并更新客户端配置。',
      '删除 API Key',
      { type: 'warning', danger: true, confirmButtonText: '删除 Key', cancelButtonText: '取消' }
    ).then(
      () => true,
      () => false
    )
    if (!confirmed || !mounted) return
    try {
      await deleteMcpKeyReq()
      toast.success('Key 已删除')
    } catch (err) {
      if (!hasHttpResponse(err)) {
        toast.error('删除 Key 失败')
      }
    }
    emit('refresh')
  } finally {
    busy.value = false
  }
}
</script>
