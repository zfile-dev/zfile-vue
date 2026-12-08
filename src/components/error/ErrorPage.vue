<script setup lang="ts">
type ErrorStatusCode = '401' | '403' | '404' | '500'

const errorConfigMap = {
  '401': {
    defaultMessage: '无权访问',
    cover: new URL('../../assets/icons/401.svg', import.meta.url).href,
    alt: 'unauthorized',
  },
  '403': {
    defaultMessage: '无权访问或资源已失效',
    cover: new URL('../../assets/icons/403.svg', import.meta.url).href,
    alt: 'forbidden',
  },
  '404': {
    defaultMessage: '页面不存在',
    cover: new URL('../../assets/icons/404.svg', import.meta.url).href,
    alt: 'page not found',
  },
  '500': {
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
  if (queryCode && errorConfigMap[queryCode]) {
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
      <div ref="codeRef" class="zf-error__code">{{ code }}</div>
      <div class="zf-error__content">{{ message }}</div>
      <el-button type="primary" size="large" class="zf-error__btn" @click="back"
        >返回首页</el-button
      >
    </div>

    <img
      :src="currentConfig.cover"
      class="zf-error__cover [color-scheme:light] dark:[color-scheme:dark] max-sm:mx-4"
      :alt="currentConfig.alt"
    />
  </div>
</template>
