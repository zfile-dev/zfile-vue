<template>
  <UpdatePwd v-if="mounted.updatePwd" ref="updatePwdDialogRef" />
  <EmailManagementDialog v-if="mounted.email" ref="emailManagementDialogRef" />
  <PasskeyManagementDialog
    v-if="mounted.passkey"
    ref="passkeyManagementDialogRef"
    :enabled="passkeyEnabled"
  />
  <SsoAccountManagementDialog v-if="mounted.sso" ref="ssoAccountManagementDialogRef" />
  <TwoFAManagementDialog v-if="mounted.twoFactor" ref="twoFactorManagementDialogRef" />
  <MyLinkDialog
    v-if="shareMounted"
    v-model:visible="myShareDialogVisible"
    kind="share"
    :storage-list="storageList"
    :active-storage-key="activeStorageKey"
  />
  <MyLinkDialog
    v-if="linkMounted"
    v-model:visible="myShortLinkDialogVisible"
    kind="shortLink"
    :storage-list="storageList"
    :active-storage-key="activeStorageKey"
  />
  <MyLinkDialog v-if="favoriteMounted" v-model:visible="myFavoriteDialogVisible" kind="favorite" />
</template>

<script setup lang="ts">
import useLazyMount from '~/composables/useLazyMount'
import type { Ref } from 'vue'
import { until } from '@vueuse/core'

const UpdatePwd = defineAsyncComponent(() => import('~/components/user/UpdatePwd.vue'))
const EmailManagementDialog = defineAsyncComponent(
  () => import('~/components/user/EmailManagementDialog.vue')
)
const PasskeyManagementDialog = defineAsyncComponent(
  () => import('~/components/user/PasskeyManagementDialog.vue')
)
const SsoAccountManagementDialog = defineAsyncComponent(
  () => import('~/components/user/SsoAccountManagementDialog.vue')
)
const TwoFAManagementDialog = defineAsyncComponent(
  () => import('~/components/user/TwoFAManagementDialog.vue')
)

defineProps<{
  passkeyEnabled: boolean
  storageList: Array<{ key: string; name: string }>
  activeStorageKey: string
}>()

const MyLinkDialog = defineAsyncComponent(
  () => import('~/components/common/dialog/MyLinkDialog.vue')
)

interface OpenDialogExpose {
  openDialog: () => void
}

const updatePwdDialogRef = ref<OpenDialogExpose>()
const emailManagementDialogRef = ref<OpenDialogExpose>()
const passkeyManagementDialogRef = ref<OpenDialogExpose>()
const ssoAccountManagementDialogRef = ref<OpenDialogExpose>()
const twoFactorManagementDialogRef = ref<OpenDialogExpose>()
const myShareDialogVisible = ref(false)
const myShortLinkDialogVisible = ref(false)
const myFavoriteDialogVisible = ref(false)

const shareMounted = useLazyMount(myShareDialogVisible)
const linkMounted = useLazyMount(myShortLinkDialogVisible)
const favoriteMounted = useLazyMount(myFavoriteDialogVisible)

const mounted = reactive({
  updatePwd: false,
  email: false,
  passkey: false,
  sso: false,
  twoFactor: false,
})

const openLazyDialog = async (
  key: keyof typeof mounted,
  dialogRef: Ref<OpenDialogExpose | undefined>
) => {
  mounted[key] = true
  const dialog = await until(dialogRef).toBeTruthy({ timeout: 15000 })
  dialog?.openDialog()
}

const openUpdatePwdDialog = () => openLazyDialog('updatePwd', updatePwdDialogRef)
const openEmailManagementDialog = () => openLazyDialog('email', emailManagementDialogRef)
const openPasskeyManagementDialog = () => openLazyDialog('passkey', passkeyManagementDialogRef)
const openSsoAccountManagementDialog = () => openLazyDialog('sso', ssoAccountManagementDialogRef)
const openTwoFactorManagementDialog = () =>
  openLazyDialog('twoFactor', twoFactorManagementDialogRef)
const openMyShare = () => {
  myShareDialogVisible.value = true
}
const openMyShortLink = () => {
  myShortLinkDialogVisible.value = true
}
const openMyFavorite = () => {
  myFavoriteDialogVisible.value = true
}

defineExpose({
  openEmailManagementDialog,
  openMyFavorite,
  openMyShare,
  openMyShortLink,
  openPasskeyManagementDialog,
  openSsoAccountManagementDialog,
  openTwoFactorManagementDialog,
  openUpdatePwdDialog,
})
</script>
