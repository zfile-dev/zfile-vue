<template>
  <button
    type="button"
    class="zf-audio-button"
    :class="[
      { 'zf-audio-button--play': play, 'zf-audio-button--mobile-plain': plainOnMobile },
      size && `zf-audio-button--${size}`,
    ]"
  >
    <slot />
  </button>
</template>

<script setup lang="ts">
defineProps<{ play?: boolean; size?: 'large' | 'small'; plainOnMobile?: boolean }>()
</script>

<style scoped>
.zf-audio-button {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border: 0;
  border-radius: 50%;
  color: var(--zf-audio-muted);
  background: transparent;
  cursor: pointer;
  transition:
    background-color 200ms,
    color 200ms,
    transform 160ms;
}
.zf-audio-button:hover,
.zf-audio-button[data-active='true'] {
  color: var(--zf-audio-accent-text);
  background: var(--zf-audio-hover);
}
.zf-audio-button:active {
  transform: scale(0.94);
}
.zf-audio-button:focus-visible {
  outline: 2px solid var(--zf-audio-accent);
  outline-offset: 3px;
}
.zf-audio-button--small,
.zf-audio-button--small:hover {
  width: 34px;
  height: 34px;
}
.zf-audio-button--play,
.zf-audio-button--play:hover {
  width: 38px;
  height: 38px;
  background: var(--zf-audio-accent);
  color: var(--zf-audio-on-accent);
  box-shadow: 0 6px 18px color-mix(in srgb, var(--zf-audio-accent) 28%, transparent);
}
.zf-audio-button--play.zf-audio-button--small,
.zf-audio-button--play.zf-audio-button--small:hover {
  width: 34px;
  height: 34px;
}
.zf-audio-button--large,
.zf-audio-button--large:hover {
  width: 48px;
  height: 48px;
}
.zf-audio-button:disabled {
  opacity: 0.4;
  cursor: default;
}
@media (max-width: 700px) {
  .zf-audio-button {
    width: 44px;
    height: 44px;
  }
  .zf-audio-button--large,
  .zf-audio-button--large:hover {
    width: 60px;
    height: 60px;
  }
  .zf-audio-button--mobile-plain,
  .zf-audio-button--mobile-plain:hover,
  .zf-audio-button--mobile-plain[data-active='true'] {
    background: transparent;
    box-shadow: none;
  }
  .zf-audio-button--mobile-plain:hover,
  .zf-audio-button--mobile-plain[data-active='true'],
  .zf-audio-button--mobile-plain.zf-audio-button--play {
    color: var(--zf-audio-ink);
  }
  .zf-audio-button--small,
  .zf-audio-button--small:hover {
    width: 44px;
    height: 44px;
  }
  .zf-audio-button--play.zf-audio-button--small,
  .zf-audio-button--play.zf-audio-button--small:hover {
    width: 44px;
    height: 44px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .zf-audio-button {
    transition: none;
  }
}
</style>
