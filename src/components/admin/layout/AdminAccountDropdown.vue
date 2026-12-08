<template>
  <el-dropdown trigger="click" placement="bottom-end" @command="handleCommand">
    <button
      type="button"
      aria-label="用户菜单"
      class="flex cursor-pointer items-center gap-2 rounded-zf-md border-0 bg-transparent p-1.5 text-left transition-colors hover:bg-zf-hover"
    >
      <div
        class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zp/10 text-xs font-medium text-zp"
      >
        {{ avatarText }}
      </div>
      <span class="hidden max-w-[100px] truncate text-sm font-medium text-primary lg:block">
        {{ nickname || username }}
      </span>
      <i-heroicons-chevron-down class="hidden h-3.5 w-3.5 text-placeholder lg:block" />
    </button>

    <template #dropdown>
      <el-dropdown-menu>
        <div class="border-b border-border-light lg:hidden">
          <div class="flex items-start px-3 py-2">
            <span class="invisible mr-2 mt-0.5 h-4 w-4 shrink-0" aria-hidden="true"></span>
            <div class="min-w-0">
              <div class="text-sm font-medium text-primary">{{ nickname || username }}</div>
              <div class="text-xs text-placeholder">{{ username }}</div>
            </div>
          </div>
        </div>
        <el-dropdown-item class="lg:hidden" command="system-diagnostic">
          <i-heroicons-wrench-screwdriver class="mr-2 h-4 w-4" />
          系统诊断
        </el-dropdown-item>
        <el-dropdown-item command="profile">
          <i-heroicons-user-circle class="mr-2 h-4 w-4" />
          个人信息
        </el-dropdown-item>
        <el-dropdown-item command="download-system-logs" :disabled="downloadSystemLogLoading">
          <span
            class="relative mr-2 flex h-4 w-4 shrink-0 items-center justify-center"
            aria-hidden="true"
          >
            <i-heroicons-document-text class="h-4 w-4" />
            <i-heroicons-arrow-down-tray
              class="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-surface text-primary"
            />
          </span>
          下载系统日志
        </el-dropdown-item>
        <el-dropdown-item divided command="docs">
          <i-heroicons-book-open class="mr-2 h-4 w-4" aria-hidden="true" />
          官方文档
          <i-heroicons-arrow-top-right-on-square
            class="ml-1.5 h-3.5 w-3.5 text-placeholder"
            aria-hidden="true"
          />
        </el-dropdown-item>
        <el-dropdown-item command="github">
          <i-mdi-github class="mr-2 h-4 w-4" aria-hidden="true" />
          GitHub
          <i-heroicons-arrow-top-right-on-square
            class="ml-1.5 h-3.5 w-3.5 text-placeholder"
            aria-hidden="true"
          />
        </el-dropdown-item>
        <el-dropdown-item divided command="logout">
          <i-heroicons-power class="mr-2 h-4 w-4 text-danger" />
          <span class="text-danger">退出登录</span>
        </el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
</template>

<script setup lang="ts">
import { openPage } from '~/utils'

const props = defineProps<{
  username: string
  nickname?: string
  downloadSystemLogLoading?: boolean
}>()

const emit = defineEmits<{
  'system-diagnostic': []
  'download-system-logs': []
  logout: []
}>()

const router = useRouter()

const avatarText = computed(() => {
  const name = props.nickname || props.username || ''
  return name.charAt(0).toUpperCase()
})

const handleCommand = (command: string) => {
  if (command === 'profile') {
    router.push('/admin/my-account')
  } else if (command === 'system-diagnostic') {
    emit('system-diagnostic')
  } else if (command === 'download-system-logs') {
    emit('download-system-logs')
  } else if (command === 'docs') {
    openPage('https://docs.zfile.vip')
  } else if (command === 'github') {
    openPage('https://github.com/zfile-dev/zfile')
  } else if (command === 'logout') {
    emit('logout')
  }
}
</script>
