<template>
  <p class="mb-2.5 text-sm leading-6 text-regular">
    <a
      :href="guide.link.url"
      target="_blank"
      rel="noopener noreferrer"
      class="link hover:underline"
      :data-testid="testId"
    >
      {{ guide.link.label }}
    </a>
    → {{ guide.where }} → {{ guide.callbackLabel }}
  </p>
</template>

<script setup lang="ts">
import { DINGTALK_CALLBACK_GUIDE as guide } from '../ssoMeta'

defineProps<{ testId: string }>()
</script>
