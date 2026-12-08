<template>
  <nav
    :class="
      mobile
        ? 'flex flex-1 flex-col'
        : 'zf-admin-sidebar__scroll zf-scrollbar flex flex-1 flex-col overflow-y-auto px-3 py-4'
    "
  >
    <ul role="list" class="flex flex-1 flex-col gap-y-7">
      <AdminSidebarMenuGroup
        v-for="(group, index) in menuGroups"
        :key="group.title"
        :title="group.title"
        :items="group.items"
        :hide-title="group.hideTitle"
        :show-divider="Boolean(group.divided) || (isCollapsed && !mobile && index > 0)"
        :is-collapsed="isCollapsed"
        :mobile="mobile"
      />
    </ul>
  </nav>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import AdminSidebarMenuGroup from '~/components/admin/layout/AdminSidebarMenuGroup.vue'
import type { AdminSidebarMenuGroupData } from '~/types/admin-menu'

defineProps({
  menuGroups: {
    type: Array as PropType<AdminSidebarMenuGroupData[]>,
    required: true,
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

<style scoped>
.zf-admin-sidebar__scroll {
  --zf-scrollbar-size: 3px;
  --zf-scrollbar-thumb-radius: 3px;
  --zf-scrollbar-thumb-border: 0;
  --zf-scrollbar-thumb-bg-clip: border-box;
}
</style>
