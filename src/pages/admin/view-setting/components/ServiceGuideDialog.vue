<template>
  <ZDialog
    ref="dialogRef"
    v-model="visible"
    size="md"
    dialog-class="zf-service-guide-dialog zf-dialog-max-h-90 zf-dialog-body-scroll zf-dialog-max-w-95"
    :data-testid="`admin-${service}-guide-dialog`"
    append-to-body
    close-on-click-modal
    @closed="handleClosed"
  >
    <template #header>
      <div class="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
        <ZDialogHeader
          :title="`${serviceName} 部署与排查`"
          :icon="isMobile ? undefined : BookOpenIcon"
        />
        <ZFilterSegment
          v-model="activeTab"
          :options="tabOptions"
          :responsive="false"
          aria-label="切换部署与排查"
          data-testid="admin-guide-tab"
        />
      </div>
    </template>

    <div v-if="activeTab === 'diagnose'" class="zf-service-guide">
      <section class="zf-service-guide__section">
        <h3 class="zf-service-guide__heading">当前配置</h3>
        <ul class="zf-service-guide__box">
          <li
            v-for="check in checks"
            :key="check.key"
            class="flex items-center gap-3 px-3.5 py-2.5"
            :class="{ 'bg-danger/5': check.state === 'danger' }"
            :data-testid="`admin-guide-check-${check.key}`"
          >
            <span
              class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
              :class="CHECK_TONE[check.state]"
              role="img"
              :aria-label="CHECK_LABEL[check.state]"
            >
              <component :is="CHECK_ICON[check.state]" class="h-3 w-3" aria-hidden="true" />
            </span>
            <div class="min-w-0 flex-1">
              <p class="text-sm font-medium text-primary">{{ check.title }}</p>
              <p class="break-all text-xs leading-5 text-secondary">
                <code v-if="check.code" class="font-mono text-regular">{{ check.code }}</code>
                <template v-if="check.code && check.detail"> · </template>
                {{ check.detail }}
              </p>
              <p v-if="check.hint" class="mt-0.5 text-xs leading-5 text-regular">
                {{ check.hint }}
              </p>
            </div>
            <el-button
              v-if="check.fix"
              link
              type="primary"
              size="small"
              class="shrink-0"
              @click="closeAndFocus(check.fix)"
            >
              {{ check.state === 'idle' ? '去填写' : '去修改' }}
            </el-button>
          </li>
        </ul>
      </section>

      <section class="zf-service-guide__section">
        <h3 class="zf-service-guide__heading">访问链路</h3>
        <div class="zf-service-flow" role="img" :aria-label="flowLabel">
          <div class="zf-service-flow__node">
            <span class="zf-service-flow__icon">
              <ComputerDesktopIcon class="h-4 w-4" aria-hidden="true" />
            </span>
            <span class="text-xs font-semibold text-primary">浏览器</span>
            <span class="text-3xs text-secondary">访问者的电脑或手机</span>
          </div>
          <div class="zf-service-flow__links">
            <div
              class="zf-service-flow__link is-forward"
              :class="{
                'is-danger':
                  protocolMismatch || (service === 'kkfileview' && testResult?.success === false),
                'is-success': service === 'kkfileview' && testResult?.success,
              }"
            >
              <span class="zf-service-flow__label">
                ① {{ service === 'onlyoffice' ? '加载编辑器' : '打开预览页' }}
              </span>
              <span class="zf-service-flow__line" aria-hidden="true"></span>
              <span v-if="protocolMismatch" class="zf-service-flow__tag zf-tone--danger">
                会被浏览器拦截
              </span>
            </div>
          </div>
          <div class="zf-service-flow__node">
            <span class="zf-service-flow__icon">
              <ServerStackIcon class="h-4 w-4" aria-hidden="true" />
            </span>
            <span class="text-xs font-semibold text-primary">{{ serviceName }}</span>
            <code class="break-all text-3xs text-secondary">{{ hostOf(serviceUrl) }}</code>
          </div>
          <div class="zf-service-flow__links">
            <div class="zf-service-flow__link is-forward">
              <span class="zf-service-flow__label">② 下载文件</span>
              <span class="zf-service-flow__line" aria-hidden="true"></span>
            </div>
            <div v-if="service === 'onlyoffice'" class="zf-service-flow__link is-forward">
              <span class="zf-service-flow__label">③ 回传保存</span>
              <span class="zf-service-flow__line" aria-hidden="true"></span>
            </div>
            <div
              v-if="service === 'onlyoffice'"
              class="zf-service-flow__link is-back is-dashed"
              :class="{
                'is-success': testResult?.success || testResult?.reachable,
                'is-danger': testResult && !testResult.success && !testResult.reachable,
              }"
            >
              <span class="zf-service-flow__label">测试连接</span>
              <span class="zf-service-flow__line" aria-hidden="true"></span>
              <span
                v-if="testResult"
                class="zf-service-flow__tag"
                :class="
                  testResult.success || testResult.reachable
                    ? 'zf-tone--success'
                    : 'zf-tone--danger'
                "
              >
                {{ testResult.success ? '已通过' : testResult.reachable ? '已连通' : '失败' }}
              </span>
            </div>
          </div>
          <div class="zf-service-flow__node">
            <span class="zf-service-flow__icon">
              <ServerIcon class="h-4 w-4" aria-hidden="true" />
            </span>
            <span class="text-xs font-semibold text-primary">ZFile</span>
            <code class="break-all text-3xs text-secondary">{{ hostOf(siteAddress) }}</code>
          </div>
        </div>
        <p class="mt-2 text-xs leading-5 text-secondary">
          {{
            service === 'onlyoffice'
              ? '测试连接只走虚线这一条；①②③ 在打开文件时才会用到，保存后打开一个文档确认。'
              : '①② 在打开文件时才会用到，保存后打开一个文档确认。'
          }}容器里的 localhost 指向容器自身，不是宿主机。
        </p>
      </section>

      <section class="zf-service-guide__section">
        <h3 class="zf-service-guide__heading">常见问题</h3>
        <ul class="zf-service-guide__box">
          <li
            v-for="problem in problems"
            :key="problem.key"
            :class="{ 'bg-zf-tile': openedProblem === problem.key }"
          >
            <button
              type="button"
              class="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-sm text-primary transition-colors hover:bg-zf-hover focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-zp"
              :aria-expanded="openedProblem === problem.key"
              :aria-controls="`${dialogId}-problem-${problem.key}`"
              @click="openedProblem = openedProblem === problem.key ? '' : problem.key"
            >
              {{ problem.title }}
              <component
                :is="openedProblem === problem.key ? MinusIcon : PlusIcon"
                class="h-4 w-4 shrink-0 text-secondary"
                aria-hidden="true"
              />
            </button>
            <div
              v-if="openedProblem === problem.key"
              :id="`${dialogId}-problem-${problem.key}`"
              class="px-3.5 pb-3"
            >
              <p class="text-xs leading-5 text-regular">{{ problem.detail }}</p>
              <ServiceCommandBlock v-if="problem.command" :command="problem.command" class="mt-2" />
            </div>
          </li>
        </ul>
      </section>
    </div>

    <ol v-else class="space-y-5 pt-1" aria-label="部署步骤">
      <li v-for="(step, index) in deploySteps" :key="step.title" class="flex gap-3">
        <span
          class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zp/10 text-xs font-semibold text-zp"
        >
          {{ index + 1 }}
        </span>
        <div class="min-w-0 flex-1">
          <h3 class="flex flex-wrap items-center gap-x-2 text-sm font-medium text-primary">
            {{ step.title }}
            <el-button
              v-if="step.fix"
              link
              type="primary"
              size="small"
              @click="closeAndFocus(step.fix)"
            >
              去填写
            </el-button>
          </h3>
          <p v-if="step.detail" class="mt-1 text-sm leading-6 text-regular">{{ step.detail }}</p>
          <ServiceCommandBlock v-if="step.command" :command="step.command" class="mt-2" />
          <p v-if="step.note" class="mt-2 text-xs leading-5 text-secondary">{{ step.note }}</p>
        </div>
      </li>
    </ol>

    <template #footer="{ close }">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <a
            v-for="link in docLinks"
            :key="link.href"
            class="link inline-flex items-center gap-1"
            :href="link.href"
            target="_blank"
            rel="noreferrer"
          >
            {{ link.label }}
            <ArrowTopRightOnSquareIcon class="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
        <el-button @click="close">关闭</el-button>
      </div>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import BookOpenIcon from '~icons/heroicons/book-open'
import CheckIcon from '~icons/heroicons/check'
import XMarkIcon from '~icons/heroicons/x-mark'
import ExclamationTriangleIcon from '~icons/heroicons/exclamation-triangle'
import MinusIcon from '~icons/heroicons/minus'
import ComputerDesktopIcon from '~icons/heroicons/computer-desktop'
import ServerStackIcon from '~icons/heroicons/server-stack'
import ServerIcon from '~icons/heroicons/server'
import ArrowTopRightOnSquareIcon from '~icons/heroicons/arrow-top-right-on-square'
import PlusIcon from '~icons/heroicons/plus'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import ZDialogHeader from '~/components/common/dialog/ZDialogHeader.vue'
import ZFilterSegment from '~/components/ZFilterSegment.vue'
import { isMobile } from '~/utils/models/window'
import ServiceCommandBlock from './ServiceCommandBlock.vue'
import { ONLYOFFICE_JWT_COMMAND, ONLYOFFICE_RUN_COMMAND, PROXY_CONFIG } from '../service-guide'
import type { ServiceProbeResult } from '../service-probe'

const dialogId = useId()

type CheckState = 'ok' | 'danger' | 'warning' | 'idle'
type FocusField = 'address' | 'secret'

interface GuideStep {
  title: string
  detail?: string
  command?: string
  note?: string
  fix?: FocusField
}

interface GuideCheck {
  key: string
  title: string
  state: CheckState
  code?: string
  detail?: string
  hint?: string | null
  fix?: FocusField
}

const CHECK_TONE: Record<CheckState, string> = {
  ok: 'zf-tone--success',
  danger: 'zf-tone--danger',
  warning: 'zf-tone--warning',
  idle: 'bg-zf-tile text-secondary',
}

const CHECK_ICON: Record<CheckState, Component> = {
  ok: CheckIcon,
  danger: XMarkIcon,
  warning: ExclamationTriangleIcon,
  idle: MinusIcon,
}

const CHECK_LABEL: Record<CheckState, string> = {
  ok: '正常',
  danger: '有问题',
  warning: '需注意',
  idle: '未配置',
}

const props = defineProps<{
  service: 'onlyoffice' | 'kkfileview'
  serviceUrl: string
  siteAddress: string
  siteLoopback: boolean
  secretFilled?: boolean
  testResult?: ServiceProbeResult | null
}>()

const visible = defineModel<boolean>({ default: false })
const emit = defineEmits<{ (_event: 'focus-address' | 'focus-secret'): void }>()

const tabOptions = [
  { value: 'diagnose', label: '排查' },
  { value: 'deploy', label: '部署' },
]

const activeTab = ref<string | number>('diagnose')
const dialogRef = ref<InstanceType<typeof ZDialog>>()
watch(activeTab, () => dialogRef.value?.scrollToTop(), { flush: 'post' })
const openedProblem = ref<string>('')
const pendingFocus = ref<FocusField | null>(null)

const serviceName = computed(() => (props.service === 'onlyoffice' ? 'OnlyOffice' : 'kkFileView'))

const hostOf = (address: string) => address.replace(/^https?:\/\//i, '') || '未填写'

const protocolMismatch = computed(
  () =>
    typeof window !== 'undefined' &&
    window.location.protocol === 'https:' &&
    /^http:\/\//i.test(props.serviceUrl)
)

const flowLabel = computed(() =>
  props.service === 'onlyoffice'
    ? '浏览器访问 OnlyOffice 加载编辑器；OnlyOffice 访问 ZFile 下载文件并回传保存；测试连接由 ZFile 访问 OnlyOffice。'
    : '浏览器访问 kkFileView 打开预览页；kkFileView 访问 ZFile 下载文件。'
)

const checks = computed<GuideCheck[]>(() => {
  const url = props.serviceUrl
  const pageHttps = typeof window !== 'undefined' && window.location.protocol === 'https:'
  const list: GuideCheck[] = [
    url
      ? { key: 'address', title: '服务地址', state: 'ok', code: url }
      : {
          key: 'address',
          title: '服务地址',
          state: 'idle',
          detail: '未填写，预览服务处于关闭状态',
          fix: 'address',
        },
  ]

  if (!url) {
    list.push({ key: 'protocol', title: '协议一致', state: 'idle', detail: '填写地址后检查' })
  } else if (protocolMismatch.value) {
    list.push({
      key: 'protocol',
      title: '协议一致',
      state: 'danger',
      detail: '站点使用 HTTPS，服务使用 HTTP，浏览器会拦截',
      fix: 'address',
    })
  } else {
    list.push({
      key: 'protocol',
      title: '协议一致',
      state: 'ok',
      detail: pageHttps ? '站点和服务都使用 HTTPS' : '站点使用 HTTP，不会拦截服务请求',
    })
  }

  const usage =
    props.service === 'onlyoffice'
      ? 'OnlyOffice 通过它下载文件和回传保存'
      : 'kkFileView 通过它下载文件'
  list.push(
    props.siteLoopback
      ? {
          key: 'site',
          title: '站点地址',
          state: 'warning',
          code: props.siteAddress,
          detail: `是本机地址，${serviceName.value} 在容器或其他机器上时访问不到`,
        }
      : { key: 'site', title: '站点地址', state: 'ok', code: props.siteAddress, detail: usage }
  )

  if (props.service === 'onlyoffice') {
    list.push(
      props.secretFilled
        ? { key: 'secret', title: '安全密钥', state: 'ok', detail: '已填写，可在线编辑' }
        : {
            key: 'secret',
            title: '安全密钥',
            state: 'idle',
            detail: '未填写，只能只读预览',
            fix: 'secret',
          }
    )
    const result = props.testResult
    list.push(
      !result
        ? {
            key: 'test',
            title: '测试连接',
            state: 'idle',
            detail: '尚未测试，可在设置页点「测试连接」',
          }
        : result.success
          ? {
              key: 'test',
              title: '测试连接',
              state: 'ok',
              detail: [
                '连接成功',
                result.version && `版本 ${result.version}`,
                result.costMs != null && `${result.costMs} ms`,
              ]
                .filter(Boolean)
                .join(' · '),
            }
          : {
              key: 'test',
              title: '测试连接',
              state: result.reachable ? 'warning' : 'danger',
              detail: result.message,
              hint: result.suggestion,
            }
    )
  } else if (url) {
    const result = props.testResult
    list.push(
      !result
        ? { key: 'test', title: '浏览器访问', state: 'idle', detail: '尚未检测' }
        : {
            key: 'test',
            title: '浏览器访问',
            state: result.success ? 'ok' : 'danger',
            detail: [result.message, result.costMs != null && `${result.costMs} ms`]
              .filter(Boolean)
              .join(' · '),
          }
    )
  }
  return list
})

const problems = computed(() => {
  const site = props.siteAddress
  if (props.service === 'onlyoffice') {
    return [
      {
        key: 'test-failed',
        title: '测试连接超时或失败',
        detail:
          'ZFile 服务器访问不到服务地址。确认 OnlyOffice 已启动（首次启动需要 1–2 分钟），再在 ZFile 所在机器或容器里执行：',
        command: `curl -I ${props.serviceUrl || 'https://office.example.com'}/healthcheck`,
      },
      {
        key: 'download-failed',
        title: '打开文档提示“下载失败”',
        detail:
          '链路 ② 不通：OnlyOffice 访问不到站点地址。在 OnlyOffice 所在机器或容器里执行下面的命令，能返回状态码才算通：',
        command: `docker exec onlyoffice curl -I ${site}`,
      },
      {
        key: 'token',
        title: '提示“文档安全令牌格式不正确”',
        detail:
          '安全密钥和 OnlyOffice 的 JWT 密钥不一致，或这里没填。OnlyOffice 7.2 起默认开启 JWT 并自动生成密钥，用下面的命令查到后填进安全密钥：',
        command: ONLYOFFICE_JWT_COMMAND,
      },
      {
        key: 'blank',
        title: '编辑器一直空白或反复断开',
        detail:
          '链路 ① 有问题：站点和 OnlyOffice 协议不一致，或反向代理（Nginx、宝塔）没开 WebSocket。反向代理里加上前三行，使用 HTTPS 时再加最后一行：',
        command: PROXY_CONFIG,
      },
      {
        key: 'save-failed',
        title: '能编辑但保存后内容没变',
        detail: '链路 ③ 不通：OnlyOffice 回传保存时访问不到 ZFile，排查方法同“下载失败”。',
      },
    ]
  }
  return [
    {
      key: 'download-failed',
      title: '预览页提示文件下载失败',
      detail: '链路 ② 不通：kkFileView 访问不到站点地址。在 kkFileView 所在机器或容器里执行：',
      command: `curl -I ${site}`,
    },
    {
      key: 'trust-host',
      title: '提示文件来源不受信任',
      detail: `kkFileView 开启了信任站点白名单（trust.host，Docker 部署用环境变量 KK_TRUST_HOST），需要把 ${hostOf(site)} 加进去。`,
    },
    {
      key: 'blank',
      title: '预览页空白',
      detail: '多半是链路 ① 被拦截：站点使用 HTTPS，而 kkFileView 使用 HTTP。',
    },
    {
      key: 'font',
      title: '文档里的中文显示成方块',
      detail: 'kkFileView 所在环境缺少中文字体，安装字体后重启服务。',
    },
  ]
})

const deploySteps = computed<GuideStep[]>(() => {
  if (props.service === 'onlyoffice') {
    return [
      {
        title: '启动 OnlyOffice',
        command: ONLYOFFICE_RUN_COMMAND,
        note: '8081 是对外端口，被占用就换一个。首次启动需要 1–2 分钟，之后用浏览器打开 http://服务器IP:8081，看到 OnlyOffice 欢迎页即部署成功。',
      },
      {
        title: '查看 JWT 密钥',
        detail: 'OnlyOffice 7.2 起默认开启 JWT 并自动生成密钥，执行：',
        command: ONLYOFFICE_JWT_COMMAND,
        note: '不是 Docker 部署的，参考 OnlyOffice 官方文档。',
      },
      {
        title: '使用反向代理时',
        detail: 'Nginx、宝塔等反向代理需要开启 WebSocket，使用 HTTPS 时再加最后一行：',
        command: PROXY_CONFIG,
        note: '站点使用 HTTPS 时，OnlyOffice 也要通过 HTTPS 访问。',
      },
      {
        title: '填写服务地址和密钥',
        detail:
          '服务地址填浏览器能打开的地址，如 https://office.example.com；安全密钥填上一步查到的值。',
        fix: 'address',
      },
      {
        title: '测试连接后保存',
        detail: '保存后打开一个 docx，确认能打开，编辑后能保存。',
      },
    ]
  }
  return [
    {
      title: '部署 kkFileView',
      detail: '按 kkFileView 官方文档部署，默认端口 8012。',
      note: '开启了信任站点白名单时，把 ZFile 的域名加入 trust.host（Docker 部署用环境变量 KK_TRUST_HOST）。',
    },
    {
      title: '使用 HTTPS 时',
      detail: '站点使用 HTTPS 时，kkFileView 也要通过 HTTPS 访问，可用反向代理配置证书。',
    },
    {
      title: '填写服务地址',
      detail: '浏览器能打开的地址，如 https://kk.example.com。',
      fix: 'address',
    },
    {
      title: '保存并验证',
      detail: '保存后在前台打开一个 docx，确认能正常预览。',
    },
  ]
})

const docLinks = computed(() =>
  props.service === 'onlyoffice'
    ? [
        { label: 'OnlyOffice 部署教程', href: 'https://docs.zfile.vip/advanced/only-office' },
        {
          label: '预览失败排查',
          href: 'https://docs.zfile.vip/question/only-office-download-fail',
        },
      ]
    : [{ label: 'kkFileView 部署文档', href: 'https://www.kkview.cn/zh-cn/docs/production.html' }]
)

watch(visible, (value) => {
  if (value) {
    activeTab.value = props.serviceUrl ? 'diagnose' : 'deploy'
    openedProblem.value =
      props.service === 'onlyoffice' && props.testResult && !props.testResult.success
        ? 'test-failed'
        : ''
  }
})

const closeAndFocus = (field: FocusField) => {
  pendingFocus.value = field
  visible.value = false
}

const handleClosed = () => {
  if (pendingFocus.value === 'address') emit('focus-address')
  if (pendingFocus.value === 'secret') emit('focus-secret')
  pendingFocus.value = null
}
</script>

<style scoped>
.zf-service-guide__section {
  @apply border-t border-border-light py-4 first:border-t-0 first:pt-1;
}

.zf-service-guide__heading {
  @apply mb-2.5 text-sm font-semibold text-primary;
}

.zf-service-guide__box {
  @apply divide-y divide-border-light overflow-hidden rounded-zf-lg border border-border-light bg-surface;
}

.zf-service-flow {
  @apply flex items-center rounded-zf-lg border border-border-light bg-zf-tile px-3 py-3.5;
}

.zf-service-flow__node {
  @apply flex w-[8.5rem] shrink-0 flex-col items-center gap-0.5 rounded-zf-lg border border-border bg-surface px-1.5 py-2.5 text-center;
}

.zf-service-flow__icon {
  @apply mb-1 flex h-7 w-7 items-center justify-center rounded-zf-md bg-zp/10 text-zp;
}

.zf-service-flow__links {
  @apply flex min-w-0 flex-1 flex-col gap-2 px-1.5;
}

.zf-service-flow__link {
  --zf-flow-color: var(--el-text-color-placeholder);
  @apply flex flex-col items-stretch text-3xs text-regular;
}

.zf-service-flow__label {
  @apply whitespace-nowrap text-center;
}

.zf-service-flow__line {
  @apply relative my-1 border-t-[1.5px];
  border-color: var(--zf-flow-color);
}

.zf-service-flow__line::after {
  @apply absolute border-4 border-transparent;
  content: '';
  top: -4.75px;
}

.zf-service-flow__link.is-forward .zf-service-flow__line::after {
  right: -1px;
  border-right-width: 0;
  border-left: 7px solid var(--zf-flow-color);
}

.zf-service-flow__link.is-back .zf-service-flow__line::after {
  left: -1px;
  border-left-width: 0;
  border-right: 7px solid var(--zf-flow-color);
}

.zf-service-flow__link.is-dashed .zf-service-flow__line {
  border-top-style: dashed;
}

.zf-service-flow__link.is-dashed .zf-service-flow__label {
  @apply text-secondary;
}

.zf-service-flow__tag {
  @apply self-center rounded-full border px-1.5 leading-4;
}

.zf-service-flow__link.is-success {
  --zf-flow-color: var(--el-color-success);
}

.zf-service-flow__link.is-danger {
  --zf-flow-color: var(--el-color-danger);
}

.zf-service-flow__link.is-danger .zf-service-flow__label {
  @apply text-danger;
}

@media (max-width: 559px) {
  .zf-service-flow {
    @apply flex-col items-stretch p-3;
  }

  .zf-service-flow__node {
    @apply w-auto flex-row justify-start gap-2 px-3 py-2 text-left;
  }

  .zf-service-flow__node code {
    @apply ml-auto;
  }

  .zf-service-flow__icon {
    @apply mb-0 h-6 w-6;
  }

  .zf-service-flow__links {
    @apply flex-row justify-center gap-4 px-0 py-1.5;
  }

  .zf-service-flow__link {
    @apply grid grid-cols-[auto_auto] items-center gap-x-1.5;
  }

  .zf-service-flow__line {
    @apply row-span-2 my-0 h-8 border-l-[1.5px] border-t-0;
  }

  .zf-service-flow__label,
  .zf-service-flow__tag {
    @apply col-start-2 justify-self-start;
  }

  .zf-service-flow__line::after {
    top: auto;
    left: -4.75px;
    right: auto;
  }

  .zf-service-flow__link.is-forward .zf-service-flow__line::after {
    bottom: -1px;
    border: 4px solid transparent;
    border-bottom-width: 0;
    border-top: 7px solid var(--zf-flow-color);
  }

  .zf-service-flow__link.is-back .zf-service-flow__line::after {
    top: -1px;
    border: 4px solid transparent;
    border-top-width: 0;
    border-bottom: 7px solid var(--zf-flow-color);
  }
}
</style>

<style>
.el-dialog.zf-service-guide-dialog:not(.zf-dialog--fullscreen) {
  --el-dialog-margin-top: max(5vh, calc((100vh - 46rem) / 2));
  max-height: min(46rem, 90vh);
}
</style>
