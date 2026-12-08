<template>
  <div>
    <div class="overflow-hidden rounded-zf-md border border-border">
      <table class="min-w-full divide-y divide-border">
        <thead class="bg-zf-tile">
          <tr>
            <th
              scope="col"
              class="px-4 py-2 text-left text-xs font-medium uppercase tracking-wider text-secondary"
            >
              示例场景
            </th>
            <th
              scope="col"
              class="px-4 py-2 text-left text-xs font-medium uppercase tracking-wider text-secondary"
            >
              {{ patternLabel }}
            </th>
            <th
              scope="col"
              class="px-4 py-2 text-left text-xs font-medium uppercase tracking-wider text-secondary"
            >
              说明
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-border bg-surface">
          <tr v-for="(rule, index) in rules" :key="index">
            <td class="whitespace-nowrap px-4 py-2 text-sm font-medium text-regular">
              {{ rule.scene }}
            </td>
            <td class="px-4 py-2 font-mono text-sm text-regular">
              <code class="code select-all">{{ rule.pattern }}</code>
            </td>
            <td class="px-4 py-2 text-sm text-regular" v-html="rule.description"></td>
          </tr>
        </tbody>
      </table>
    </div>
    <slot name="extra"></slot>
    <div v-if="showLinks" class="mt-4 flex flex-wrap gap-4 border-t border-border-light pt-4">
      <a
        target="_blank"
        class="flex items-center gap-1 text-sm text-zp hover:underline"
        href="http://www.ruanyifeng.com/blog/2018/09/bash-wildcards.html"
      >
        <i-heroicons-document-magnifying-glass class="h-4 w-4" />
        参考文章（阮一峰）
      </a>
      <a
        target="_blank"
        class="flex items-center gap-1 text-sm text-zp hover:underline"
        href="https://github.com/whinc/blog/issues/18"
      >
        <i-heroicons-document-magnifying-glass class="h-4 w-4" />
        参考文章（GitHub）
      </a>
    </div>
  </div>
</template>

<script setup lang="ts">
export interface GlobRule {
  scene: string
  pattern: string
  description: string
}

withDefaults(
  defineProps<{
    rules: GlobRule[]
    patternLabel?: string
    showLinks?: boolean
  }>(),
  {
    patternLabel: '通配符',
    showLinks: true,
  }
)
</script>
