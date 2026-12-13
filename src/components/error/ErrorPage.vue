<script setup lang="ts">
import useDarks from '~/composables/useDarks'

const { isDark } = useDarks()

type ErrorStatusCode = '401' | '403' | '404' | '500'

const errorConfigMap = {
  '401': {
    hint: '请确认登录状态，并检查当前账号的访问权限。',
    defaultMessage: '无权访问',
    cover: new URL('../../assets/icons/401.svg', import.meta.url).href,
    alt: 'unauthorized',
  },
  '403': {
    hint: '请核对访问链接，或联系分享者确认访问权限。',
    defaultMessage: '无权访问或资源已失效',
    cover: new URL('../../assets/icons/403.svg', import.meta.url).href,
    alt: 'forbidden',
  },
  '404': {
    hint: '请检查地址是否正确，或返回首页继续浏览。',
    defaultMessage: '页面不存在',
    cover: new URL('../../assets/icons/404.svg', import.meta.url).href,
    alt: 'page not found',
  },
  '500': {
    hint: '请稍后重试。若问题持续出现，请联系站点管理员。',
    defaultMessage: '访问异常',
    cover: new URL('../../assets/icons/500.svg', import.meta.url).href,
    alt: 'server error',
  },
} as const

const props = defineProps<{
  statusCode: ErrorStatusCode
}>()

const code = ref<ErrorStatusCode>(props.statusCode)
const message = ref('')

const currentConfig = computed(() => {
  return errorConfigMap[code.value]
})

onMounted(() => {
  const params = new URLSearchParams(window.location.search)
  const queryCode = params.get('code') as ErrorStatusCode | null
  if (queryCode && Object.hasOwn(errorConfigMap, queryCode)) {
    code.value = queryCode
  }

  message.value = params.get('message') || currentConfig.value.defaultMessage
})

const router = useRouter()
const back = () => router.push('/')
</script>

<template>
  <div class="zf-error__body">
    <div class="zf-error__desc">
      <div class="zf-error__code">{{ code }}</div>
      <h1 class="zf-error__content">{{ message }}</h1>
      <p class="mt-3 text-sm leading-6 text-secondary">{{ currentConfig.hint }}</p>
      <el-button type="primary" size="large" class="zf-error__btn" @click="back"
        >返回首页</el-button
      >
    </div>

    <img
      :src="currentConfig.cover"
      class="zf-error__cover"
      :style="{ colorScheme: isDark ? 'dark' : 'light' }"
      :alt="currentConfig.alt"
    />
  </div>
</template>
