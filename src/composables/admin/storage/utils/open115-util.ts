import { authDeviceCodeReq, getStatusReq } from '~/api/tools/tools-115'
import { loadQrCodeRenderers } from '~/utils/qrCodeStyleRenderer'
import { svgToDataUri } from '~/utils/svg-data-uri'
import type { Open115QrCodeStatus } from '~/types/tools'

export default function useOpen115Util() {
  const qrCode = ref('')
  const qrCodeStatus = ref<Open115QrCodeStatus>({
    status: '',
    errorMessage: '',
    accessToken: '',
    refreshToken: '',
  })

  const generateQrCode = (appId: string, proxyId?: number) => {
    Promise.all([authDeviceCodeReq({ appId: appId, proxyId }), loadQrCodeRenderers()]).then(
      ([res, { encodeData, rendererRect }]) => {
        getQrCodeStatus(res.data, proxyId)

        qrCodeStatus.value.status = 'waiting'

        qrCode.value = svgToDataUri(
          rendererRect(
            encodeData({
              text: res.data.qrcode,
              correctLevel: 2,
              isSpace: false,
            })
          )
        )
      }
    )
  }

  const getQrCodeStatus = (data: Record<string, unknown>, proxyId?: number) => {
    // 轮询的 data 是后端返回的设备码响应体, 需额外携带 proxyId 让状态查询也走同一代理
    getStatusReq({ ...data, proxyId }).then((res) => {
      qrCodeStatus.value = res.data
      if (qrCodeStatus.value.status === 'scanning' || qrCodeStatus.value.status === 'waiting') {
        getQrCodeStatus(data, proxyId)
      }
    })
  }

  return {
    generateQrCode,
    qrCode,
    qrCodeStatus,
  }
}
