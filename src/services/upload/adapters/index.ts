import type { UploadAdapter, UploadTransport } from '../types'
import s3Adapter from './s3'
import onedriveAdapter from './onedrive'
import upyunAdapter from './upyun'

const tusAdapter: UploadAdapter = (ctx) => import('./tus').then((mod) => mod.default(ctx))

const adapterMap: Partial<Record<UploadTransport, UploadAdapter>> = {
  PROXY: tusAdapter,
  S3: s3Adapter,
  MICROSOFT: onedriveAdapter,
  UPYUN: upyunAdapter,
}

export function getUploadAdapter(uploadType: UploadTransport) {
  return adapterMap[uploadType]
}
