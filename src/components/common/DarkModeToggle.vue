<template>
  <el-dropdown
    trigger="click"
    placement="bottom-end"
    :show-arrow="false"
    popper-class="zf-theme-menu"
  >
    <button type="button" :class="triggerClass" :aria-label="triggerLabel">
      <i-heroicons-sun
        v-if="!isDark"
        :class="[iconClass, { 'text-zf-theme-sun': !props.neutral }]"
        aria-hidden="true"
      />
      <i-heroicons-moon v-else :class="iconClass" aria-hidden="true" />
    </button>
    <template #dropdown>
      <el-dropdown-menu class="zf-theme-menu__list">
        <el-dropdown-item
          v-for="option in themeOptions"
          :key="option.value"
          class="zf-theme-menu__item zf-menu-option min-h-11"
          :class="{ 'zf-theme-menu__item--selected': colorMode === option.value }"
          :aria-current="colorMode === option.value ? 'true' : undefined"
          @click="selectColorMode(option.value, $event)"
        >
          <i-heroicons-sun
            v-if="option.value === 'light'"
            class="h-5 w-5 shrink-0"
            aria-hidden="true"
          />
          <i-heroicons-moon
            v-else-if="option.value === 'dark'"
            class="h-5 w-5 shrink-0"
            aria-hidden="true"
          />
          <i-heroicons-computer-desktop v-else class="h-5 w-5 shrink-0" aria-hidden="true" />
          <span class="flex-1">{{ option.label }}</span>
          <i-heroicons-check
            v-if="colorMode === option.value"
            class="h-5 w-5 shrink-0"
            aria-hidden="true"
          />
        </el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
</template>

<script setup lang="ts">
import useDarks, { type ColorMode } from '~/composables/useDarks'

type Size = 'sm' | 'md'

const props = withDefaults(
  defineProps<{
    size?: Size
    neutral?: boolean
    plain?: boolean
  }>(),
  {
    size: 'md',
    neutral: false,
    plain: false,
  }
)

const { colorMode, isDark, setColorMode } = useDarks()

const themeOptions = [
  { value: 'light', label: '亮色' },
  { value: 'dark', label: '暗色' },
  { value: 'auto', label: '跟随系统' },
] as const

const triggerLabel = computed(() => {
  const currentTheme = themeOptions.find((option) => option.value === colorMode.value)
  return `切换主题，当前：${currentTheme?.label}`
})

function selectColorMode(mode: ColorMode, event: MouseEvent | KeyboardEvent) {
  setColorMode(mode, event instanceof MouseEvent ? event : undefined)
}

const iconClass = computed(() => (props.size === 'sm' ? 'h-6 w-6' : 'h-5 w-5'))

const triggerClass = computed(() => {
  if (props.plain) {
    return 'zf-btn-action flex cursor-pointer items-center justify-center bg-transparent border-0 p-0 text-secondary transition-colors hover:text-zp'
  }
  return [
    'zf-icon-btn zf-icon-btn--lg',
    props.neutral ? 'text-secondary hover:text-zp' : 'text-primary',
  ]
})
</script>

<style scoped>
:global(.zf-theme-menu) {
  --el-popover-border-radius: var(--zf-radius-lg);
}

.zf-theme-menu__list {
  @apply w-52 rounded-zf-lg bg-overlay p-1.5;
}

:global(.zf-theme-menu .zf-theme-menu__item--selected),
:global(.zf-theme-menu .zf-theme-menu__item--selected:not(.is-disabled):focus) {
  @apply bg-zf-hover text-zp;
}
</style>
