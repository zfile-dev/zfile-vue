<template>
  <div class="zf-file-index__body h-full" data-file-surface>
    <ShareInvalidPanel
      v-if="state.error && !state.error.editCode"
      :error="state.error"
      :share-key="normalizedShareKey"
      @action="resetToIdle"
    />
    <ShareAccessPanel
      v-else
      v-model:code="state.shareKeyInput"
      v-model:password-input="state.passwordInput"
      :needs-password="needsPassword"
      :busy="busy"
      :submit-label="submitLabel"
      :error="state.error"
      @submit="handleSubmit"
    />
  </div>
</template>

<script setup lang="ts">
import ShareAccessPanel from '~/components/auth/ShareAccessPanel.vue'
import ShareInvalidPanel from '~/components/share/ShareInvalidPanel.vue'
import { normalizeShareKey } from '~/utils/share-key'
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

const state = reactive({
  shareKeyInput: normalizeRouteValue(route.query.code, ''),
  passwordInput: '',
  viewState: 'idle' as ViewState,
  pendingKind: 'none' as PendingKind,
  error: null as ShareAccessError | null,
  inputVersion: 0,
})

const probeCache = ref<ProbeCache | null>(null)

const normalizedShareKey = computed(() => normalizeShareKey(state.shareKeyInput))
const needsPassword = computed(() => state.viewState === 'needPassword')
const busy = computed(() => state.pendingKind !== 'none')

const submitLabel = computed(() => {
  if (busy.value) return state.pendingKind === 'probing' ? '查找中…' : '验证中…'
  if (needsPassword.value) return '查看文件'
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
  if (busy.value) return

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
}
</script>

<route lang="yaml">
meta:
  layout: file
  guestScene: share
</route>
