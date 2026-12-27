<template>
  <nav
    class="zf-admin-setting-nav"
    :class="{ 'zf-admin-setting-nav--side': variant === 'side' }"
    aria-label="设置分组"
  >
    <div class="py-2 md:hidden">
      <el-select :model-value="activeId" aria-label="跳至设置分组" size="large" @change="scrollTo">
        <template #prefix><span class="text-sm text-secondary">跳至</span></template>
        <template #label="{ label }"
          ><span class="inline-flex items-center gap-2"
            ><component :is="current?.icon" class="h-4 w-4 text-zp" aria-hidden="true" />{{ label
            }}<span
              v-if="current?.changed"
              class="zf-admin-setting-nav__dot"
              aria-label="有修改" /></span
        ></template>
        <el-option v-for="item in items" :key="item.id" :label="item.label" :value="item.id">
          <span class="flex h-full items-center gap-2"
            ><component :is="item.icon" class="h-4 w-4" aria-hidden="true" />{{ item.label
            }}<span v-if="item.changed" class="ml-auto text-xs text-zp">有修改</span></span
          >
        </el-option></el-select
      >
    </div>
    <div class="hidden md:block">
      <HorizontalScrollArea
        ref="navRef"
        :content-class="
          variant === 'side'
            ? 'gap-2 px-1 py-3 lg:w-full lg:flex-col lg:gap-1 lg:p-0'
            : 'gap-2 px-1 py-3'
        "
        :class="{ 'lg:overflow-visible': variant === 'side' }"
      >
        <button
          v-for="item in items"
          :key="item.id"
          type="button"
          class="zf-admin-setting-nav__item"
          :class="[
            item.hue ? ADMIN_HUE_CLASS[item.hue] : '',
            {
              'zf-admin-setting-nav__item--active': item.id === activeId && !item.hue,
              'zf-admin-setting-nav__item--hue-active zf-hue-soft':
                item.id === activeId && item.hue,
            },
          ]"
          :aria-controls="item.id"
          :aria-current="item.id === activeId ? 'location' : undefined"
          @click="scrollTo(item.id)"
        >
          <span class="zf-admin-setting-nav__label">
            <component
              :is="item.icon"
              class="h-4 w-4 shrink-0"
              :class="{ 'zf-hue-glyph': item.hue }"
              aria-hidden="true"
            />
            {{ item.label }}
            <span v-if="item.changed" class="zf-admin-setting-nav__dot" aria-hidden="true"></span>
            <span v-if="item.changed" class="sr-only">有修改</span>
          </span>
          <span v-if="variant === 'side' && item.summary" class="zf-admin-setting-nav__summary">
            {{ item.summary }}
          </span>
        </button>
        <div v-if="variant === 'side' && $slots.footer" class="zf-admin-setting-nav__footer">
          <slot name="footer"></slot>
        </div>
      </HorizontalScrollArea>
    </div>
  </nav>
</template>

<script setup lang="ts">
import useAdminLocate from '~/composables/admin/useAdminLocate'
import HorizontalScrollArea from '~/components/common/HorizontalScrollArea.vue'
import type { Component, Ref } from 'vue'
import type { AdminHue } from '~/types/admin/hue'
import { ADMIN_HUE_CLASS } from '~/constant/admin-hue'

const props = withDefaults(
  defineProps<{
    items: {
      id: string
      label: string
      icon: Component
      changed?: boolean
      hue?: AdminHue
      summary?: string
    }[]
    variant?: 'bar' | 'side'
  }>(),
  { variant: 'bar' }
)

const scrollContainer = inject<Ref<HTMLElement | null>>('adminScrollContainerRef', ref(null))
const { outline } = useAdminLocate(scrollContainer)
const reducedMotion = usePreferredReducedMotion()
const activeId = ref(props.items[0]?.id ?? '')
const current = computed(() => props.items.find((item) => item.id === activeId.value))
const navRef = ref<InstanceType<typeof HorizontalScrollArea> | null>(null)

watch(
  activeId,
  () => {
    const nav = navRef.value?.viewport
    const current = nav?.querySelector<HTMLElement>('[aria-current="location"]')
    if (!nav || !current || nav.scrollWidth <= nav.clientWidth) return
    const bounds = nav.getBoundingClientRect()
    const target = current.getBoundingClientRect()
    const delta =
      target.left < bounds.left
        ? target.left - bounds.left
        : target.right > bounds.right
          ? target.right - bounds.right
          : 0
    if (delta)
      nav.scrollBy({
        left: delta,
        behavior: reducedMotion.value === 'reduce' ? 'instant' : 'smooth',
      })
  },
  { flush: 'post' }
)
let lockedUntil = 0

const updateActive = () => {
  if (Date.now() < lockedUntil) return
  const container = scrollContainer.value
  const top = Math.max(container?.getBoundingClientRect().top ?? 0, 0) + 120
  let current = props.items[0]?.id ?? ''
  for (const item of props.items) {
    const el = document.getElementById(item.id)
    if (el && el.getBoundingClientRect().top <= top) current = item.id
  }
  const scroller =
    container && container.scrollHeight > container.clientHeight
      ? container
      : document.scrollingElement
  if (
    scroller &&
    scroller.scrollHeight > scroller.clientHeight &&
    scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4
  ) {
    current = props.items[props.items.length - 1]?.id ?? current
  }
  activeId.value = current
}

const scrollTo = (id: string) => {
  const el = document.getElementById(id)
  if (!el) return
  activeId.value = id
  lockedUntil = Date.now() + 1500
  outline(el.querySelector<HTMLElement>('h2, h3, h4') ?? el)
  el.scrollIntoView({ behavior: reducedMotion.value === 'reduce' ? 'auto' : 'smooth' })
}

const releaseLock = () => {
  lockedUntil = 0
}

const onScroll = useThrottleFn(updateActive, 80, true)
useEventListener(scrollContainer, 'scroll', onScroll, { passive: true })
useEventListener(window, 'scroll', onScroll, { passive: true })
useEventListener(scrollContainer, 'scrollend', releaseLock)
useEventListener(window, 'scrollend', releaseLock)
</script>

<style scoped>
.zf-admin-setting-nav {
  @apply sticky top-0 z-10 bg-surface/95 backdrop-blur dark:bg-page/95 sm:-top-6 lg:-top-8;
}

.zf-admin-page-header + .zf-admin-setting-nav:not([hidden]) {
  @apply -mb-1 mt-2;
}

.zf-admin-setting-nav__item {
  @apply inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-zf-md border border-transparent px-3 py-1.5 text-sm text-regular transition-colors hover:border-border hover:bg-zf-hover hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}

.zf-admin-setting-nav__label {
  @apply inline-flex items-center gap-1.5;
}

.zf-admin-setting-nav__item--active {
  @apply border-zp/30 bg-zp/10 font-medium text-zp hover:border-zp/30 hover:bg-zp/10 hover:text-zp;
}

.zf-admin-setting-nav__item--hue-active,
.zf-admin-setting-nav__item--hue-active:hover {
  @apply font-medium;
  background-color: rgb(var(--zf-hue) / 0.1);
  border-color: rgb(var(--zf-hue) / 0.3);
  color: rgb(var(--zf-hue-text));
}

.zf-admin-setting-nav__dot {
  @apply h-1.5 w-1.5 shrink-0 rounded-full bg-zp;
}

.zf-admin-setting-nav__summary,
.zf-admin-setting-nav__footer {
  @apply hidden;
}

@screen lg {
  .zf-admin-setting-nav--side {
    @apply top-0 mx-0 bg-transparent backdrop-blur-none;
  }

  .zf-admin-setting-nav--side .zf-admin-setting-nav__item {
    @apply flex w-full flex-col items-stretch gap-0.5 whitespace-normal rounded-zf-md border-transparent px-3 py-2 text-left;
  }

  .zf-admin-setting-nav--side .zf-admin-setting-nav__label {
    @apply flex w-full gap-2 font-medium text-primary;
  }

  .zf-admin-setting-nav--side .zf-admin-setting-nav__label .zf-admin-setting-nav__dot {
    @apply ml-auto;
  }

  .zf-admin-setting-nav--side .zf-admin-setting-nav__item--active .zf-admin-setting-nav__label,
  .zf-admin-setting-nav--side .zf-admin-setting-nav__item--hue-active .zf-admin-setting-nav__label {
    color: inherit;
  }

  .zf-admin-setting-nav--side .zf-admin-setting-nav__summary {
    @apply block pl-6 text-xs font-normal leading-5 text-secondary;
  }

  .zf-admin-setting-nav--side .zf-admin-setting-nav__footer {
    @apply mt-3 block;
  }
}
</style>
