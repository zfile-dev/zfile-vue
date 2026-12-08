<template>
  <dl class="sso-endpoint-summary" data-testid="sso-endpoint-summary">
    <div class="col-span-2 flex items-center gap-1 text-success">
      <CheckIcon class="h-3.5 w-3.5" aria-hidden="true" />
      {{ caption }}
    </div>
    <template v-for="row in rows" :key="row.label">
      <dt class="text-secondary">{{ row.label }}</dt>
      <dd class="truncate font-mono text-regular" :title="row.value">{{ row.value || '—' }}</dd>
    </template>
  </dl>
</template>

<script setup lang="ts">
import CheckIcon from '~icons/heroicons/check'

const props = defineProps<{
  caption: string
  authUrl: string
  tokenUrl: string
  userInfoUrl: string
  jwksUrl: string
}>()

const rows = computed(() => [
  { label: '授权地址', value: props.authUrl },
  { label: 'Token 地址', value: props.tokenUrl },
  { label: '用户信息', value: props.userInfoUrl },
  { label: 'JWKS', value: props.jwksUrl },
])
</script>

<style scoped>
.sso-endpoint-summary {
  @apply mt-2.5 grid grid-cols-[88px_minmax(0,1fr)] gap-x-3 gap-y-1 rounded-zf-md border border-border-light px-3 py-2.5 text-xs leading-5;
}
</style>
