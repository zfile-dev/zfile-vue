<template>
  <span v-if="parsed.empty" class="text-placeholder">—</span>
  <AdminRawValuePopover
    v-else
    title="UserAgent 原值"
    copy-label="UserAgent"
    :value="parsed.raw"
    :rows="rows"
  >
    <component :is="iconComponent" class="zf-admin-ua__icon" aria-hidden="true" />
    <span class="zf-admin-cell-stack">
      <span class="zf-admin-cell-main zf-admin-cell-main--plain">
        {{ parsed.name }}
        <span v-if="parsed.version" class="tabular-nums text-secondary">{{ parsed.version }}</span>
      </span>
      <span v-if="secondary" class="zf-admin-cell-sub">{{ secondary }}</span>
    </span>
  </AdminRawValuePopover>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import AdminRawValuePopover from '~/components/admin/shared/AdminRawValuePopover.vue'
import { isBrowserUserAgentKind, parseUserAgent } from '~/utils'
import type { UserAgentIcon } from '~/utils'
import ChromeIcon from '~icons/mdi/google-chrome'
import EdgeIcon from '~icons/mdi/microsoft-edge'
import FirefoxIcon from '~icons/mdi/firefox'
import SafariIcon from '~icons/mdi/apple-safari'
import OperaIcon from '~icons/mdi/opera'
import WechatIcon from '~icons/mdi/wechat'
import QqIcon from '~icons/mdi/qqchat'
import RobotIcon from '~icons/mdi/robot-outline'
import FolderNetworkIcon from '~icons/mdi/folder-network-outline'
import PlayCircleIcon from '~icons/mdi/play-circle-outline'
import GlobeIcon from '~icons/heroicons/globe-alt'
import CommandLineIcon from '~icons/heroicons/command-line'

const props = defineProps<{
  value?: string | null
}>()

const ICONS: Record<UserAgentIcon, Component> = {
  chrome: ChromeIcon,
  edge: EdgeIcon,
  firefox: FirefoxIcon,
  safari: SafariIcon,
  opera: OperaIcon,
  wechat: WechatIcon,
  qq: QqIcon,
  browser: GlobeIcon,
  bot: RobotIcon,
  tool: CommandLineIcon,
  dav: FolderNetworkIcon,
  player: PlayCircleIcon,
}

const parsed = computed(() => parseUserAgent(props.value))
const iconComponent = computed(() => ICONS[parsed.value.icon])
const secondary = computed(() =>
  isBrowserUserAgentKind(parsed.value.kind) ? parsed.value.osLabel : parsed.value.kindText
)
const rows = computed(() => [
  { label: '客户端', value: parsed.value.label },
  { label: '系统', value: parsed.value.osLabel },
  { label: '类型', value: parsed.value.kindText },
  ...(parsed.value.engine ? [{ label: '内核', value: parsed.value.engine }] : []),
])
</script>

<style scoped>
.zf-admin-ua__icon {
  @apply h-4 w-4 shrink-0 text-secondary;
}
</style>
