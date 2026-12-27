<script setup lang="ts">
import { copyToClipboard } from '~/utils'

const props = defineProps<{ address: string; plainKey?: string; signal?: AbortSignal }>()
const prompt = computed(
  () =>
    `请帮我在当前客户端添加名为 zfile 的 MCP 服务，使用 Streamable HTTP 连接 ${props.address}。我的密钥是 ${props.plainKey || '<YOUR_MCP_KEY>'}，请用它设置 Authorization 请求头，认证方式为 Bearer。保留现有配置，遇到同名服务先问我。配置后只调用 tools/list 验证连接，不读写文件。`
)
function copyPrompt() {
  return copyToClipboard(prompt.value, '配置提示词已复制', props.signal)
}
</script>

<template>
  <section class="rounded-zf-lg bg-zp/5 px-4 py-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h3 class="flex items-center gap-2 text-sm font-medium text-primary">
        <i-lucide-bot class="h-4 w-4 text-zp" />让 Agent 帮我配置
      </h3>
      <el-button link type="primary" @click="copyPrompt">
        <i-lucide-copy class="mr-1 h-4 w-4" />{{ plainKey ? '复制含密钥的提示词' : '复制提示词' }}
      </el-button>
    </div>
    <p class="mt-1 select-text break-words text-sm leading-6 text-regular">{{ prompt }}</p>
    <p v-if="plainKey" class="mt-2 text-xs leading-5 text-secondary">
      提示词包含完整密钥，请只发给你信任的 Agent。
    </p>
  </section>
</template>
