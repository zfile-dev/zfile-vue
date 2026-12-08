<template>
  <ol class="flex items-center gap-1.5 text-xs" aria-label="打包进度">
    <template v-for="(label, index) in labels" :key="label">
      <li
        class="flex items-center gap-1"
        :class="
          index < current
            ? 'text-success'
            : index === current
              ? 'font-medium text-zp'
              : 'text-placeholder'
        "
        :aria-current="index === current ? 'step' : undefined"
      >
        <span
          class="flex h-3.5 w-3.5 items-center justify-center rounded-full border text-[9px] leading-none"
          :class="
            index < current
              ? 'border-success bg-success text-white'
              : index === current
                ? 'border-zp'
                : 'border-border'
          "
        >
          <i-heroicons-check-solid v-if="index < current" class="h-2.5 w-2.5" />
        </span>
        {{ label }}
      </li>
      <li v-if="index < labels.length - 1" class="h-px flex-1 bg-border" aria-hidden="true" />
    </template>
  </ol>
</template>

<script setup lang="ts">
defineProps<{
  current: number
}>()

const labels = ['列表', '下载', '压缩']
</script>
