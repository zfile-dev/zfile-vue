import { computed, ref, watch, type Ref } from 'vue'
import { useDebounceFn } from '@vueuse/core'
import { loadGDDrivesReq } from '~/api/tools/tools-gd'
import { loadS3BucketsReq, loadS3CorsConfigReq } from '~/api/tools/tools-s3'
import { loadSharePointSiteListsReq, loadSharePointSitesReq } from '~/api/tools/tools-sharepoint'
import { constant } from '~/constant'
import { isSharePoint } from '~/utils'
import { getErrorMessage } from '~/utils/http-error'
import type { StorageItem } from '../types'

export const useStorageProviderTools = (storageItem: Ref<StorageItem>) => {
  const rawBucketList = ref<any[]>([])
  const corsTips = ref('')
  const bucketRegionTip = ref('')
  const drivesList = ref<any[]>([])
  const sharepointSites = ref<any[]>([])
  const sharepointSiteLists = ref<any[]>([])

  const s3Credentials = computed(() => ({
    accessKey:
      storageItem.value.storageSourceAllParam.accessKey ||
      storageItem.value.storageSourceAllParam.secretId,
    secretKey: storageItem.value.storageSourceAllParam.secretKey,
    endPoint: storageItem.value.storageSourceAllParam.endPoint,
    endPointScheme: storageItem.value.storageSourceAllParam.endPointScheme,
    region: storageItem.value.storageSourceAllParam.region,
    pathStyle: storageItem.value.storageSourceAllParam.pathStyle,
    bucketName: storageItem.value.storageSourceAllParam.bucketName,
    proxyId: storageItem.value.storageSourceAllParam.proxyId,
  }))

  // 区域须匹配完整域名段，避免把带后缀的特殊区域识别为普通区域。
  const regionMatchesHost = (region: string, host: string): boolean => {
    return host.startsWith(`${region}.`) || host.includes(`.${region}.`)
  }

  const getS3RegionCnName = (region?: string): string => {
    if (!region) {
      return ''
    }
    for (const list of Object.values(constant.region)) {
      const matched = (list as Array<{ name: string; val: string }>).find((item) =>
        regionMatchesHost(region, item.val)
      )
      if (matched) {
        return matched.name
      }
    }
    return ''
  }

  const bucketList = computed(() => {
    const endPoint = storageItem.value.storageSourceAllParam.endPoint || ''
    const list = rawBucketList.value.map((item: any) => ({
      ...item,
      isSameRegion: !!(item.region && endPoint && regionMatchesHost(item.region, endPoint)),
    }))
    return list.sort((a, b) => Number(b.isSameRegion) - Number(a.isSameRegion))
  })

  const loadS3BucketList = (credentials: Record<string, any>) => {
    loadS3BucketsReq(credentials)
      .then((res: any) => {
        rawBucketList.value = (res.data || []).map((item: any) => ({
          ...item,
          regionName: getS3RegionCnName(item.region),
        }))
      })
      .catch(() => {
        rawBucketList.value = []
      })
  }

  const loadCorsConfig = (credentials: Record<string, any>) => {
    loadS3CorsConfigReq(credentials)
      .then((res: any) => {
        storageItem.value.storageSourceAllParam['corsConfigList'] = res.data
        corsTips.value = '以上为自动获取的跨域配置，如配置不正确，可能导致在线预览和上传失败。'
      })
      .catch((e: any) => {
        corsTips.value =
          '获取跨域配置失败：存储源可能不支持，或没有读取权限。<br>报错信息：' +
          getErrorMessage(e, '未知错误')
      })
  }

  const handleS3CredentialsChange = useDebounceFn((val: typeof s3Credentials.value) => {
    if (!constant.storageType.s3Type.includes(storageItem.value.type)) {
      return
    }
    if (val.accessKey && val.secretKey && val.endPoint) {
      loadS3BucketList(val)

      if (val.bucketName) {
        loadCorsConfig(val)
      }
    }
  }, 500)

  watch(
    () => s3Credentials.value,
    (val) => handleS3CredentialsChange(val)
  )

  const evaluateBucketRegionTip = () => {
    // 雨云的签名地域固定，与 EndPoint 的机房名称无对应关系。
    if (
      storageItem.value.type === 'rain-cloud' ||
      !constant.storageType.s3Type.includes(storageItem.value.type)
    ) {
      bucketRegionTip.value = ''
      return
    }
    const bucketName = storageItem.value.storageSourceAllParam.bucketName
    const matched = bucketList.value.find((item: any) => item.name === bucketName)
    const region = matched?.region
    const endPoint = storageItem.value.storageSourceAllParam.endPoint || ''
    if (bucketName && region && endPoint && !regionMatchesHost(region, endPoint)) {
      const cnName = getS3RegionCnName(region)
      const regionLabel = cnName ? `${cnName}（${region}）` : region
      bucketRegionTip.value = `该 Bucket 位于 ${regionLabel}，与当前 EndPoint 不一致，请将 EndPoint 改为对应区域的地址后再保存，否则会访问失败。`
    } else {
      bucketRegionTip.value = ''
    }
  }

  watch(
    () => [
      storageItem.value.type,
      storageItem.value.storageSourceAllParam.bucketName,
      storageItem.value.storageSourceAllParam.endPoint,
    ],
    () => evaluateBucketRegionTip()
  )

  const googleDriveParam = computed(() => ({
    accessToken: storageItem.value.storageSourceAllParam.accessToken,
    proxyId: storageItem.value.storageSourceAllParam.proxyId,
  }))

  const loadDrives = (param: Record<string, any>) => {
    loadGDDrivesReq(param)
      .then((res: any) => {
        drivesList.value = res.data
      })
      .catch(() => {
        drivesList.value = []
      })
  }

  watch(
    () => googleDriveParam.value,
    (val) => {
      if (storageItem.value.type !== 'google-drive') {
        return
      }
      loadDrives(val)
    }
  )

  const getSharePointType = (storageType: string) => {
    return storageType === 'sharepoint' ? 'Standard' : 'China'
  }

  const loadSharePointSites = () => {
    const storageType = storageItem.value.type
    if (isSharePoint(storageType)) {
      const param = {
        type: getSharePointType(storageType),
        accessToken: storageItem.value.storageSourceAllParam.accessToken,
        proxyId: storageItem.value.storageSourceAllParam.proxyId,
      }

      loadSharePointSitesReq(param).then((res: any) => {
        sharepointSites.value = res.data
      })
    }
  }

  const loadSharePointSiteLists = () => {
    const storageType = storageItem.value.type
    if (isSharePoint(storageType)) {
      const param = {
        type: getSharePointType(storageType),
        accessToken: storageItem.value.storageSourceAllParam.accessToken,
        siteId: storageItem.value.storageSourceAllParam.siteId,
        proxyId: storageItem.value.storageSourceAllParam.proxyId,
      }

      loadSharePointSiteListsReq(param).then((res: any) => {
        sharepointSiteLists.value = res.data
      })
    }
  }

  watch(
    () => storageItem.value.storageSourceAllParam.accessToken,
    (newVal) => {
      if (newVal) {
        loadSharePointSites()
      }
    }
  )

  watch(
    () => storageItem.value.storageSourceAllParam.siteId,
    (newVal, oldVal) => {
      if (oldVal && newVal !== oldVal) {
        storageItem.value.storageSourceAllParam.listId = ''
      }
      if (newVal) {
        loadSharePointSiteLists()
      }
    }
  )

  const showSchemaTips = computed(() => {
    return (
      window.location.protocol === 'https:' &&
      (storageItem.value.storageSourceAllParam['domain'] || '').indexOf('http://') === 0
    )
  })

  const onOpen115LoginSuccess = (data: any) => {
    storageItem.value.storageSourceAllParam['accessToken'] = data.accessToken
    storageItem.value.storageSourceAllParam['refreshToken'] = data.refreshToken
    storageItem.value.storageSourceAllParam['refreshTokenExpiredAt'] = data.expiredAt
    storageItem.value.reauthorized = true
  }

  const onBaiduNetdiskLoginSuccess = (data: any) => {
    storageItem.value.storageSourceAllParam['accessToken'] = data.accessToken
    storageItem.value.storageSourceAllParam['refreshToken'] = data.refreshToken
    storageItem.value.storageSourceAllParam['refreshTokenExpiredAt'] = data.expiredAt
    storageItem.value.reauthorized = true
  }

  return {
    bucketList,
    corsTips,
    bucketRegionTip,
    drivesList,
    sharepointSites,
    sharepointSiteLists,
    showSchemaTips,
    onOpen115LoginSuccess,
    onBaiduNetdiskLoginSuccess,
  }
}
