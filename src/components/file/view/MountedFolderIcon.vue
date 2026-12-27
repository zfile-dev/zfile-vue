<template>
  <span
    class="zf-mounted-folder-icon relative inline-block"
    role="img"
    aria-label="挂载存储源"
    title="挂载存储源"
  >
    <i-custom-file-type-folder class="size-full" aria-hidden="true" />
    <span class="zf-mounted-folder-icon__tray" aria-hidden="true" />
  </span>
</template>

<style scoped lang="scss">
:where(.zf-mounted-folder-icon) {
  width: 1em;
  height: 1em;
}

.zf-mounted-folder-icon {
  --drawer: var(--zf-file-icon-mount-drawer, #e79b22);
  --handle: var(--zf-file-icon-mount-handle, #fff5cb);
  container-type: inline-size;

  &__tray {
    @apply absolute;
    inset: 49% 6.5% 15%;
    background: var(--drawer);
    clip-path: polygon(0 0, 25% 0, 32% 26%, 68% 26%, 75% 0, 100% 0, 100% 100%, 0 100%);
    border-radius: 0 0 4cqw 4cqw;

    &::before {
      content: '';
      @apply absolute;
      inset: 50% 29% 34%;
      background: var(--handle);
      border-radius: 6cqw;
    }
  }
}
</style>
