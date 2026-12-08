import { getDeviceCodeReq, getDeviceCodeStatusReq } from '~/api/tools/tools-baidu-netdisk'

interface BaiduQrCodeStatus {
  status: string
  msg?: string
  accessToken?: string
  refreshToken?: string
  /** 过期时间戳，单位为秒。 */
  expiredAt?: number
}

export default function useBaiduNetdiskUtil() {
  const qrCode = ref('')
  const userCode = ref('')
  const verificationUrl = ref('')
  const qrCodeStatus = ref<BaiduQrCodeStatus>({ status: '' })

  let pollTimer: ReturnType<typeof setTimeout> | null = null
  let pollDeadline = 0

  const stopPolling = () => {
    if (pollTimer) {
      clearTimeout(pollTimer)
      pollTimer = null
    }
  }

  const schedulePoll = (
    appKey: string,
    secretKey: string,
    deviceCode: string,
    interval: number,
    proxyId?: number
  ) => {
    if (Date.now() >= pollDeadline) {
      qrCodeStatus.value = { status: 'error', msg: '二维码已过期，请重新点击获取' }
      return
    }
    pollTimer = setTimeout(
      () => pollStatus(appKey, secretKey, deviceCode, interval, proxyId),
      interval * 1000
    )
  }

  const pollStatus = (
    appKey: string,
    secretKey: string,
    deviceCode: string,
    interval: number,
    proxyId?: number
  ) => {
    getDeviceCodeStatusReq({ appKey, secretKey, deviceCode, proxyId })
      .then((res: any) => {
        const data = res.data
        if (data.status === 'success') {
          qrCodeStatus.value = {
            status: 'success',
            msg: '授权成功，已自动填充访问令牌与刷新令牌',
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            expiredAt: data.expiredAt,
          }
        } else if (data.status === 'error') {
          qrCodeStatus.value = { status: 'error', msg: data.msg || '授权失败，请重新获取二维码' }
        } else {
          schedulePoll(appKey, secretKey, deviceCode, interval, proxyId)
        }
      })
      .catch(() => {
        // 网络抖动等临时失败不中断流程, 继续轮询直至设备码过期
        schedulePoll(appKey, secretKey, deviceCode, interval, proxyId)
      })
  }

  const generateQrCode = (appKey: string, secretKey: string, proxyId?: number) => {
    if (!appKey || !secretKey) {
      qrCodeStatus.value = { status: 'error', msg: '请先填写 AppKey 和 SecretKey' }
      return
    }
    stopPolling()
    qrCode.value = ''

    getDeviceCodeReq({ appKey, proxyId }).then((res: any) => {
      const data = res.data
      qrCode.value = data.qrcodeUrl
      userCode.value = data.userCode
      verificationUrl.value = data.verificationUrl
      pollDeadline = Date.now() + (data.expiresIn || 300) * 1000
      qrCodeStatus.value = { status: 'waiting', msg: '请使用百度网盘 App 扫码并同意授权' }
      const interval = Math.max(data.interval || 5, 5)
      schedulePoll(appKey, secretKey, data.deviceCode, interval, proxyId)
    })
  }

  onScopeDispose(stopPolling)

  return {
    generateQrCode,
    qrCode,
    userCode,
    verificationUrl,
    qrCodeStatus,
  }
}
