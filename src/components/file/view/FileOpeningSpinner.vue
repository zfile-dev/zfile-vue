<template>
  <span class="zf-file-opening" role="status" aria-label="正在打开" data-file-opening>
    <span class="zf-file-opening__ring" aria-hidden="true"></span>
  </span>
</template>

<style scoped>
:where(.zf-file-opening) {
  width: 1em;
  height: 1em;
}

.zf-file-opening {
  @apply relative inline-flex shrink-0 items-center justify-center;
}

.zf-file-opening__ring {
  @apply zf-spinner block;
  width: 72%;
  height: 72%;
}
</style>
