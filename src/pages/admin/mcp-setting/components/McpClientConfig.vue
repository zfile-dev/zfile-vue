<template>
  <div class="min-w-0 space-y-3">
    <ZFilterSegment
      v-model="client"
      :options="clients"
      :responsive="false"
      aria-label="选择 MCP 客户端"
      data-testid="mcp-client-select"
    />
    <p v-if="!apiKey" class="text-xs leading-5 text-secondary">
      将 &lt;YOUR_MCP_KEY&gt; 替换为生成的 API Key。
    </p>
    <div
      v-for="snippet in snippets"
      :key="snippet.label"
      class="min-w-0 rounded-zf-md border border-border-light bg-zf-tile"
    >
      <div class="flex items-center justify-between gap-2 border-b border-border-light px-3 py-2">
        <span class="text-xs font-medium text-regular">{{ snippet.label }}</span>
        <ZCopyButton :text="snippet.text" :label="snippet.label" :signal="signal" size="md" />
      </div>
      <pre
        class="whitespace-pre-wrap break-words p-3 text-xs leading-5 text-primary"
      ><code>{{ snippet.text }}</code></pre>
      <p v-if="snippet.note" class="px-3 pb-3 text-xs leading-5 text-secondary">
        {{ snippet.note }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import ZCopyButton from '~/components/ZCopyButton.vue'
import ZFilterSegment from '~/components/ZFilterSegment.vue'

const props = defineProps<{ address: string; apiKey?: string; signal?: AbortSignal }>()
const clients = [
  { label: 'Claude Code', value: 'claude' },
  { label: 'Codex', value: 'codex' },
  { label: 'Cursor', value: 'cursor' },
  { label: '通用 HTTP', value: 'http' },
]
const client = ref('claude')
const shellQuote = (value: string) => {
  const escapedQuote = /Windows/i.test(navigator.userAgent) ? "''" : "'\\''"
  return `'${value.replaceAll("'", escapedQuote)}'`
}

const snippets = computed<{ label: string; text: string; note?: string }[]>(() => {
  const url = props.address
  const key = props.apiKey || '<YOUR_MCP_KEY>'
  const authorization = `Bearer ${key}`
  const connection = { url, headers: { Authorization: authorization } }
  if (client.value === 'http') {
    return [{ label: 'Streamable HTTP 连接参数', text: JSON.stringify(connection, null, 2) }]
  }
  if (client.value === 'cursor') {
    return [
      {
        label: '.cursor/mcp.json',
        text: JSON.stringify({ mcpServers: { zfile: connection } }, null, 2),
      },
    ]
  }
  const header = shellQuote('Authorization: ' + authorization)
  if (client.value === 'codex') {
    return [
      {
        label: 'Codex 添加命令',
        text: `npx -y add-mcp@2.6.1 ${shellQuote(url)} -a codex -g -y --name zfile --header ${header}`,
        note: '需要 Node.js 18+ 和 npx。add-mcp 会将 Key 写入 Codex 用户配置，并清除 TOML 注释。',
      },
      {
        label: '~/.codex/config.toml',
        text: `[mcp_servers.zfile]\nurl = ${JSON.stringify(url)}\nhttp_headers = { Authorization = ${JSON.stringify(authorization)} }`,
      },
    ]
  }
  return [
    {
      label: 'Claude Code 添加命令',
      text: `claude mcp add --transport http zfile ${shellQuote(url)} --header ${header}`,
    },
    {
      label: '.mcp.json',
      text: JSON.stringify({ mcpServers: { zfile: { type: 'http', ...connection } } }, null, 2),
    },
  ]
})
</script>
