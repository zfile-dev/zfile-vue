import { getClientIpReq } from '~/api/admin/admin-setting'

export default function useClientInfo() {
  const clientIp = ref<string>('')
  onBeforeMount(() => {
    getClientIpReq().then((res) => {
      clientIp.value = res.data
    })
  })

  const userAgent = ref(navigator.userAgent)

  return {
    clientIp,
    userAgent,
  }
}
