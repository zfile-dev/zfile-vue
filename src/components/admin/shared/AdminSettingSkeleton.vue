<template>
  <div class="flex min-h-0 flex-1 flex-col" aria-busy="true">
    <span class="sr-only" role="status">设置加载中</span>
    <div class="space-y-6" :class="{ 'max-sm:px-4 max-sm:py-5': !embedded }">
      <slot></slot>

      <div class="animate-pulse space-y-8" aria-hidden="true">
        <div
          v-if="statusCard"
          class="flex items-center gap-4 rounded-zf-xl border border-zf-edge bg-surface px-5 py-4 shadow-zf-card max-sm:px-4"
        >
          <div class="h-10 w-10 shrink-0 rounded-zf-md bg-border"></div>
          <div class="min-w-0 flex-1">
            <div class="flex h-6 items-center gap-2.5">
              <div class="h-4 w-24 rounded-zf-sm bg-border"></div>
              <div class="h-5 w-14 rounded-full bg-border"></div>
            </div>
            <div class="mt-0.5 flex h-5 items-center">
              <div class="h-3 w-56 max-w-full rounded-zf-sm bg-border"></div>
            </div>
          </div>
          <div class="h-6 w-11 shrink-0 rounded-full bg-border"></div>
        </div>

        <section v-for="(group, groupIndex) in normalizedGroups" :key="groupIndex">
          <div v-if="group.header" class="mb-3 flex items-start gap-3 px-1">
            <div v-if="group.icon" class="h-8 w-8 shrink-0 rounded-zf-md bg-border"></div>
            <div class="min-w-0 flex-1">
              <div class="flex h-6 items-center">
                <div class="h-4 w-28 rounded-zf-sm bg-border"></div>
              </div>
              <div v-if="group.icon" class="mt-0.5 flex h-6 items-center">
                <div class="h-3 w-64 max-w-full rounded-zf-sm bg-border"></div>
              </div>
            </div>
          </div>

          <div
            class="divide-y divide-zf-edge overflow-hidden rounded-zf-xl border border-zf-edge bg-surface shadow-zf-card"
          >
            <div v-if="group.fields" class="px-5 py-2.5 max-sm:px-4">
              <div
                v-for="fieldRow in group.fields"
                :key="fieldRow"
                class="grid grid-cols-1 gap-x-8 gap-y-4 py-2 sm:grid-cols-2"
              >
                <div v-for="field in 2" :key="field" class="flex flex-col gap-1.5">
                  <div class="flex h-5 items-center">
                    <div class="h-3.5 w-20 rounded-zf-sm bg-border"></div>
                  </div>
                  <div class="h-8 w-full rounded-zf-md bg-zf-tile"></div>
                </div>
              </div>
            </div>

            <div
              v-for="(row, rowIndex) in group.rows"
              :key="rowIndex"
              class="px-5 py-4 max-sm:px-4"
            >
              <div
                class="grid grid-cols-1 gap-3"
                :class="
                  row === 'block' || row === 'panel'
                    ? ''
                    : row === 'switch'
                      ? 'grid-cols-[minmax(0,1fr)_auto] items-center gap-4'
                      : 'sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:items-center sm:gap-8'
                "
              >
                <div class="min-w-0">
                  <div class="flex h-5 items-center">
                    <div class="h-3.5 w-28 rounded-zf-sm bg-border"></div>
                  </div>
                  <div class="mt-0.5 flex h-5 items-center">
                    <div class="h-3 w-56 max-w-full rounded-zf-sm bg-border"></div>
                  </div>
                </div>
                <div v-if="row === 'switch'" class="h-5 w-10 rounded-full bg-border"></div>
                <div v-else-if="row === 'block'" class="h-20 w-full rounded-zf-lg bg-zf-tile"></div>
                <div v-else-if="row === 'panel'" class="h-40 w-full rounded-zf-lg bg-zf-tile"></div>
                <div v-else class="h-8 w-full rounded-zf-md bg-zf-tile"></div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>

    <div
      v-if="saveBar"
      class="pb-safe-4 mt-6 sm:pb-0"
      :class="{ 'max-sm:px-4': !embedded }"
      aria-hidden="true"
    >
      <div
        class="flex w-full animate-pulse items-center justify-between gap-3 rounded-zf-2xl border border-zf-edge bg-surface px-6 py-4 shadow-zf-card"
      >
        <div class="flex items-center gap-2">
          <div class="h-2 w-2 rounded-full bg-border"></div>
          <div class="h-3 w-20 rounded-zf-sm bg-border"></div>
        </div>
        <div class="h-8 w-28 rounded-zf-md bg-border"></div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type {
  AdminSettingSkeletonGroup,
  AdminSettingSkeletonRow,
} from '~/types/admin/setting-skeleton'

const props = withDefaults(
  defineProps<{
    groups?: AdminSettingSkeletonGroup[]
    statusCard?: boolean
    saveBar?: boolean
    embedded?: boolean
  }>(),
  {
    groups: () => [{ rows: 3 }],
    statusCard: false,
    saveBar: false,
    embedded: false,
  }
)

const DEFAULT_ROW_PATTERN: AdminSettingSkeletonRow[] = ['input', 'switch', 'input']

const normalizedGroups = computed(() =>
  props.groups.map((group) => {
    const rows: AdminSettingSkeletonRow[] = Array.isArray(group.rows)
      ? group.rows
      : Array.from(
          { length: group.rows ?? (group.fields ? 0 : 3) },
          (_, index) => DEFAULT_ROW_PATTERN[index % DEFAULT_ROW_PATTERN.length]
        )
    return {
      header: group.header ?? true,
      icon: group.icon ?? true,
      fields: group.fields ?? 0,
      rows,
    }
  })
)
</script>
