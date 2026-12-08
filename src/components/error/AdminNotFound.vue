<script setup lang="ts">
const cover = new URL('../../assets/icons/404.svg', import.meta.url).href

const route = useRoute()
const router = useRouter()

const failedPath = computed(() => route.fullPath)

const goHome = () => router.push('/admin')
const goMyAccount = () => router.push('/admin/my-account')
</script>

<template>
  <div class="admin-not-found">
    <img
      :src="cover"
      class="admin-not-found__cover [color-scheme:light] dark:[color-scheme:dark]"
      alt="page not found"
    />

    <div class="admin-not-found__body">
      <h1 class="admin-not-found__title">后台页面不存在</h1>

      <p class="admin-not-found__desc">
        访问的
        <code class="admin-not-found__path select-all">{{ failedPath }}</code>
        不存在，可能已随版本更新调整。
      </p>

      <div class="admin-not-found__actions">
        <el-button type="primary" class="admin-not-found__primary" @click="goHome"
          >返回后台首页</el-button
        >

        <button type="button" class="admin-not-found__link" @click="goMyAccount">
          前往个人账户设置
          <i-heroicons-arrow-right class="admin-not-found__link-icon" />
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.admin-not-found {
  @apply flex h-full flex-col items-center justify-center px-6 py-8 text-center sm:h-auto;
}

.admin-not-found__cover {
  @apply mb-5 w-40 select-none sm:w-44;
}

.admin-not-found__body {
  @apply flex max-w-md flex-col items-center;
}

.admin-not-found__title {
  @apply text-2xl font-semibold text-primary;
}

.admin-not-found__desc {
  @apply mt-2 text-sm leading-relaxed text-regular;
}

.admin-not-found__path {
  @apply mx-1 inline-block rounded-zf-sm bg-zf-tile px-1.5 py-0.5 font-mono text-xs text-zp;
}

.admin-not-found__actions {
  @apply mt-6 flex flex-col items-center gap-3;
}

.admin-not-found__link {
  @apply inline-flex items-center gap-1 text-sm font-medium text-zp transition-opacity duration-300 ease-in-out;

  &:hover {
    @apply opacity-80;
  }
}

.admin-not-found__link-icon {
  @apply h-4 w-4;
}
</style>
