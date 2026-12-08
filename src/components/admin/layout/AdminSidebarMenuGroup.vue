<template>
  <li>
    <div
      v-if="showDivider"
      :class="
        mobile ? 'mb-4 border-t border-border-light' : 'mx-2 mb-4 border-t border-border-light'
      "
    ></div>
    <template v-if="!hideTitle">
      <div
        v-if="mobile"
        class="text-xs font-bold uppercase leading-6 tracking-wider text-secondary"
      >
        {{ title }}
      </div>
      <div
        v-else-if="!isCollapsed"
        class="mb-2 px-2 text-xs font-bold uppercase leading-6 tracking-wider text-secondary"
      >
        {{ title }}
      </div>
    </template>

    <ul
      role="list"
      :class="mobile ? (hideTitle ? '-mx-2 space-y-1' : '-mx-2 mt-2 space-y-1') : 'space-y-1'"
    >
      <AdminSidebarMenuItem
        v-for="item in items"
        :key="item.href"
        :item="item"
        :is-collapsed="isCollapsed"
        :mobile="mobile"
      />
    </ul>
  </li>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import AdminSidebarMenuItem from '~/components/admin/layout/AdminSidebarMenuItem.vue'
import type { AdminSidebarMenuItemData } from '~/types/admin-menu'

defineProps({
  title: {
    type: String,
    required: true,
  },
  items: {
    type: Array as PropType<AdminSidebarMenuItemData[]>,
    required: true,
  },
  hideTitle: {
    type: Boolean,
    default: false,
  },
  showDivider: {
    type: Boolean,
    default: false,
  },
  isCollapsed: {
    type: Boolean,
    default: false,
  },
  mobile: {
    type: Boolean,
    default: false,
  },
})
</script>
