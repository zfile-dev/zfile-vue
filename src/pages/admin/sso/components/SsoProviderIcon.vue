<template>
  <ImageSourceIcon
    :icon="icon"
    :size="size"
    :click-preview="false"
    :class="{
      'dark:brightness-0 dark:invert': icon === baseSsoConfig.github.icon,
      'dark:brightness-150': icon === baseSsoConfig.dingtalk.icon,
      'dark:rounded-full dark:bg-white': icon === baseSsoConfig.gitee.icon,
    }"
  />
</template>

<script setup lang="ts">
import { baseSsoConfig } from '~/composables/admin/sso/baseSsoConfig'

defineProps<{ icon: string; size: number }>()
</script>
