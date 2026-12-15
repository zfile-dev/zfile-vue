<template>
  <div
    ref="rowRef"
    class="zf-admin-setting-row"
    data-setting-item
    :class="[
      {
        'zf-admin-setting-row--block': block,
        'zf-admin-setting-row--top': !!$slots.extra || !!error,
        'zf-admin-setting-row--fixed': !!controlWidth,
        'zf-admin-setting-row--child': child,
        'zf-admin-setting-row--error': !!error,
      },
      controlWidth ? `zf-admin-setting-row--w-${controlWidth}` : '',
    ]"
  >
    <div class="zf-admin-setting-row__main">
      <div class="zf-admin-setting-row__text">
        <div class="zf-admin-setting-row__heading">
          <span v-if="modified" class="zf-admin-setting-row__dot" aria-hidden="true"></span>
          <component
            :is="labelFor ? 'label' : 'div'"
            :id="titleId"
            :for="labelFor || undefined"
            class="zf-admin-setting-row__title"
            data-setting-item-title
          >
            <span v-if="required" class="mr-1 text-danger" aria-hidden="true">*</span>
            <slot name="title">{{ title }}</slot>
          </component>
          <span
            v-if="badge"
            class="zf-admin-setting-row__badge"
            :class="BADGE_TONE_CLASS[badgeTone]"
          >
            {{ badge }}
          </span>
          <span v-if="modified" class="sr-only">已修改</span>
          <button
            v-if="modified"
            :id="revertId"
            type="button"
            class="zf-btn-action zf-admin-setting-row__revert"
            :aria-labelledby="`${revertId} ${titleId}`"
            @click="emit('revert')"
          >
            <ArrowUturnLeftIcon class="h-3 w-3" aria-hidden="true" />
            撤销
          </button>
          <div v-if="$slots.action" class="zf-admin-setting-row__action">
            <slot name="action"></slot>
          </div>
        </div>
        <div v-if="description || $slots.description" class="zf-admin-setting-row__description">
          <slot name="description">{{ description }}</slot>
        </div>
      </div>
      <div v-if="!block && ($slots.default || $slots.extra)" class="zf-admin-setting-row__side">
        <div v-if="$slots.default" class="zf-admin-setting-row__control">
          <slot></slot>
        </div>
        <div v-if="$slots.extra" class="zf-admin-setting-row__extra">
          <slot name="extra"></slot>
        </div>
        <p v-if="error" :id="errorId" class="zf-admin-setting-row__error" role="alert">
          {{ error }}
        </p>
      </div>
    </div>
    <template v-if="block">
      <div v-if="$slots.default" class="zf-admin-setting-row__body">
        <slot></slot>
      </div>
      <div v-if="$slots.extra" class="zf-admin-setting-row__extra mt-3">
        <slot name="extra"></slot>
      </div>
      <p v-if="error" :id="errorId" class="zf-admin-setting-row__error mt-2" role="alert">
        {{ error }}
      </p>
    </template>
    <div v-if="$slots.sub" class="zf-admin-setting-row__sub">
      <slot name="sub"></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import ArrowUturnLeftIcon from '~icons/heroicons/arrow-uturn-left'
import useFieldErrorLink from '~/composables/admin/useFieldErrorLink'

const BADGE_TONE_CLASS = {
  info: 'zf-tone--info',
  primary: 'zf-tone--primary',
  warning: 'zf-tone--warning',
  danger: 'zf-tone--danger',
} as const

const props = withDefaults(
  defineProps<{
    title?: string
    description?: string
    badge?: string
    badgeTone?: 'info' | 'primary' | 'warning' | 'danger'
    labelFor?: string
    required?: boolean
    block?: boolean
    controlWidth?: 'auto' | 'sm' | 'md' | 'lg' | 'xl'
    modified?: boolean
    child?: boolean
    error?: string
  }>(),
  {
    title: '',
    description: '',
    badge: '',
    badgeTone: 'info',
    labelFor: '',
    controlWidth: undefined,
    error: '',
  }
)

const emit = defineEmits<{
  revert: []
}>()

const titleId = useId()
const revertId = useId()
const rowRef = ref<HTMLElement>()
const errorId = useFieldErrorLink(
  () => props.labelFor,
  () => props.error,
  rowRef
)
</script>

<style scoped>
.zf-admin-setting-row {
  container-type: inline-size;
  padding: 1rem var(--zf-admin-setting-row-px, 1.25rem);
}

@media (max-width: 639px) {
  .zf-admin-setting-row {
    padding-inline: var(--zf-admin-setting-row-px-sm, 1rem);
  }
}

.zf-admin-setting-row__main {
  @apply flex flex-col gap-3;
}

.zf-admin-setting-row:not(.zf-admin-setting-row--top)
  > .zf-admin-setting-row__main:has(
    > .zf-admin-setting-row__side > .zf-admin-setting-row__control > .el-switch:only-child
  ),
.zf-admin-setting-row:not(.zf-admin-setting-row--top)
  > .zf-admin-setting-row__main:has(
    > .zf-admin-setting-row__side > .zf-admin-setting-row__control > span:only-child > .el-switch
  ) {
  @apply flex-row items-center justify-between gap-4;

  > .zf-admin-setting-row__side {
    @apply shrink-0;
  }
}

@container (min-width: 28rem) {
  .zf-admin-setting-row:not(.zf-admin-setting-row--block) > .zf-admin-setting-row__main {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    align-items: center;
    column-gap: 1.5rem;
  }
}

@container (min-width: 28rem) {
  .zf-admin-setting-row.zf-admin-setting-row--top:not(.zf-admin-setting-row--block)
    > .zf-admin-setting-row__main {
    align-items: start;
  }
}

@container (min-width: 40rem) {
  .zf-admin-setting-row:not(.zf-admin-setting-row--block) > .zf-admin-setting-row__main {
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
    column-gap: 2rem;
  }
}

@container (min-width: 28rem) {
  .zf-admin-setting-row--w-auto:not(.zf-admin-setting-row--block)
    > .zf-admin-setting-row__main:has(
      > .zf-admin-setting-row__side > .zf-admin-setting-row__control > .el-switch:only-child
    ),
  .zf-admin-setting-row--w-auto:not(.zf-admin-setting-row--block)
    > .zf-admin-setting-row__main:has(
      > .zf-admin-setting-row__side > .zf-admin-setting-row__control > span:only-child > .el-switch
    ) {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .zf-admin-setting-row--w-auto > .zf-admin-setting-row__main > .zf-admin-setting-row__side {
    @apply items-end;
  }

  .zf-admin-setting-row--w-auto
    > .zf-admin-setting-row__main
    > .zf-admin-setting-row__side
    > .zf-admin-setting-row__control {
    @apply justify-end;
  }
}

.zf-admin-setting-row__text {
  @apply min-w-0;
}

.zf-admin-setting-row__heading {
  @apply flex flex-wrap items-center gap-2;
}

.zf-admin-setting-row__action {
  @apply ml-auto flex shrink-0 items-center gap-2;
}

.zf-admin-setting-row__title {
  @apply block text-sm font-medium text-primary;
}

.zf-admin-setting-row__badge {
  @apply rounded-zf-sm border px-1.5 text-xs leading-5;
}

.zf-admin-setting-row__description {
  @apply mt-1 max-w-3xl text-xs leading-5 text-secondary;
}

.zf-admin-setting-row__side {
  @apply flex min-w-0 flex-col items-start gap-3;
}

.zf-admin-setting-row__control {
  @apply flex w-full min-w-0 flex-wrap items-center gap-2;
}

.zf-admin-setting-row__body {
  @apply mt-3;
}

.zf-admin-setting-row__extra {
  @apply w-full min-w-0;
}

.zf-admin-setting-row__dot {
  @apply h-1.5 w-1.5 shrink-0 rounded-full bg-zp;
}

.zf-admin-setting-row__revert {
  @apply inline-flex items-center gap-1 rounded-full px-1.5 text-xs leading-5 text-secondary transition-colors hover:bg-zf-hover hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}

.zf-admin-setting-row--child {
  @apply relative;
  padding-left: calc(var(--zf-admin-setting-row-px, 1.25rem) + 1.5rem);
}

.zf-admin-setting-row--child::before {
  @apply pointer-events-none absolute top-0 h-1/2 w-2.5 rounded-bl-md border-b-[1.5px] border-l-[1.5px] border-border;
  content: '';
  left: calc(var(--zf-admin-setting-row-px, 1.25rem) + 0.375rem);
}

.zf-admin-setting-row.zf-admin-setting-row--child + .zf-admin-setting-row--child {
  border-top-style: dashed;
}

.zf-admin-setting-row--child .zf-admin-setting-row__title {
  @apply text-[13px];
}

@media (max-width: 639px) {
  .zf-admin-setting-row--child {
    padding-left: calc(var(--zf-admin-setting-row-px-sm, 1rem) + 1.5rem);
  }

  .zf-admin-setting-row--child::before {
    left: calc(var(--zf-admin-setting-row-px-sm, 1rem) + 0.375rem);
  }
}

.zf-admin-setting-row__error {
  @apply w-full text-xs leading-5 text-danger;
}

.zf-admin-setting-row--error .zf-admin-setting-row__title {
  @apply text-danger;
}

.zf-admin-setting-row :deep(.zf-admin-setting-row__field--invalid .el-input) {
  --el-input-border-color: var(--el-color-danger);
  --el-input-hover-border-color: var(--el-color-danger);
  --el-input-focus-border-color: var(--el-color-danger);
  --zf-input-focus-halo: rgba(var(--el-color-danger-rgb), 0.22);
}

.zf-admin-setting-row__sub {
  @apply mt-4 min-w-0;
}

.zf-admin-setting-row--fixed .zf-admin-setting-row__description {
  @apply text-xs leading-5;
}

@container (min-width: 36rem) {
  .zf-admin-setting-row--fixed:not(.zf-admin-setting-row--block) > .zf-admin-setting-row__main {
    display: grid;
    align-items: center;
    column-gap: 2rem;
  }

  .zf-admin-setting-row--w-auto:not(.zf-admin-setting-row--block) > .zf-admin-setting-row__main {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .zf-admin-setting-row--w-sm:not(.zf-admin-setting-row--block) > .zf-admin-setting-row__main {
    grid-template-columns: minmax(0, 1fr) minmax(8rem, 11rem);
  }

  .zf-admin-setting-row--w-md:not(.zf-admin-setting-row--block) > .zf-admin-setting-row__main {
    grid-template-columns: minmax(0, 1fr) minmax(12rem, 18rem);
  }

  .zf-admin-setting-row--w-lg:not(.zf-admin-setting-row--block) > .zf-admin-setting-row__main {
    grid-template-columns: minmax(0, 1fr) minmax(14rem, 26rem);
  }

  .zf-admin-setting-row--w-xl:not(.zf-admin-setting-row--block) > .zf-admin-setting-row__main {
    grid-template-columns: minmax(12rem, 1fr) minmax(16rem, 36rem);
  }

  .zf-admin-setting-row--fixed > .zf-admin-setting-row__main > .zf-admin-setting-row__side {
    @apply items-end;
  }

  .zf-admin-setting-row--fixed
    > .zf-admin-setting-row__main
    > .zf-admin-setting-row__side
    > .zf-admin-setting-row__control {
    @apply justify-end;
  }

  .zf-admin-setting-row--fixed.zf-admin-setting-row--top:not(.zf-admin-setting-row--block)
    > .zf-admin-setting-row__main,
  .zf-admin-setting-row--fixed:not(.zf-admin-setting-row--block)
    > .zf-admin-setting-row__main:has(.el-textarea) {
    align-items: start;
  }

  .zf-admin-setting-row--fixed.zf-admin-setting-row--top .zf-admin-setting-row__heading,
  .zf-admin-setting-row--fixed
    > .zf-admin-setting-row__main:has(.el-textarea)
    .zf-admin-setting-row__heading {
    @apply min-h-8;
  }

  .zf-admin-setting-row--fixed.zf-admin-setting-row--top
    > .zf-admin-setting-row__main
    > .zf-admin-setting-row__side {
    @apply gap-1;
  }
}
</style>
