<template>
  <div
    class="flex h-full w-full flex-col items-center justify-center bg-surface px-8"
    role="status"
    aria-live="polite"
    aria-label="正在打开文档"
  >
    <div class="w-72 overflow-hidden rounded-zf-lg border border-border bg-surface shadow-sm">
      <div class="h-8 border-b border-border-light bg-zf-tile"></div>
      <div class="space-y-3 p-5">
        <div class="h-2.5 animate-pulse rounded-zf-sm bg-border-light"></div>
        <div class="h-2.5 w-5/6 animate-pulse rounded-zf-sm bg-border-light"></div>
        <div class="h-2.5 w-4/6 animate-pulse rounded-zf-sm bg-border-light"></div>
        <div class="h-2.5 w-3/4 animate-pulse rounded-zf-sm bg-border-light"></div>
        <div class="h-2.5 w-2/3 animate-pulse rounded-zf-sm bg-border-light"></div>
      </div>
    </div>
    <div
      class="mt-4 inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-sm text-regular shadow-sm"
    >
      <span class="zf-spinner h-3.5 w-3.5" aria-hidden="true"></span>
      正在打开文档
    </div>
  </div>
</template>
