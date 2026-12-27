<template>
  <div class="zf-mcp-client-config min-w-0 space-y-3">
    <McpAgentPrompt :address="address" />
    <div
      role="group"
      aria-label="选择 MCP 客户端"
      data-testid="mcp-client-select"
      class="client-grid grid gap-2 py-2"
    >
      <button
        v-for="option in clients"
        :key="option.value"
        type="button"
        :aria-pressed="client === option.value"
        class="zf-btn-action client-option"
        @click="selectClient(option.value)"
      >
        <component
          :is="option.icon"
          class="client-icon h-6 w-6 shrink-0"
          :class="option.color"
          aria-hidden="true"
        />
        <span class="min-w-0 text-left">
          <strong class="block text-sm font-semibold">{{ option.label }}</strong>
          <span class="mt-0.5 block text-xs text-secondary">{{ option.format }}</span>
        </span>
        <i-lucide-check
          v-if="client === option.value"
          class="absolute right-1 top-1 h-3.5 w-3.5 rounded-full bg-zp p-0.5 text-on-zp"
        />
      </button>
    </div>
    <div class="guide-content grid items-start gap-6 border-t border-border-light pt-5">
      <section class="min-w-0">
        <h3 class="guide-title">接入参数</h3>
        <div class="mb-2 mt-4 text-sm text-secondary">MCP 接入地址</div>
        <div class="flex min-h-11 items-center gap-2 rounded-zf-md bg-zf-tile py-1 pl-3 pr-2">
          <code class="min-w-0 flex-1 select-all break-all text-xs leading-5 text-primary">{{
            address
          }}</code>
          <ZCopyButton :text="address" label="MCP 接入地址" size="md" />
        </div>
        <dl
          class="mt-5 grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-4 text-sm text-secondary"
        >
          <dt>传输协议</dt>
          <dd>Streamable HTTP</dd>
          <dt>认证方式</dt>
          <dd>Bearer Token</dd>
          <dt>密钥</dt>
          <dd>
            <el-button link type="primary" @click="emit('keys')"
              >我的密钥<i-lucide-arrow-right class="ml-1 h-4 w-4"
            /></el-button>
          </dd>
        </dl>
      </section>
      <section class="min-w-0 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="guide-title">配置示例</h3>
          <ZFilterSegment
            v-if="snippets.length > 1"
            v-model="mode"
            tone="soft"
            :options="modes"
            aria-label="接入方式"
            :responsive="false"
          />
        </div>
        <div class="config-sample overflow-hidden rounded-zf-lg">
          <div class="sample-top flex min-h-12 items-center justify-between gap-2 px-4">
            <span class="flex min-w-0 items-center gap-2 break-all font-mono text-xs"
              ><i-lucide-file-code-2 class="h-4 w-4 shrink-0" />{{ snippet.label }}</span
            >
            <button
              type="button"
              class="zf-btn-action flex shrink-0 items-center gap-1 rounded-zf-sm px-2 py-1.5 text-xs hover:bg-white/10"
              @click="copyToClipboard(snippet.text, '配置已复制')"
            >
              <i-lucide-copy class="h-3.5 w-3.5" />复制配置
            </button>
          </div>
          <pre
            class="overflow-auto py-4 text-xs leading-6"
          ><code><span v-for="(line,index) in sampleLines" :key="index" class="code-line"><span aria-hidden="true" class="line-number">{{index+1}}</span><span class="whitespace-pre-wrap break-all"><span v-for="(token,i) in line" :key="i" :class="token.kind">{{token.text}}</span></span></span></code></pre>
        </div>
        <p class="text-xs leading-5 text-secondary">
          将 &lt;YOUR_MCP_KEY&gt; 替换为你的 MCP 密钥。{{ snippet.note }}
        </p>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import ClaudeIcon from '~icons/ri/claude-fill'
import CodexIcon from '~icons/ri/openai-fill'
import CursorIcon from '~icons/ri/cursor-ai-fill'
import DeepSeekIcon from '~icons/ri/deepseek-fill'
import ChatIcon from '~icons/ri/chat-ai-2-line'
import GlobeIcon from '~icons/lucide/globe'
import { copyToClipboard } from '~/utils'
import McpAgentPrompt from './McpAgentPrompt.vue'
import ZCopyButton from '~/components/ZCopyButton.vue'
import ZFilterSegment from '~/components/ZFilterSegment.vue'

const props = defineProps<{ address: string }>()
const emit = defineEmits<{ keys: [] }>()
const modes = [
  { label: '配置文件', value: 'file' },
  { label: '终端命令', value: 'cli' },
]
const mode = ref('file')
const clients = [
  {
    label: 'Claude Code',
    value: 'claude',
    icon: ClaudeIcon,
    format: 'JSON / CLI',
    color: 'text-warning',
  },
  { label: 'Codex', value: 'codex', icon: CodexIcon, format: 'TOML / CLI', color: 'text-primary' },
  { label: 'Cursor', value: 'cursor', icon: CursorIcon, format: 'JSON', color: 'text-primary' },
  {
    label: 'DeepSeek',
    value: 'deepseek',
    icon: DeepSeekIcon,
    format: 'Harness · YAML',
    color: 'text-zp',
  },
  { label: '豆包工作', value: 'doubao', icon: ChatIcon, format: '自定义连接器', color: 'text-zp' },
  {
    label: '通用 HTTP',
    value: 'http',
    icon: GlobeIcon,
    format: 'Streamable HTTP',
    color: 'text-zp',
  },
]
const client = ref('claude')
function selectClient(value: string) {
  client.value = value
  mode.value = 'file'
}
const shellQuote = (value: string) => {
  const escapedQuote = /Windows/i.test(navigator.userAgent) ? "''" : "'\\''"
  return `'${value.replaceAll("'", escapedQuote)}'`
}

const snippets = computed<{ label: string; text: string; note?: string }[]>(() => {
  const url = props.address
  const key = '<YOUR_MCP_KEY>'
  const authorization = `Bearer ${key}`
  const connection = { url, headers: { Authorization: authorization } }
  if (client.value === 'deepseek') {
    return [
      {
        label: 'DeepSeek Harness · YAML',
        text: `- id: mcp-zfile
  name: '@deepseek-ai/dsh-mcp-client'
  config:
    serverName: zfile
    transport: streamable-http
    url: ${JSON.stringify(url)}
    headers:
      Authorization: ${JSON.stringify(authorization)}`,
        note: '适用于 DeepSeek Harness。将这段 YAML 合并到 MCP 客户端插件配置中，使用 ZFile 的 MCP 密钥。',
      },
    ]
  }
  if (client.value === 'doubao') {
    return [
      {
        label: '豆包工作 · 自定义连接器',
        text: `服务器名称：zfile
传输类型：HTTP (Streamable HTTP)
服务器 URL：${url}
自定义 Headers
Authorization: ${authorization}`,
        note: '在豆包工作中选择「新建自定义连接器」，按字段填写。若没有此入口，请检查版本和组织权限。',
      },
    ]
  }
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
const snippet = computed(() => snippets.value[mode.value === 'cli' ? 0 : snippets.value.length - 1])
const sampleLines = computed(() =>
  snippet.value.text.split('\n').map((line) =>
    line
      .split(/(<YOUR_MCP_KEY>|"[^"<\n]*"(?=\s*:)|https?:\/\/[^\s"']+|Authorization|Bearer)/g)
      .map((text) => ({
        text,
        kind:
          text === '<YOUR_MCP_KEY>'
            ? 'placeholder'
            : text.startsWith('http')
              ? 'url'
              : text.startsWith('"') || text === 'Authorization' || text === 'Bearer'
                ? 'field'
                : '',
      }))
  )
)
</script>
<style scoped>
.zf-mcp-client-config {
  container-type: inline-size;
}
.client-grid {
  grid-template-columns: repeat(6, minmax(0, 1fr));
}
.client-option {
  @apply relative flex min-w-0 items-center gap-2 rounded-zf-lg border border-border px-3 py-4 text-primary hover:border-zp;
}
.client-option[aria-pressed='true'] {
  @apply border-zp bg-zp/5 ring-1 ring-inset ring-zp;
}
.guide-content {
  grid-template-columns: minmax(17rem, 34fr) minmax(0, 62fr);
  column-gap: 4cqi;
}
.guide-title {
  @apply flex min-h-9 items-center text-base font-semibold text-primary;
}
dd {
  @apply text-right font-medium text-primary;
}
.config-sample {
  --editor: #142137;
  --toolbar: #1c2b43;
  --code: #e0eafb;
  --number: #95aac5;
  --field: #a9d0ff;
  --url: #82dfc6;
  --key: #ffcb84;
  background: var(--editor);
  color: var(--code);
}
.sample-top {
  background: var(--toolbar);
}
.code-line {
  @apply grid pr-4;
  grid-template-columns: 2.75rem minmax(0, 1fr);
}
.line-number {
  @apply select-none text-center;
  color: var(--number);
}
.field {
  color: var(--field);
}
.url {
  color: var(--url);
}
.placeholder {
  color: var(--key);
}
@container (max-width:1030px) {
  .client-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .client-option {
    @apply py-3;
  }
}
@container (max-width:740px) {
  .guide-content {
    grid-template-columns: minmax(0, 1fr);
  }
}
@container (max-width:540px) {
  .client-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .client-option {
    @apply px-2;
  }
  .client-option strong {
    @apply text-xs;
  }
  .client-icon {
    @apply h-5 w-5;
  }
}
</style>
