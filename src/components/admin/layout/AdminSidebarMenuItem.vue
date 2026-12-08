<template>
  <li @click="item.onClick">
    <router-link
      :to="item.href"
      :data-admin-nav-href="item.href"
      :title="isCollapsed ? item.name : ''"
      :class="[
        item.locked
          ? 'cursor-pointer text-placeholder hover:bg-zf-hover hover:text-regular'
          : isActive
            ? 'bg-zp/10 text-zp'
            : 'text-regular hover:bg-zf-hover hover:text-primary',
        'group flex items-center gap-x-3 p-2 text-sm font-medium leading-6 transition-colors duration-200',
        mobile ? '-mx-2 rounded-zf-sm' : 'rounded-zf-md',
        isCollapsed && !mobile ? 'justify-center' : '',
      ]"
    >
      <div class="relative shrink-0">
        <component
          :is="item.icon"
          :class="[
            isActive ? 'text-zp' : 'text-placeholder group-hover:text-zp',
            'h-6 w-6 shrink-0 transition-colors duration-200',
          ]"
          aria-hidden="true"
        />
        <span
          v-if="showCollapsedProLock"
          :class="[
            isActive && !item.locked
              ? 'bg-gradient-to-r from-zp/10 to-zp/10'
              : 'transition-colors duration-200 group-hover:bg-zf-hover',
            'absolute -bottom-0.5 -right-1 flex h-3 w-3 items-center justify-center rounded-zf-sm bg-surface text-zf-pro-locked',
          ]"
          aria-hidden="true"
        >
          <i-heroicons-lock-closed-solid class="h-2.5 w-2.5" />
        </span>
        <el-tooltip
          v-if="item.warning && isCollapsed && !mobile"
          placement="right"
          :disabled="!item.warningTooltip"
          :show-after="300"
        >
          <template #content>
            <div class="max-w-xs whitespace-pre-line text-xs leading-relaxed">
              {{ item.warningTooltip }}
            </div>
          </template>
          <span class="absolute right-0 top-0 flex h-2 w-2 -translate-y-1/4 translate-x-1/4">
            <span
              class="absolute inline-flex h-full w-full rounded-full bg-warning opacity-75 motion-safe:animate-ping"
            ></span>
            <span class="relative inline-flex h-2 w-2 rounded-full bg-warning"></span>
          </span>
        </el-tooltip>
      </div>
      <span
        v-if="!isCollapsed || mobile"
        class="truncate opacity-100 transition-opacity duration-300"
      >
        {{ item.name }}
      </span>
      <span
        v-if="item.badgeText && (!isCollapsed || mobile)"
        class="ml-auto inline-flex shrink-0 items-center rounded-zf-sm border px-1.5 py-0.5 text-3xs font-medium leading-none"
        :class="item.badgeTone === 'danger' ? 'zf-tone--danger' : 'zf-tone--warning'"
      >
        {{ item.badgeText }}
      </span>
      <span
        v-else-if="showLicenseInactiveBadge"
        class="ml-1 inline-flex shrink-0 items-center rounded-zf-sm px-1.5 py-0.5 text-3xs font-medium leading-none text-zf-pro-locked ring-1 ring-inset ring-zf-pro-locked-ring"
      >
        未激活
      </span>
      <ProBadge
        v-else-if="item.pro && (!isCollapsed || mobile)"
        :tier="item.proTier"
        :locked="item.locked"
      />
      <el-tooltip
        v-if="item.warning && !item.badgeText && (!isCollapsed || mobile)"
        placement="right"
        :disabled="!item.warningTooltip"
        :show-after="300"
      >
        <template #content>
          <div class="max-w-xs whitespace-pre-line text-xs leading-relaxed">
            {{ item.warningTooltip }}
          </div>
        </template>
        <span class="relative ml-auto flex h-2 w-2 shrink-0">
          <span
            class="absolute inline-flex h-full w-full rounded-full bg-warning opacity-75 motion-safe:animate-ping"
          ></span>
          <span class="relative inline-flex h-2 w-2 rounded-full bg-warning"></span>
        </span>
      </el-tooltip>
    </router-link>
  </li>
</template>

<script setup lang="ts">
import ProBadge from '~/components/admin/shared/ProBadge.vue'
import useEdition from '~/composables/useEdition'
import type { PropType } from 'vue'
import type { AdminSidebarMenuItemData } from '~/types/admin-menu'

const props = defineProps({
  item: {
    type: Object as PropType<AdminSidebarMenuItemData>,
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

const route = useRoute()

const isActive = computed(
  () =>
    props.item.href === route.path ||
    props.item.activePaths?.some((path) => route.path === path || route.path.startsWith(`${path}/`))
)

const { proAuthorized, maxAuthorized } = useEdition()
const isLicenseBadge = computed(() => props.item.badgeMode === 'license')
const showLicenseInactiveBadge = computed(
  () => isLicenseBadge.value && !proAuthorized.value && (!props.isCollapsed || props.mobile)
)
const showCollapsedProLock = computed(() => {
  if (isLicenseBadge.value || !props.item.pro || !props.isCollapsed || props.mobile) return false
  if (props.item.locked !== undefined) return props.item.locked
  return props.item.proTier === 'max' ? !maxAuthorized.value : !proAuthorized.value
})
</script>
