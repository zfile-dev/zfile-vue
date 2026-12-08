import axios from '~/http/request'
import type { S3BucketItem } from '~/types/tools'

export const loadS3BucketsReq = (data?: RequestData): Promise<ApiResponse<S3BucketItem[]>> => {
  return axios({
    url: '/api/admin/tools/s3/getBuckets',
    method: 'post',
    data,
    config: {
      showDefaultMsg: false,
    },
  })
}

export const loadS3CorsConfigReq = (
  data?: RequestData
): Promise<ApiResponse<Array<Record<string, unknown>>>> => {
  return axios({
    url: '/api/admin/tools/s3/getCorsConfig',
    method: 'post',
    data,
    config: {
      showDefaultMsg: false,
    },
  })
}
