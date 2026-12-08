<template>
  <ZDialog
    v-model="visible"
    size="lg"
    :icon="CommandLineIcon"
    title="请求头与反向代理排查"
    subtitle="核对服务器实际收到的转发请求头，定位协议或域名识别偏差"
    :show-footer="false"
    close-on-click-modal
    dialog-class="zf-dialog-max-h-80 zf-dialog-body-scroll"
  >
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <ZFilterSegment
          v-model="activeTab"
          :options="tabOptions"
          :responsive="false"
          aria-label="排查面板视图"
        />
        <a
          :href="NGINX_PROXY_DOCS_URL"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-1 text-xs font-medium text-zp hover:underline"
        >
          完整 Nginx 配置文档
          <ArrowTopRightOnSquareIcon class="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      <div v-if="activeTab === 'headers'" class="space-y-4">
        <div class="overflow-hidden rounded-zf-lg border border-border-light bg-surface">
          <div
            class="flex items-center justify-between border-b border-border-light bg-zf-tile px-3.5 py-2"
          >
            <span class="text-xs font-medium text-primary">关键代理请求头检查</span>
            <span class="text-xs text-secondary">后端依据以下请求头推导服务地址</span>
          </div>
          <div class="divide-y divide-border-light">
            <div
              v-for="item in diagnostics.headerChecks"
              :key="item.name"
              class="flex flex-col gap-1.5 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
            >
              <div class="min-w-0 flex-1 space-y-0.5">
                <div class="flex flex-wrap items-center gap-2">
                  <code class="font-mono text-xs font-semibold text-primary">{{ item.name }}</code>
                  <ZStatusBadge
                    size="sm"
                    dot
                    :type="
                      item.status === 'ok'
                        ? 'success'
                        : item.status === 'mismatch'
                          ? 'warning'
                          : 'neutral'
                    "
                  >
                    {{
                      item.status === 'ok'
                        ? '已透传'
                        : item.status === 'mismatch'
                          ? '不一致'
                          : '未收到'
                    }}
                  </ZStatusBadge>
                </div>
                <p class="text-xs text-secondary">{{ item.hint }}</p>
              </div>
              <code
                v-if="item.value"
                class="max-w-full shrink-0 truncate rounded-zf-sm border border-border-light bg-zf-tile px-2 py-1 font-mono text-xs text-primary sm:max-w-[16rem]"
                :title="item.value"
              >
                {{ item.value }}
              </code>
              <span v-else class="shrink-0 text-xs text-placeholder">—</span>
            </div>
          </div>
        </div>

        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-medium text-primary">原始请求头（JSON）</span>
            <ZCopyButton v-if="serverHeaders" :text="serverHeaders" label="原始请求头" bordered />
          </div>
          <div
            v-if="serverHeaders"
            class="zf-scrollbar max-h-56 overflow-auto rounded-zf-lg border border-border-light bg-page p-3 font-mono text-xs leading-relaxed text-primary"
          >
            <pre class="whitespace-pre-wrap break-all">{{ serverHeaders }}</pre>
          </div>
          <div
            v-else
            class="rounded-zf-lg border border-dashed border-border bg-zf-tile px-4 py-6 text-center text-xs text-secondary"
          >
            暂未获取到服务器请求头数据
          </div>
        </div>
      </div>

      <div v-else class="space-y-3">
        <p class="text-xs leading-5 text-secondary">
          使用 Nginx、Caddy、Traefik 等反向代理部署 ZFile 时，需将浏览器真实访问的域名和协议通过
          <code class="code font-mono">Host</code> 与
          <code class="code font-mono">X-Forwarded-Proto</code>
          透传给后端，这样「自动识别」即可正常工作，无需手动覆盖地址。
        </p>

        <div
          v-if="diagnostics.proxyComparison"
          class="flex flex-wrap items-center gap-2 rounded-zf-md border border-border-light bg-zf-tile px-3 py-2 text-xs"
        >
          <span class="text-secondary">当前建议重点核对：</span>
          <code
            v-for="header in diagnostics.proxyComparison.missingHeaders"
            :key="header"
            class="rounded-zf-sm border border-warning/30 bg-warning-soft px-1.5 py-0.5 font-mono text-warning"
          >
            {{ header }}
          </code>
        </div>

        <div class="overflow-hidden rounded-zf-lg border border-border-light bg-page">
          <div
            class="flex items-center justify-between border-b border-border-light bg-zf-tile px-3.5 py-2"
          >
            <span class="font-mono text-xs font-medium text-primary">nginx.conf 参考片段</span>
            <ZCopyButton :text="nginxSnippet" label="Nginx 配置" bordered />
          </div>
          <pre
            class="zf-scrollbar overflow-x-auto p-3.5 font-mono text-xs leading-6 text-primary"
          ><code>{{ nginxSnippet }}</code></pre>
        </div>

        <p class="text-xs leading-5 text-secondary">
          提示：若使用了 Cloudflare / CDN 套娃反代，请确保边缘节点与源站 Nginx 均保留原始协议头。
        </p>
      </div>
    </div>
  </ZDialog>
</template>

<script setup lang="ts">
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import ZFilterSegment, { type ZFilterSegmentOption } from '~/components/ZFilterSegment.vue'
import ZStatusBadge from '~/components/ZStatusBadge.vue'
import ZCopyButton from '~/components/ZCopyButton.vue'
import CommandLineIcon from '~icons/heroicons/command-line'
import ArrowTopRightOnSquareIcon from '~icons/heroicons/arrow-top-right-on-square'
import {
  NGINX_PROXY_DOCS_URL,
  buildNginxSnippet,
  type NetworkDiagnostics,
} from '../network-address'

const props = defineProps<{
  diagnostics: NetworkDiagnostics
  serverHeaders: string
  initialTab?: 'headers' | 'nginx'
}>()

const visible = defineModel<boolean>({ required: true })

const activeTab = ref<'headers' | 'nginx'>('headers')

const tabOptions: ZFilterSegmentOption[] = [
  { label: '服务器请求头', value: 'headers' },
  { label: 'Nginx 反代配置', value: 'nginx' },
]

watch(visible, (open) => {
  if (open && props.initialTab) {
    activeTab.value = props.initialTab
  }
})

const nginxSnippet = computed(() =>
  buildNginxSnippet(props.diagnostics.proxyComparison?.missingHeaders || [])
)
</script>
