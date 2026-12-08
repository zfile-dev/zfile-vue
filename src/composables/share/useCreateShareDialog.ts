import { copyToClipboard, formatLocalDateTime } from '~/utils'
import { createShareLinkReq } from '~/api/home/share'
import useQrCodeBackground from '~/composables/useQrCodeBackground'

import useStorageConfigStore from '~/stores/storage-config'
import { buildAllQrCodeStyles } from '~/utils/qrCodeStyleRenderer'
import { createBrowseOnlySharePermission } from '~/utils/share-permission'
import type { SharePermission } from '~/types/share'
import type { InputInstance } from 'element-plus'
import type CreateShareConfigForm from '~/components/file/create-share/CreateShareConfigForm.vue'

export function useCreateShareDialog() {
  const toast = useToast()

  const storageConfigStore = useStorageConfigStore()

  const createEmptyShareContext = () => ({
    storageKey: '',
    sharePath: '/',
    shareEntries: [] as any[],
  })

  const createEmptyShareForm = () => ({
    shareKey: null as string | null,
    password: '',
    expireOption: -1 as number,
    expireDate: null as Date | null,
    ignoreFolderPassword: false,
    permission: createBrowseOnlySharePermission(),
  })

  const resolveCreatorSharePermission = (): SharePermission => {
    const permission = storageConfigStore.userPermission
    return {
      preview: !!permission.preview,
      download: !!permission.download,
      batchDownload: !!permission.batchDownload,
      packageDownload: !!permission.packageDownload,
    }
  }

  const shareContext = ref(createEmptyShareContext())
  const shareFiles = computed(() => shareContext.value.shareEntries || [])

  const dialogVisible = ref(false)
  const creating = ref(false)
  const currentStep = ref(1)
  const transitionDirection = ref('forward')

  const formRef = ref<InstanceType<typeof CreateShareConfigForm>>()
  const shareForm = ref(createEmptyShareForm())
  const shareKeyCustomizing = ref(false)
  const shareKeyInputRef = ref<InputInstance>()
  const passwordVisible = ref(false)

  const shareResult = ref<any>(null)
  const shareQrCodeData = ref<any>(null)
  const shareQrCodeReady = ref(false)
  const showPasswordInResult = ref(false)
  const qrIncludePassword = ref(false)

  const { backgroundImage, hasBackground } = useQrCodeBackground()

  const dialogTitle = computed(() => (currentStep.value === 1 ? '创建分享' : '分享已创建'))

  const urlBase = computed(() => window.location.origin.replace(/\/$/, ''))

  const transitionName = computed(() => {
    return transitionDirection.value === 'forward' ? 'slide-step-forward' : 'slide-step-backward'
  })

  const shareResultSummary = computed(() => {
    if (!shareFiles.value.length) return '分享链接已生成'
    if (shareFiles.value.length > 1) {
      return `已为 ${shareFiles.value.length} 个项目创建分享`
    }
    return `已为 ${shareFiles.value[0]?.name || '当前文件'} 创建分享`
  })

  const shareTargetSummary = computed(() => {
    const names = shareFiles.value.map((item) => item?.name || '未命名项目').filter(Boolean)

    if (!names.length) return '未命名项目'
    if (names.length === 1) return names[0]
    if (names.length === 2) return names.join('、')
    return `${names.slice(0, 2).join('、')} 等 ${names.length} 个项目`
  })

  const shareQrCodeFilename = computed(() => {
    return `share-${shareResult.value?.shareKey || 'link'}-qrcode.png`
  })

  const maskedPassword = computed(() => {
    const password = shareResult.value?.password || ''
    return password ? '•'.repeat(password.length) : '无密码'
  })

  const displayUrl = computed(() => {
    return shareResult.value?.shareUrlWithPassword || shareResult.value?.shareUrl || ''
  })

  const expirationChipText = computed(() => {
    const expireDate = shareForm.value.expireDate
    if (!expireDate) return '永久有效'
    return formatLocalDateTime(expireDate)
  })

  const COPY_FIELD_DEFS: Record<string, { getText: () => string; successMessage: string }> = {
    shareKey: {
      getText: () => shareResult.value?.shareKey || '',
      successMessage: '分享码已复制',
    },
    password: {
      getText: () => shareResult.value?.password || '',
      successMessage: '访问密码已复制',
    },
    shareUrl: {
      getText: () => shareResult.value?.shareUrl || '',
      successMessage: '分享链接已复制',
    },
  }

  const shareKeyModeOptions = [
    { label: '随机生成', value: 'auto' },
    { label: '自定义', value: 'custom' },
  ]

  const passwordModeOptions = [
    { label: '无密码', value: 'none' },
    { label: '随机生成', value: 'auto' },
    { label: '自定义', value: 'custom' },
  ]

  const passwordMode = ref('none')
  const passwordInputRef = ref<InputInstance>()

  // 排除易混淆字符 0 / O / 1 / l / I
  const SAFE_CHARS = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'

  const randomString = (length: number) => {
    const bytes = new Uint32Array(length)
    window.crypto.getRandomValues(bytes)
    let out = ''
    for (let i = 0; i < length; i++) {
      out += SAFE_CHARS[bytes[i] % SAFE_CHARS.length]
    }
    return out
  }

  const generateRandomShareKey = () => {
    if (!storageConfigStore.permission.customShareKey) {
      shareForm.value.shareKey = null
      formRef.value?.clearValidate('shareKey')
      return
    }
    shareForm.value.shareKey = randomString(6)
    formRef.value?.clearValidate('shareKey')
  }

  const generateRandomPassword = () => {
    shareForm.value.password = randomString(4)
  }

  const regenerateShareKey = () => {
    shareKeyCustomizing.value = false
    generateRandomShareKey()
  }

  const enableCustomKey = async () => {
    shareKeyCustomizing.value = true
    shareForm.value.shareKey = ''
    formRef.value?.clearValidate('shareKey')
    await nextTick()
    shareKeyInputRef.value?.focus()
  }

  const handleShareKeyInput = () => {
    if (!shareKeyCustomizing.value) {
      shareKeyCustomizing.value = true
    }
  }

  const handleShareKeyModeChange = (mode: string) => {
    if (mode === 'custom') {
      enableCustomKey()
    } else {
      regenerateShareKey()
    }
  }

  const regeneratePassword = () => {
    passwordMode.value = 'auto'
    passwordVisible.value = true
    generateRandomPassword()
    formRef.value?.clearValidate('password')
  }

  const handlePasswordInput = (value: string) => {
    const startsCustomInput = passwordMode.value !== 'custom'
    if (startsCustomInput) {
      passwordMode.value = 'custom'
    }
    if (startsCustomInput || !value) {
      passwordVisible.value = false
    }
  }

  const togglePasswordInputVisibility = () => {
    passwordVisible.value = !passwordVisible.value
  }

  const handlePasswordModeChange = async (mode: string) => {
    passwordMode.value = mode
    if (mode === 'none') {
      shareForm.value.password = ''
      passwordVisible.value = false
      formRef.value?.clearValidate('password')
    } else if (mode === 'auto') {
      passwordVisible.value = true
      generateRandomPassword()
      formRef.value?.clearValidate('password')
    } else {
      shareForm.value.password = ''
      passwordVisible.value = false
      formRef.value?.clearValidate('password')
      await nextTick()
      passwordInputRef.value?.focus()
    }
  }

  const rules = {
    shareKey: [
      {
        required: true,
        message: '请输入分享码',
        trigger: ['change', 'blur'],
      },
      {
        pattern: /^[a-zA-Z0-9_-]{3,8}$/,
        message: '只能包含字母、数字、下划线和短横线，长度为 3-8 位',
        trigger: ['change', 'blur'],
      },
    ],
    password: [
      {
        min: 4,
        max: 20,
        message: '密码长度在 4 到 20 个字符',
        trigger: ['change', 'blur'],
      },
    ],
    expireDate: [
      {
        validator: (_rule: unknown, value: Date | null, callback: (error?: Error) => void) => {
          if (shareForm.value.expireOption !== -2) {
            callback()
            return
          }

          const timestamp = value ? new Date(value).getTime() : Number.NaN
          if (!value || Number.isNaN(timestamp)) {
            callback(new Error('请选择有效期'))
          } else if (timestamp <= Date.now()) {
            callback(new Error('有效期必须晚于当前时间'))
          } else {
            callback()
          }
        },
        trigger: ['change', 'blur'],
      },
    ],
  }

  const buildShareUrl = (shareKey: string) => {
    const baseUrl = window.location.origin.replace(/\/$/, '')
    return `${baseUrl}/share/${encodeURIComponent(shareKey)}`
  }

  const resetShareResult = () => {
    shareResult.value = null
    shareQrCodeData.value = null
    shareQrCodeReady.value = false
    showPasswordInResult.value = false
    qrIncludePassword.value = false
  }

  const copyText = async (text: string, successMessage: string) => {
    if (!text) return false
    return copyToClipboard(text, successMessage)
  }

  const copyField = (key: string) => {
    const def = COPY_FIELD_DEFS[key]
    if (!def) return
    const text = def.getText()
    if (!text) return
    return copyText(text, def.successMessage)
  }

  const togglePasswordVisibility = () => {
    showPasswordInResult.value = !showPasswordInResult.value
  }

  const handleCopyShareSummary = () => {
    const summary = [
      `分享对象：${shareTargetSummary.value}`,
      `分享码：${shareResult.value?.shareKey || ''}`,
      `访问密码：${shareResult.value?.password || '无密码'}`,
      `分享链接：${shareResult.value?.shareUrl || ''}`,
    ].join('\n')
    return copyText(summary, '分享信息已复制')
  }

  const buildShareQr = async (shareUrl: string) => {
    shareQrCodeReady.value = false
    shareQrCodeData.value = null
    if (!shareUrl) return

    try {
      const options = {
        text: shareUrl,
        correctLevel: 2,
        isSpace: false,
      }
      const data = await buildAllQrCodeStyles(
        options,
        hasBackground.value ? backgroundImage.value : ''
      )
      shareQrCodeData.value = data
      shareQrCodeReady.value = true
    } catch (error) {
      console.error('[CreateShareDialog] 分享二维码生成失败', error)
      toast.error('二维码生成失败，请重试')
    }
  }

  const formatShareExpireLabel = (minutes: number) => {
    if (minutes === -1) return '永久有效'
    if (minutes === -2) return '自定义'
    if (minutes % 1440 === 0) return `${minutes / 1440} 天后过期`
    if (minutes % 60 === 0) return `${minutes / 60} 小时后过期`
    return `${minutes} 分钟后过期`
  }

  const shareExpireOptionList = computed(() => {
    const options = storageConfigStore.globalConfig?.shareExpireOptions
    const list = Array.isArray(options) && options.length ? options : [-1]
    return list.map((minutes: number) => ({
      value: minutes,
      label: formatShareExpireLabel(minutes),
    }))
  })

  const handleExpirationChange = (value: number) => {
    if (value === -1) {
      shareForm.value.expireDate = null
    } else if (value === -2) {
      const currentTimestamp = shareForm.value.expireDate
        ? new Date(shareForm.value.expireDate).getTime()
        : Number.NaN
      if (Number.isNaN(currentTimestamp) || currentTimestamp <= Date.now()) {
        const date = new Date()
        date.setDate(date.getDate() + 7)
        date.setSeconds(0, 0)
        shareForm.value.expireDate = date
      }
    } else {
      const date = new Date()
      date.setMinutes(date.getMinutes() + value)
      shareForm.value.expireDate = date
    }
    nextTick(() => formRef.value?.validateField('expireDate'))
  }

  watch(
    () => [
      shareForm.value.shareKey,
      shareForm.value.password,
      shareForm.value.expireOption,
      shareForm.value.expireDate ? new Date(shareForm.value.expireDate).getTime() : null,
    ],
    () => {
      if (!shareResult.value) return
      resetShareResult()
      toast.info('分享配置已变更，请重新创建分享；旧链接仍然有效')
    }
  )

  const currentQrUrl = () => {
    if (!shareResult.value) return ''
    if (qrIncludePassword.value && shareResult.value.shareUrlWithPassword) {
      return shareResult.value.shareUrlWithPassword
    }
    return shareResult.value.shareUrl || ''
  }

  watch(backgroundImage, async () => {
    if (!dialogVisible.value || currentStep.value !== 2 || !shareResult.value?.shareUrl) return
    await buildShareQr(currentQrUrl())
  })

  watch(qrIncludePassword, async () => {
    if (!dialogVisible.value || currentStep.value !== 2 || !shareResult.value?.shareUrl) return
    await buildShareQr(currentQrUrl())
  })

  const createShare = () => {
    if (!storageConfigStore.permission.createShareLink) {
      toast.warning('没有创建分享链接的权限')
      return
    }

    if (!shareFiles.value.length) {
      toast.warning('当前没有可分享的文件或文件夹')
      return
    }

    const entries = shareFiles.value.map((item) => ({
      name: item.name,
      type: item.type === 'FOLDER' ? ('FOLDER' as const) : ('FILE' as const),
    }))
    const isMulti = entries.length > 1
    const singleType = !isMulti ? entries[0]?.type || 'FILE' : null

    formRef.value?.validate(async (valid: boolean) => {
      if (!valid) return
      if (!storageConfigStore.permission.createShareLink) {
        toast.warning('没有创建分享链接的权限')
        return
      }

      const ignoreFolderPassword = Boolean(
        storageConfigStore.permission.ignoreShareFolderPassword &&
        shareForm.value.ignoreFolderPassword
      )
      const params = {
        storageKey: shareContext.value.storageKey,
        sharePath: shareContext.value.sharePath,
        shareEntries: entries,
        shareType: isMulti ? 'MULTIPLE' : singleType === 'FOLDER' ? 'FOLDER' : 'FILE',
        password: shareForm.value.password || null,
        expireDate: shareForm.value.expireDate
          ? formatLocalDateTime(shareForm.value.expireDate)
          : null,
        shareKey: storageConfigStore.permission.customShareKey
          ? shareForm.value.shareKey || null
          : null,
        ignoreFolderPassword,
        permission: { ...shareForm.value.permission },
      }

      creating.value = true
      try {
        const res = await createShareLinkReq(params)
        const shareUrl = buildShareUrl(res.data.shareKey)
        const password = shareForm.value.password || ''
        shareForm.value.ignoreFolderPassword = ignoreFolderPassword

        shareResult.value = {
          ...res.data,
          password,
          shareUrl,
          shareUrlWithPassword: password ? `${shareUrl}?pwd=${encodeURIComponent(password)}` : '',
        }

        transitionDirection.value = 'forward'
        currentStep.value = 2
        toast.success('分享链接已创建')
        await buildShareQr(shareUrl)
      } finally {
        creating.value = false
      }
    })
  }

  const openShareUrl = () => {
    const url = displayUrl.value
    if (!url) return
    window.open(url, '_blank')
  }

  const backToConfig = () => {
    transitionDirection.value = 'backward'
    currentStep.value = 1
    const previousShareKey = shareResult.value?.shareKey
    resetShareResult()
    if (!shareKeyCustomizing.value) {
      generateRandomShareKey()
    } else if (previousShareKey && shareForm.value.shareKey === previousShareKey) {
      toast.info('原分享码已被使用，请修改后再创建')
    }
  }

  const resetForm = () => {
    resetShareResult()
    shareForm.value = createEmptyShareForm()
    shareKeyCustomizing.value = false
    passwordMode.value = 'none'
    passwordVisible.value = false
    currentStep.value = 1
    transitionDirection.value = 'forward'
    shareContext.value = createEmptyShareContext()
    formRef.value?.resetFields()
    generateRandomShareKey()
    dialogVisible.value = false
  }

  const openDialog = (context: any) => {
    if (!storageConfigStore.permission.createShareLink) {
      toast.warning('没有创建分享链接的权限')
      return
    }

    const shareEntries = Array.isArray(context?.shareEntries)
      ? context.shareEntries.map((item: any) => ({
          name: item.name,
          type: item.type === 'FOLDER' ? 'FOLDER' : 'FILE',
        }))
      : []

    if (!shareEntries.length) {
      toast.warning('请先选择要分享的文件或文件夹')
      return
    }

    resetForm()
    shareContext.value = {
      storageKey: context?.storageKey || '',
      sharePath: context?.sharePath || '/',
      shareEntries,
    }
    shareForm.value.ignoreFolderPassword = !!storageConfigStore.permission.ignoreShareFolderPassword
    shareForm.value.permission = resolveCreatorSharePermission()

    const optionValues = shareExpireOptionList.value.map((item) => item.value)
    const configuredDefault = storageConfigStore.globalConfig?.shareExpireDefault
    const defaultOption =
      configuredDefault != null && optionValues.includes(configuredDefault)
        ? configuredDefault
        : optionValues[0]
    shareForm.value.expireOption = defaultOption
    handleExpirationChange(defaultOption)

    dialogVisible.value = true
  }

  const closeDialog = () => {
    dialogVisible.value = false
  }

  return {
    storageConfigStore,
    shareContext,
    shareFiles,
    dialogVisible,
    creating,
    currentStep,
    transitionDirection,
    formRef,
    shareForm,
    shareKeyCustomizing,
    shareKeyInputRef,
    passwordVisible,
    shareResult,
    shareQrCodeData,
    shareQrCodeReady,
    showPasswordInResult,
    qrIncludePassword,
    backgroundImage,
    hasBackground,
    dialogTitle,
    urlBase,
    transitionName,
    shareResultSummary,
    shareTargetSummary,
    shareQrCodeFilename,
    maskedPassword,
    displayUrl,
    expirationChipText,
    shareKeyModeOptions,
    passwordModeOptions,
    passwordMode,
    passwordInputRef,
    generateRandomShareKey,
    generateRandomPassword,
    regenerateShareKey,
    enableCustomKey,
    handleShareKeyInput,
    handleShareKeyModeChange,
    regeneratePassword,
    handlePasswordInput,
    togglePasswordInputVisibility,
    handlePasswordModeChange,
    rules,
    buildShareUrl,
    resetShareResult,
    copyText,
    copyField,
    togglePasswordVisibility,
    handleCopyShareSummary,
    buildShareQr,
    handleExpirationChange,
    shareExpireOptionList,
    formatShareExpireLabel,
    currentQrUrl,
    createShare,
    openShareUrl,
    backToConfig,
    resetForm,
    openDialog,
    closeDialog,
  }
}
