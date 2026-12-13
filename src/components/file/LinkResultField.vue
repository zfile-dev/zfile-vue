<template>
  <div class="zf-link-share-result__field">
    <button
      type="button"
      class="min-w-0 flex-1 truncate text-left font-mono text-regular transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp enabled:hover:text-zp disabled:cursor-default disabled:text-secondary"
      :title="value || undefined"
      :disabled="!value"
      :aria-label="value ? '复制' + label : undefined"
      @click="copyButton?.copy()"
    >
      {{ value || (loading ? '生成中…' : '生成失败') }}
    </button>
    <ZCopyButton ref="copyButton" :label="label" :text="value" size="md" :signal="cancel.signal" />
  </div>
</template>
<script setup lang="ts">
import ZCopyButton from '~/components/ZCopyButton.vue'
defineProps<{ label: string; value: string; loading?: boolean }>()
const copyButton = ref<InstanceType<typeof ZCopyButton>>()
const cancel = new AbortController()
onBeforeUnmount(() => cancel.abort())
</script>
