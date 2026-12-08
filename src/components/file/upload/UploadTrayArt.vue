<template>
  <svg
    viewBox="0 0 100 78"
    fill="none"
    stroke-linecap="round"
    stroke-linejoin="round"
    class="zf-upload-tray-art"
    aria-hidden="true"
    focusable="false"
  >
    <ellipse cx="50" cy="73" rx="32" ry="3" fill="currentColor" opacity=".12" />
    <g stroke="currentColor" stroke-width="2.5">
      <path d="m14 49 9-17h54l9 17-5 12H19Z" fill="var(--zf-tray-tint)" />
      <template v-if="denied">
        <path d="M13 49h74l-2 13a5 5 0 0 1-5 4H20a5 5 0 0 1-5-4Z" fill="var(--el-bg-color)" />
        <path d="M42 31v-8a8 8 0 0 1 16 0v8" stroke-width="3" />
        <rect x="37" y="29" width="26" height="19" rx="4" fill="var(--el-bg-color)" />
        <path d="M50 36v5" stroke-width="3" />
      </template>
      <template v-else>
        <path d="M35 9h20l10 10v22H31V13a4 4 0 0 1 4-4Z" fill="var(--el-bg-color)" />
        <path d="M55 9v10h10M39 24h11m-11 6h16" />
        <path d="M75 13v13m-5-5 5 5 5-5" stroke-width="3" />
        <path
          d="M13 47h23l4 7h20l4-7h23l-2 15a5 5 0 0 1-5 4H20a5 5 0 0 1-5-4Z"
          fill="var(--el-bg-color)"
        />
      </template>
    </g>
  </svg>
</template>

<script setup lang="ts">
defineProps<{ denied: boolean }>()
</script>

<style scoped>
.zf-upload-tray-art {
  --zf-tray-tint: color-mix(in srgb, currentColor 20%, var(--el-bg-color));
  display: block;
  max-width: 100%;
  flex-shrink: 0;
}
</style>
