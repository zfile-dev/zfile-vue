<template>
  <div class="sso-callback-box" :data-testid="testId">
    <div class="min-w-0 flex-1">
      <div v-if="!hideLabel" class="text-xs leading-5 text-zp">{{ label }}</div>
      <code class="sso-callback-box__value" :title="value">
        <template v-if="placeholderSegment">
          {{ prefix }}<span class="sso-callback-box__placeholder">{{ placeholderSegment }}</span
          >{{ suffix }}
        </template>
        <template v-else>{{ value }}</template>
      </code>
    </div>
    <ZCopyButton v-if="!placeholderSegment" :text="value" :label="label" bordered size="md" />
  </div>
</template>

<script setup lang="ts">
import ZCopyButton from '~/components/ZCopyButton.vue'

withDefaults(
  defineProps<{
    label: string
    hideLabel?: boolean
    value: string
    prefix?: string
    suffix?: string
    placeholderSegment?: string
    testId?: string
  }>(),
  { prefix: '', suffix: '', placeholderSegment: '', testId: undefined }
)
</script>

<style scoped>
.sso-callback-box {
  @apply flex items-center gap-3 rounded-zf-md border border-zp/25 bg-zp/5 py-2.5 pl-3 pr-2.5;
}

.sso-callback-box__value {
  @apply block break-all font-mono text-sm leading-5 text-primary;
}

.sso-callback-box__placeholder {
  @apply font-sans italic text-placeholder;
}
</style>
