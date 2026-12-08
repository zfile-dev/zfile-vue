<template>
  <div
    class="auth-split-layout flex h-full min-h-0 w-full overflow-hidden bg-surface font-sans selection:bg-zp selection:text-on-zp"
  >
    <div
      class="auth-split-sidebar relative hidden w-[480px] shrink-0 flex-col justify-between overflow-hidden bg-zfile-sidebar dark:border-r dark:border-border-light lg:flex xl:w-[560px]"
    >
      <AuthVisualCard :original-folder="originalFolder" />

      <div class="relative z-20 flex h-full flex-col justify-start p-12 xl:p-16">
        <slot name="leftText">
          <AuthHeroCopy v-if="heroTitle" :title="heroTitle" />
        </slot>
      </div>
    </div>

    <div
      class="relative flex min-h-0 flex-1 flex-col items-center justify-between overflow-y-auto p-4 sm:p-6 lg:p-12"
    >
      <div class="absolute right-4 top-4 z-30 sm:right-6 sm:top-6 lg:right-8 lg:top-8">
        <DarkModeToggle />
      </div>
      <div class="flex w-full flex-1 flex-col">
        <div class="mx-auto my-auto w-full max-w-md space-y-6 bg-surface">
          <div class="text-center">
            <template v-if="showLogo">
              <slot name="logo">
                <a
                  :href="logoHref"
                  target="_blank"
                  class="mb-4 inline-block transition-opacity hover:opacity-80"
                >
                  <img :src="resolvedLogoSrc" class="h-12 w-auto" :alt="logoAlt" />
                </a>
              </slot>
            </template>
            <slot name="rightHeader"></slot>
          </div>
          <slot></slot>
        </div>
      </div>
      <slot name="footer">
        <p class="w-full max-w-md pt-4 text-center text-xs text-secondary">
          &copy; {{ year }}
          <a
            href="https://github.com/zfile-dev/zfile"
            target="_blank"
            rel="noopener noreferrer"
            class="transition-colors hover:text-regular hover:underline"
            >ZFile</a
          >. All rights reserved.
        </p>
      </slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import zfileHorizontalLogo from '~/assets/icons/zfile-horizontal.svg'
import zfileHorizontalDarkLogo from '~/assets/icons/zfile-horizontal-dark.svg'
import useDarks from '~/composables/useDarks'
import AuthHeroCopy from './AuthHeroCopy.vue'
import AuthVisualCard from './AuthVisualCard.vue'

const props = defineProps({
  originalFolder: Boolean,
  showLogo: {
    type: Boolean,
    default: true,
  },
  logoHref: {
    type: String,
    default: 'https://github.com/zfile-dev/zfile',
  },
  logoSrc: {
    type: String,
    default: '',
  },
  logoAlt: {
    type: String,
    default: 'ZFile Logo',
  },
  heroTitle: {
    type: String,
    default: '',
  },
})

const { isDark } = useDarks()

const resolvedLogoSrc = computed(() => {
  if (props.logoSrc) {
    return props.logoSrc
  }
  return isDark.value ? zfileHorizontalDarkLogo : zfileHorizontalLogo
})

const year = new Date().getFullYear()
</script>
