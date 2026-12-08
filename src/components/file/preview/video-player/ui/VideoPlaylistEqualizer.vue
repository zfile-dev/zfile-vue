<template>
  <span class="zf-video-eq" aria-label="正在播放" role="img">
    <i></i>
    <i></i>
    <i></i>
  </span>
</template>

<style scoped>
.zf-video-eq {
  display: inline-flex;
  align-items: flex-end;
  gap: 2px;
  height: 12px;
}

.zf-video-eq i {
  width: 2px;
  height: 100%;
  border-radius: 999px;
  background-color: currentColor;
  transform-origin: bottom;
  animation: zf-video-eq-bounce 0.9s ease-in-out infinite alternate;
}

.zf-video-eq i:nth-child(2) {
  animation-delay: 0.18s;
}

.zf-video-eq i:nth-child(3) {
  animation-delay: 0.36s;
}

@keyframes zf-video-eq-bounce {
  from {
    transform: scaleY(0.32);
  }
  to {
    transform: scaleY(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .zf-video-eq i {
    animation: none;
    transform: scaleY(0.7);
  }
}
</style>
