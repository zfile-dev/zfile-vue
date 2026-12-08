export const normalizeDnsStatus = (data?: any) => {
  const normalizedData = data || {}

  return {
    ...normalizedData,
    dnsMode: normalizedData.dnsMode || 'system',
    customDnsServer: normalizedData.customDnsServer || '',
    lastCheckTime: normalizedData.lastCheckTime ?? null,
    lastCheckStatus: normalizedData.lastCheckStatus ?? null,
    lastCheckMessage: normalizedData.lastCheckMessage ?? '',
    lastCheckDetails: normalizedData.lastCheckDetails ?? null,
    loginNotifyDisabled: normalizedData.loginNotifyDisabled === true,
  }
}
