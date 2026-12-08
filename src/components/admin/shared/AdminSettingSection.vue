<template>
  <div
    class="zf-admin-setting-section"
    :class="{
      'grid grid-cols-1 items-start gap-4 py-6 md:grid-cols-4 md:gap-8': horizontal,
    }"
    :data-setting-layout="horizontal ? 'horizontal' : undefined"
    data-admin-search-section
  >
    <AdminSettingHeader
      v-if="title || $slots.title"
      :title="title"
      :description="description"
      :icon="icon"
      :icon-tone="iconTone"
      :pro="pro"
      :class="{ 'min-w-0 self-start': horizontal }"
    >
      <template v-if="$slots.icon" #icon><slot name="icon"></slot></template>
      <template v-if="$slots.title" #title><slot name="title"></slot></template>
      <template v-if="$slots.description" #description><slot name="description"></slot></template>
      <template v-if="$slots.action" #action><slot name="action"></slot></template>
    </AdminSettingHeader>

    <AdminSettingBody :class="{ 'min-w-0 md:col-span-3': horizontal }">
      <slot></slot>
    </AdminSettingBody>
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import AdminSettingBody from './AdminSettingBody.vue'
import AdminSettingHeader from './AdminSettingHeader.vue'

defineProps<{
  title?: string
  description?: string
  icon?: Component
  iconTone?: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
  pro?: boolean
  horizontal?: boolean
}>()
</script>
