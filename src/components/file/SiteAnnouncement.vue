<template>
  <div
    class="zf-site-announcement"
    :class="{ 'zf-site-announcement--bleed': bleed }"
    role="note"
    aria-label="站点公告"
  >
    <span class="zf-site-announcement__icon" aria-hidden="true">
      <i-heroicons-megaphone-solid class="size-3.5" />
    </span>
    <MarkdownContentPreview class="zf-site-announcement__content" :text="text" />
    <button
      type="button"
      class="zf-icon-btn zf-icon-btn--sm"
      aria-label="关闭公告"
      title="关闭公告"
      @click="emit('close')"
    >
      <i-heroicons-x-mark class="size-4" aria-hidden="true" />
    </button>
  </div>
</template>

<script setup lang="ts">
const MarkdownContentPreview = defineAsyncComponent(
  () => import('~/components/md-preview/MarkdownContentPreview.vue')
)

defineProps<{
  text: string
  bleed?: boolean
}>()

const emit = defineEmits<{
  close: []
}>()
</script>

<style scoped>
.zf-site-announcement {
  @apply flex items-start gap-2.5 overflow-hidden rounded-zf-md border border-zp/35 py-2 text-primary;
  --zf-announcement-tint: 9%;
  padding-left: max(var(--zf-file-gutter, 0.75rem), 0.75rem);
  padding-right: max(calc(var(--zf-file-gutter, 0.75rem) - 0.375rem), 0.375rem);
  background-color: color-mix(
    in srgb,
    rgb(var(--zfile-primary-rgb)) var(--zf-announcement-tint),
    rgb(var(--zf-surface-rgb))
  );
  box-shadow: inset 3px 0 0 rgb(var(--zfile-primary-rgb));
}

:global(html.dark .zf-site-announcement) {
  --zf-announcement-tint: 16%;
}

.zf-site-announcement--bleed {
  @apply rounded-none border-x-0 border-t-0;
}

.zf-site-announcement__icon {
  @apply mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-zp text-on-zp;
}

.zf-site-announcement__content {
  @apply min-w-0 flex-1 py-0.5;
}

.zf-site-announcement__content :deep(.md-editor-preview) {
  @apply text-base leading-relaxed;
}

.zf-site-announcement__content :deep(.md-editor-preview > :first-child) {
  @apply mt-0;
}

.zf-site-announcement__content :deep(.md-editor-preview > :last-child) {
  @apply mb-0;
}

.zf-site-announcement__content :deep(.md-editor-preview p) {
  @apply my-1;
}

.zf-site-announcement__content :deep(.md-editor-preview a) {
  @apply text-zp;
}

.zf-site-announcement__content :deep(.md-editor-preview :is(h1, h2, h3, h4, h5, h6)) {
  @apply mb-1 mt-2 border-0 p-0 text-base font-semibold;
}
</style>
