<template>
  <component
    :is="interactive ? 'a' : 'span'"
    class="zf-header-logo"
    :class="{ 'zf-header-logo--preview': preview }"
    :href="interactive ? storageConfigStore.globalConfig.siteHomeLogoLink : undefined"
    :target="interactive ? storageConfigStore.globalConfig.siteHomeLogoTargetMode : undefined"
    :rel="interactive ? 'noopener' : undefined"
  >
    <img
      :id="preview ? undefined : 'zfile-home-logo'"
      :src="logoSrc"
      alt="首页 Logo"
      class="zf-header-logo__image"
    />
  </component>
</template>

<script setup lang="ts">
import useStorageConfigStore from '~/stores/storage-config'
import useSiteHomeLogo from '~/composables/useSiteHomeLogo'

const props = defineProps<{ preview?: boolean }>()
const storageConfigStore = useStorageConfigStore()
const logoSrc = useSiteHomeLogo(() => storageConfigStore.globalConfig.siteHomeLogo)
const interactive = computed(
  () => !props.preview && Boolean(storageConfigStore.globalConfig.siteHomeLogoLink)
)
</script>

<style scoped>
.zf-header-logo {
  @apply inline-flex shrink-0 items-center rounded-zf-sm text-primary no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zp;
}
.zf-header-logo__image {
  @apply max-w-24 object-contain lg:max-w-40;
  height: var(--zf-header-logo-height, 32px);
}
.zf-header-logo--preview .zf-header-logo__image {
  @apply h-6 max-w-20;
}
</style>
