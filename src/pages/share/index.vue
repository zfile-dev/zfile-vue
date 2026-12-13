<template>
  <div class="zf-file-index__body h-full" data-file-surface>
    <ShareHeroShell>
      <ShareInvalidPanel
        v-if="state.error && !state.error.editCode"
        :error="state.error"
        :share-key="normalizedShareKey"
        @action="resetToIdle"
      />

      <ShareAccessPanel
        v-else
        :title="state.viewState === 'needPassword' ? '访问受限' : '输入分享码'"
        :description="state.viewState === 'needPassword' ? '此分享受密码保护，请输入访问密码' : ''"
        :submit-text="submitLabel"
        :loading="state.pendingKind !== 'none'"
        @submit="handleSubmit"
      >
        <div>
          <label for="share-key-input" class="zf-field-label">分享码</label>
          <el-input
            id="share-key-input"
            ref="shareKeyInputRef"
            v-model="state.shareKeyInput"
            placeholder="请输入分享码，例如 ebcdaeee"
            size="large"
            :disabled="state.pendingKind !== 'none'"
            :aria-invalid="!!state.error"
            :aria-describedby="state.error ? 'share-code-error' : undefined"
            @keyup.enter="handleSubmit"
          />
          <p v-if="state.error" id="share-code-error" role="alert" class="mt-2 text-sm text-danger">
            {{ state.error.title }}。{{ state.error.description }}
          </p>
        </div>

        <transition name="el-zoom-in-top">
          <SharePasswordField
            v-if="state.viewState === 'needPassword'"
            ref="passwordInputRef"
            v-model="state.passwordInput"
            :disabled="state.pendingKind !== 'none'"
            @submit="handleSubmit"
          />
        </transition>
      </ShareAccessPanel>
    </ShareHeroShell>
  </div>
</template>

<script setup lang="ts">
import type { InputInstance } from 'element-plus'
import ShareHeroShell from '~/components/share/ShareHeroShell.vue'
import ShareInvalidPanel from '~/components/share/ShareInvalidPanel.vue'
import ShareAccessPanel from '~/components/auth/ShareAccessPanel.vue'
import SharePasswordField from '~/components/auth/SharePasswordField.vue'
import { getShareInfoReq, verifySharePasswordReq } from '~/api/home/share'
import {
  describeShareAccessError,
  type ShareAccessError,
} from '~/composables/share/shareAccessError'
import { normalizeRouteValue } from '~/utils/route-value'

const toast = useToast()

type ViewState = 'idle' | 'needPassword'
type PendingKind = 'none' | 'probing' | 'verifying'

interface ProbeCache {
  shareKey: string
  needPassword: boolean
}

interface ShareInfoResponse {
  data?: {
    needPassword?: boolean
    [key: string]: unknown
  }
}

interface VerifyResponse {
  data?: boolean
}

const router = useRouter()
const route = useRoute()

const shareKeyInputRef = ref<InputInstance>()
const passwordInputRef = ref<InstanceType<typeof SharePasswordField>>()

const state = reactive({
  shareKeyInput: normalizeRouteValue(route.query.code, ''),
  passwordInput: '',
  viewState: 'idle' as ViewState,
  pendingKind: 'none' as PendingKind,
  error: null as ShareAccessError | null,
  inputVersion: 0,
})

const probeCache = ref<ProbeCache | null>(null)

const normalizedShareKey = computed(() => {
  const raw = state.shareKeyInput.trim()
  const match = raw.match(/\/share\/([^/?#]+)/)
  if (match) {
    try {
      return decodeURIComponent(match[1])
    } catch {
      return match[1]
    }
  }
  return raw
})

const submitLabel = computed(() => {
  if (state.pendingKind !== 'none') return '验证中…'
  if (state.viewState === 'needPassword') return '查看文件'
  return '查找分享'
})

watch(
  () => state.shareKeyInput,
  (next, prev) => {
    if (next === prev) return
    state.inputVersion += 1
    probeCache.value = null
    state.passwordInput = ''
    state.error = null
    if (state.viewState !== 'idle') {
      state.viewState = 'idle'
    }
  }
)

onMounted(() => {
  nextTick(() => shareKeyInputRef.value?.focus())
})

const navigateToShare = async (shareKey: string, pwd?: string) => {
  await router.push({
    path: `/share/${encodeURIComponent(shareKey)}`,
    query: pwd ? { pwd } : undefined,
  })
}

const handleProbe = async (shareKey: string) => {
  const version = state.inputVersion
  state.pendingKind = 'probing'
  state.error = null

  try {
    const res = (await getShareInfoReq(shareKey)) as ShareInfoResponse
    if (version !== state.inputVersion) return

    const needPassword = !!res.data?.needPassword
    probeCache.value = {
      shareKey,
      needPassword,
    }

    if (!needPassword) {
      await navigateToShare(shareKey)
      return
    }

    state.viewState = 'needPassword'
    await nextTick()
    passwordInputRef.value?.focus()
  } catch (error) {
    if (version !== state.inputVersion) return
    probeCache.value = null
    state.error = describeShareAccessError(error)
    if (state.error.editCode) state.viewState = 'idle'
  } finally {
    if (version === state.inputVersion) {
      state.pendingKind = 'none'
    }
  }
}

const handleVerify = async (shareKey: string) => {
  const cache = probeCache.value
  if (!cache || cache.shareKey !== shareKey || !cache.needPassword) {
    await handleProbe(shareKey)
    return
  }

  if (!state.passwordInput.trim()) {
    toast.warning('请输入访问密码')
    return
  }

  const version = state.inputVersion
  state.pendingKind = 'verifying'

  try {
    const res = (await verifySharePasswordReq({
      shareKey,
      password: state.passwordInput,
    })) as VerifyResponse

    if (version !== state.inputVersion) return

    if (res.data === true) {
      await navigateToShare(shareKey, state.passwordInput)
      return
    }

    toast.error('密码错误，请重新输入')
  } catch (error) {
    if (version !== state.inputVersion) return

    probeCache.value = null
    state.error = describeShareAccessError(error)
    if (state.error.editCode) state.viewState = 'idle'
  } finally {
    if (version === state.inputVersion) {
      state.pendingKind = 'none'
    }
  }
}

const handleSubmit = async () => {
  const shareKey = normalizedShareKey.value
  if (!shareKey) {
    toast.warning('请输入分享码')
    return
  }

  if (state.pendingKind !== 'none') return

  const cache = probeCache.value
  if (cache?.shareKey === shareKey) {
    if (cache.needPassword) {
      await handleVerify(shareKey)
      return
    }
    await navigateToShare(shareKey)
    return
  }

  await handleProbe(shareKey)
}

const resetToIdle = () => {
  state.viewState = 'idle'
  if (!state.error?.editCode) state.shareKeyInput = ''
  state.error = null
  probeCache.value = null
  state.passwordInput = ''
  nextTick(() => shareKeyInputRef.value?.focus())
}
</script>

<route lang="yaml">
meta:
  layout: file
  guestScene: share
</route>
