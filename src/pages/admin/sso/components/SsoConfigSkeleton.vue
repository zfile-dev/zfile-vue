<template>
  <section class="animate-pulse" role="status" aria-label="加载登录方式">
    <div class="px-4" aria-hidden="true">
      <div
        v-for="item in 2"
        :key="item"
        class="flex items-start gap-3 border-t border-border-light py-4 first:border-t-0"
      >
        <span class="h-10 w-10 rounded-zf-lg bg-zf-tile"></span>
        <div class="flex-1 space-y-2">
          <div class="h-4 w-28 rounded-zf-sm bg-border"></div>
          <div class="h-3 w-20 rounded-zf-sm bg-zf-tile"></div>
          <div class="h-6 w-32 rounded-zf-sm bg-zf-tile"></div>
        </div>
        <span class="h-5 w-9 rounded-full bg-zf-tile"></span>
      </div>
    </div>
  </section>
</template>
