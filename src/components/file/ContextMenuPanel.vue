<template>
  <section
    ref="element"
    class="zf-file-contextmenu"
    :class="{
      'zf-file-contextmenu--mobile': mobile,
      'zf-file-contextmenu--child': child,
    }"
    tabindex="-1"
  >
    <header class="zf-file-contextmenu__header">
      <button
        v-if="back"
        type="button"
        class="zf-file-contextmenu__header-button zf-icon-btn zf-icon-btn--lg"
        aria-label="返回上一级菜单"
        data-contextmenu-back
        @click="emit('back')"
      >
        <i-mdi-chevron-left class="size-5" aria-hidden="true" />
      </button>
      <span v-else-if="icon" class="zf-file-contextmenu__object-icon">
        <component :is="icon" class="size-6" aria-hidden="true" />
      </span>
      <div class="min-w-0 flex-1">
        <h2 class="zf-file-contextmenu__title" :title="title">{{ title }}</h2>
        <p v-if="subtitle" class="mt-0.5 truncate text-xs text-secondary" :title="subtitle">
          {{ subtitle }}
        </p>
      </div>
      <button
        v-if="closable"
        type="button"
        class="zf-file-contextmenu__header-button zf-icon-btn zf-icon-btn--lg"
        aria-label="关闭菜单"
        @click="emit('close')"
      >
        <i-mdi-close class="size-5" aria-hidden="true" />
      </button>
    </header>
    <div
      ref="scrollElement"
      class="zf-file-contextmenu__scroll"
      data-contextmenu-scroll
      @scroll="emit('scroll')"
    >
      <div class="zf-file-contextmenu__content"><slot /></div>
    </div>
    <footer v-if="footer || $slots.footer" class="zf-file-contextmenu__footer">
      <slot name="footer"
        ><span>{{ footer }}</span></slot
      >
    </footer>
  </section>
</template>

<script setup lang="ts">
import { ref, type Component } from 'vue'

withDefaults(
  defineProps<{
    title: string
    subtitle?: string
    icon?: Component
    mobile?: boolean
    child?: boolean
    back?: boolean
    closable?: boolean
    footer?: string
  }>(),
  {
    subtitle: undefined,
    icon: undefined,
    mobile: false,
    child: false,
    back: false,
    closable: true,
    footer: undefined,
  }
)

const emit = defineEmits<{ back: []; close: []; scroll: [] }>()
const element = ref<HTMLElement>()
const scrollElement = ref<HTMLElement>()
defineExpose({ element, scrollElement })
</script>

<style scoped>
.zf-file-contextmenu {
  @apply flex max-w-full flex-col rounded-zf-lg border border-border-light bg-overlay text-sm text-regular;
  width: 300px;
  max-height: min(640px, calc(100dvh - 16px));
  box-shadow: var(--el-box-shadow);
}
.zf-file-contextmenu--child {
  width: 260px;
}
.zf-file-contextmenu--mobile {
  width: 320px;
  font-size: 15px;
}
.zf-file-contextmenu__header {
  @apply flex shrink-0 items-center gap-2.5 border-b border-border-light p-3;
}
.zf-file-contextmenu--child .zf-file-contextmenu__header {
  @apply px-4 py-2.5;
}
.zf-file-contextmenu__object-icon {
  @apply flex h-9 w-7 shrink-0 items-center justify-center text-secondary;
}
.zf-file-contextmenu__title {
  @apply line-clamp-2 break-words text-sm font-semibold leading-normal text-primary;
}
.zf-file-contextmenu--mobile .zf-file-contextmenu__title {
  font-size: 15px;
}
.zf-file-contextmenu--child .zf-file-contextmenu__title {
  @apply font-medium;
  font-size: 13px;
}
.zf-file-contextmenu--mobile .zf-file-contextmenu__header-button {
  @apply size-11;
}
.zf-file-contextmenu__scroll {
  @apply min-h-0 flex-auto overflow-y-auto overflow-x-hidden overscroll-contain;
  scrollbar-width: thin;
  -webkit-overflow-scrolling: touch;
}
.zf-file-contextmenu__content {
  @apply px-2 pb-2 pt-1;
}
.zf-file-contextmenu__footer {
  @apply flex min-h-10 shrink-0 items-center justify-between gap-2 border-t border-border-light px-4 py-2 text-xs text-secondary;
}
.zf-file-contextmenu--mobile .zf-file-contextmenu__footer {
  padding-bottom: max(8px, env(safe-area-inset-bottom));
}
</style>
