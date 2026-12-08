import { getSessionConfigReq } from '~/api/home/user'

interface SessionConfigData {
  expireOptions: number[]
  expireDefault: number
}

interface SessionConfigResponse {
  data?: SessionConfigData
}

interface SessionOption {
  value: number
  label: string
}

export default function useSessionConfig() {
  const sessionConfig = ref<SessionConfigData>({
    expireOptions: [],
    expireDefault: 10080,
  })

  const formatSessionExpireLabel = (minutes: number) => {
    if (minutes === 0) return '仅本次'
    if (minutes === -1) return '永不过期'
    if (minutes % 1440 === 0) return `${minutes / 1440} 天`
    if (minutes % 60 === 0) return `${minutes / 60} 小时`
    return `${minutes} 分钟`
  }

  const sessionExpireOptions = computed<SessionOption[]>(() => {
    return (sessionConfig.value.expireOptions || []).map((minutes) => ({
      value: minutes,
      label: formatSessionExpireLabel(minutes),
    }))
  })

  const loadSessionConfig = () => {
    return getSessionConfigReq().then((res: SessionConfigResponse) => {
      if (!res.data) return null
      sessionConfig.value = res.data
      return res.data.expireDefault
    })
  }

  const isOnlyThisSession = (sessionExpireMinutes: number | null | undefined) => {
    return sessionExpireMinutes === 0
  }

  return {
    sessionExpireOptions,
    loadSessionConfig,
    isOnlyThisSession,
  }
}
