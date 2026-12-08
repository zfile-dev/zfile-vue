<template>
  <div class="share-wrapper">
    <div class="share-hero-panel">
      <div class="share-hero-brand zf-dark-bg-transparent relative flex flex-col overflow-hidden">
        <div class="relative min-h-[300px] w-full flex-1">
          <AuthShareCard />
          <AuthHeroGradient />
        </div>

        <div class="relative z-20 flex flex-col justify-end px-8 pb-12 pt-8 md:px-12">
          <AuthHeroCopy title="文件分享" compact />
        </div>
      </div>

      <div class="share-hero-content flex flex-col">
        <slot />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import AuthShareCard from '~/components/auth/AuthShareCard.vue'
import AuthHeroCopy from '~/components/auth/AuthHeroCopy.vue'
import AuthHeroGradient from '~/components/auth/AuthHeroGradient.vue'
</script>

<style scoped>
.share-wrapper {
  @apply flex w-full items-center justify-center bg-page;
  min-height: calc(100vh - 88px);
  padding: 20px;
}

.share-hero-panel {
  @apply grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-zf-xl bg-surface shadow-zf-modal md:min-h-[500px] md:grid-cols-5;
}

.share-hero-brand {
  @apply relative hidden flex-col justify-between overflow-hidden bg-zfile-sidebar md:col-span-2 md:flex;
}

.share-hero-content {
  @apply col-span-1 flex items-center justify-center p-6 md:col-span-3 md:p-16;
}
</style>
