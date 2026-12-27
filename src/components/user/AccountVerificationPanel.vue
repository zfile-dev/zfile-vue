<template>
  <ZDialog
    v-model="visible"
    dialog-class="zf-dialog-max-w-95"
    :size="verification ? undefined : size"
    :width="verification ? '432px' : undefined"
    :title="verification?.title ?? title"
    :subtitle="subtitle"
    :icon="icon"
    :show-footer="false"
    :align-center="!!verification"
    title-class="zf-dialog__title--large"
  >
    <template v-if="verification" #header>
      <div class="flex min-w-0 items-center gap-3 pb-[7px] pt-3">
        <div class="zf-icon-tile zf-icon-tile--md" aria-hidden="true">
          <component :is="verification.icon" class="h-5 w-5 text-zp" />
        </div>
        <div class="min-w-0 break-words">
          <h2 class="text-lg font-semibold leading-[26px] md:text-xl md:leading-[26px]">
            {{ verification.title }}
          </h2>
          <p class="mt-[3px] text-[13px] leading-5 text-secondary md:text-sm">
            {{ verification.subtitle ?? subtitle }}
          </p>
        </div>
      </div>
    </template>
    <slot />
  </ZDialog>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import type { DialogSize } from '~/components/common/dialog/types'

const visible = defineModel<boolean>({ required: true })
defineProps<{
  title: string
  subtitle: string
  icon: Component
  size: DialogSize
  verification?: { title: string; subtitle?: string; icon: Component }
}>()
</script>
