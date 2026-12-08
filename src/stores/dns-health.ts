import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { loadDnsStatusReq, updateDnsNotifyReq } from '~/api/admin/admin-setting'
import { normalizeDnsStatus } from '~/utils/models/dns'

const useDnsHealthStore = defineStore('dns-health', () => {
  const dnsStatus = ref<any>(null)
  const loaded = ref(false)
  const notifiedThisSession = ref(false)

  const hasWarning = computed(() => {
    if (!dnsStatus.value) return false
    return ['fail', 'warn'].includes(dnsStatus.value.lastCheckStatus)
  })

  const loginNotifyDisabled = computed(() => dnsStatus.value?.loginNotifyDisabled === true)

  const fetchStatus = () => {
    return loadDnsStatusReq()
      .then((response: any) => {
        dnsStatus.value = normalizeDnsStatus(response.data)
        loaded.value = true
      })
      .catch((error: any) => {
        console.error('获取系统设置中的 DNS 状态失败:', error)
      })
  }

  const updateStatus = (data: any) => {
    dnsStatus.value = normalizeDnsStatus(data)
    loaded.value = true
  }

  const setLoginNotifyDisabled = (disabled: boolean) => {
    return updateDnsNotifyReq(disabled).then((response: any) => {
      dnsStatus.value = normalizeDnsStatus(response.data)
      loaded.value = true
    })
  }

  return {
    dnsStatus,
    loaded,
    hasWarning,
    loginNotifyDisabled,
    notifiedThisSession,
    fetchStatus,
    updateStatus,
    setLoginNotifyDisabled,
  }
})

export default useDnsHealthStore
