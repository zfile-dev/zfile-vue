<template>
  <section class="space-y-2">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="flex items-center gap-1 text-sm font-medium text-primary">
        {{ label }}
        <el-popover v-if="guide" trigger="click" placement="bottom-start" :width="280">
          <template #reference>
            <button
              type="button"
              class="zf-icon-btn zf-icon-btn--sm text-secondary"
              :aria-label="`查看${label}配置位置`"
            >
              <i-heroicons-question-mark-circle class="h-4 w-4" />
            </button>
          </template>
          <SsoDingTalkCallbackGuide v-if="dingTalk" test-id="sso-dingtalk-guide" />
          <div v-else class="text-sm leading-6">
            <template v-if="guide.whereLinkLabel && guide.link">
              <a
                class="link hover:underline"
                :href="guide.link.url"
                target="_blank"
                rel="noopener noreferrer"
                >{{ guide.whereLinkLabel }}</a
              >
              ›
            </template>
            {{ guide.where }} → {{ guide.callbackLabel }}
          </div>
        </el-popover>
      </h4>
      <a
        v-if="link"
        :href="link.url"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center gap-1 text-sm text-zp hover:underline"
        :data-testid="editing ? 'sso-edit-manage-link' : 'sso-create-guide-link'"
      >
        {{ link.label }}
        <i-heroicons-arrow-top-right-on-square v-if="!guide?.hideLinkIcon" class="h-3.5 w-3.5" />
      </a>
    </div>
    <div class="sso-callback-box" :data-testid="testId">
      <div class="min-w-0 flex-1">
        <code class="sso-callback-box__value" :title="value">
          <template v-if="placeholderSegment">
            {{ prefix }}<span class="sso-callback-box__placeholder">{{ placeholderSegment }}</span
            >{{ suffix }}
          </template>
          <template v-else>{{ value }}</template>
        </code>
      </div>
      <ZCopyButton v-if="!placeholderSegment" :text="value" :label="label" size="md" />
    </div>
    <slot />
  </section>
</template>

<script setup lang="ts">
import ZCopyButton from '~/components/ZCopyButton.vue'
import type { SsoProviderGuide } from '../ssoMeta'
import SsoDingTalkCallbackGuide from './SsoDingTalkCallbackGuide.vue'

const props = withDefaults(
  defineProps<{
    label: string
    guide?: SsoProviderGuide
    editing?: boolean
    dingTalk?: boolean
    value: string
    prefix?: string
    suffix?: string
    placeholderSegment?: string
    testId?: string
  }>(),
  { guide: undefined, prefix: '', suffix: '', placeholderSegment: '', testId: undefined }
)
const link = computed(() =>
  props.editing && !props.dingTalk ? props.guide?.manage : props.guide?.link
)
</script>

<style scoped>
.sso-callback-box {
  @apply flex items-center gap-3 rounded-zf-md bg-zf-tile py-2 pl-3 pr-2.5;
}

.sso-callback-box__value {
  @apply block break-all font-mono text-xs leading-5 text-primary;
}

.sso-callback-box__placeholder {
  @apply font-sans italic text-placeholder;
}
</style>
