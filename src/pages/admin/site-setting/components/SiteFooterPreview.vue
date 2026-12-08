<template>
  <footer
    class="flex min-h-9 flex-wrap items-center justify-center gap-x-2.5 gap-y-1 break-all bg-surface px-3 py-2 text-center text-xs leading-5 text-secondary"
    :aria-label="login ? '登录页页脚' : '首页页脚'"
    :class="[
      login ? '' : 'border-t border-border-light',
      targets.includes(activeControl) && 'bg-zp/10 ring-1 ring-inset ring-zp/30',
    ]"
    :data-site-preview-target="fallbackTargets.join(' ')"
    data-site-preview-anchor="center"
    :data-highlighted="targets.includes(activeControl) || undefined"
    data-testid="admin-footer-preview"
  >
    <template v-if="showIcp || copyright">
      <span
        v-if="showIcp"
        :class="{ 'font-medium text-zp': highlightIcp }"
        data-site-preview-target="icp"
      >
        <IcpLink :icp="config.icp" :icp-link="config.icpLink" />
      </span>
      <span v-if="showIcp && copyright" class="select-none text-placeholder" aria-hidden="true"
        >|</span
      >
      <span
        v-if="copyright"
        :class="{ 'font-medium text-zp': activeControl === copyrightField }"
        :data-site-preview-target="copyrightField"
      >
        <CopyrightText :content="copyright" />
      </span>
    </template>
    <span v-else>页脚无显示内容</span>
  </footer>
</template>

<script setup lang="ts">
import CopyrightText from '~/components/layout/CopyrightText.vue'
import IcpLink from '~/components/layout/IcpLink.vue'
import useEdition from '~/composables/useEdition'
import type { SitePreviewScene } from '../site-fields'
import type { SiteConfigVO } from '~/types/admin-setting'

const props = defineProps<{
  config: SiteConfigVO
  scene: SitePreviewScene
  activeControl: string
}>()

const { proAuthorized } = useEdition()
const login = computed(() => props.scene === 'login')
const copyrightField = computed(() => (login.value ? 'loginCopyright' : 'homeCopyright'))
const icpEnabled = computed(() => !login.value || props.config.loginShowIcp !== false)
const showIcp = computed(() => icpEnabled.value && Boolean(props.config.icp))
const highlightIcp = computed(() => props.activeControl === 'icp')
const copyright = computed(() =>
  proAuthorized.value
    ? props.config[copyrightField.value] || ''
    : '© {{year}} [ZFile](https://github.com/zfile-dev/zfile). All rights reserved.'
)

const targets = computed(() => [copyrightField.value, 'icp'])
const fallbackTargets = computed(() => [
  ...(copyright.value ? [] : [copyrightField.value]),
  ...(showIcp.value ? [] : ['icp']),
])
</script>
