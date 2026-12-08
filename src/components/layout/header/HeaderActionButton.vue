<template>
  <el-tooltip
    :disabled="measuring"
    :content="action.tooltip || action.label"
    placement="bottom"
    :show-after="200"
    effect="light"
    :show-arrow="false"
    :offset="8"
    :popper-style="{
      padding: '5px 9px',
      borderRadius: '6px',
      borderColor: 'var(--el-border-color-light)',
      background: 'var(--el-bg-color)',
      boxShadow: 'var(--el-box-shadow-light)',
    }"
  >
    <button
      type="button"
      class="zf-header-action-button"
      :class="{
        'zf-header-action-button--text': action.presentation === 'button',
        'zf-header-action-button--active': action.active,
      }"
      :aria-label="action.tooltip || action.label"
      :aria-pressed="action.active === undefined ? undefined : action.active"
      :tabindex="measuring ? -1 : undefined"
      :data-testid="
        measuring
          ? undefined
          : action.key === HEADER_CUSTOMIZE_ACTION_KEY
            ? 'header-action-customize'
            : `header-action-${action.key}`
      "
      @click="!measuring && action.onClick()"
    >
      <component :is="action.icon" class="zf-header-action-button__icon" aria-hidden="true" />
      <span v-if="action.presentation === 'button'">{{ action.label }}</span>
      <span v-if="action.badge" class="zf-header-action-button__count">{{
        action.badge > 99 ? '99+' : action.badge
      }}</span>
    </button>
  </el-tooltip>
</template>

<script setup lang="ts">
import type { HeaderAction } from '~/types/header-action'
import { HEADER_CUSTOMIZE_ACTION_KEY } from '~/utils/header-actions'

defineProps<{ action: HeaderAction; measuring?: boolean }>()
</script>

<style scoped>
.zf-header-action-button {
  @apply relative inline-flex h-10 w-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-zf-md border border-transparent bg-transparent p-0 text-sm font-medium text-secondary transition-colors hover:bg-zf-hover hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zp md:h-8;
}
.zf-header-action-button--text {
  @apply w-auto border-border bg-surface px-3 text-primary;
  font-size: 13px;
}
.zf-header-action-button--active {
  @apply bg-zp/10 text-zp;
}
.zf-header-action-button__icon {
  @apply shrink-0;
  width: 18px;
  height: 18px;
}
.zf-header-action-button__count {
  @apply rounded-full bg-zp/10 px-1.5 text-xs leading-5 text-zp;
}
.zf-header-action-button:not(.zf-header-action-button--text) .zf-header-action-button__count {
  @apply absolute -right-1 -top-1 bg-zp text-on-zp;
}
</style>
