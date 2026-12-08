<template>
  <img
    :src="sharingArt"
    alt=""
    aria-hidden="true"
    class="zf-auth-share pointer-events-none absolute left-1/2 top-1/2 max-h-[90%] w-[94%] max-w-[400px] -translate-x-1/2 -translate-y-1/2 select-none object-contain [color-scheme:light] dark:[color-scheme:dark]"
  />
</template>

<script setup lang="ts">
import sharingArt from '~/assets/image/auth-sharing.svg'
</script>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .zf-auth-share {
    animation: zf-auth-share-float 7s ease-in-out infinite;
  }
}

@keyframes zf-auth-share-float {
  50% {
    translate: 0 -5px;
  }
}
</style>
