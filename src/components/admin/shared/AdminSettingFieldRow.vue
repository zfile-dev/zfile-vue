<template>
  <div
    class="zf-admin-setting-field-row"
    :class="{ 'zf-admin-setting-field-row--divided': divided }"
  >
    <div class="zf-admin-setting-field-row__grid">
      <slot></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ divided?: boolean }>()
</script>

<style scoped>
.zf-admin-setting-field-row {
  container-type: inline-size;
  @apply py-2;
}

.zf-admin-setting-field-row__grid {
  @apply grid grid-cols-1 gap-x-8 gap-y-4;
}

@container (min-width: 40rem) {
  .zf-admin-setting-field-row__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .zf-admin-setting-field-row--divided > .zf-admin-setting-field-row__grid {
    position: relative;
  }

  .zf-admin-setting-field-row--divided > .zf-admin-setting-field-row__grid::after {
    content: '';
    @apply pointer-events-none absolute inset-y-0 left-1/2 border-l border-border-light;
  }
}
</style>
