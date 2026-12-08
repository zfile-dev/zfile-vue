export type Open115QrCodeResult = {
  qrcode: string
  [key: string]: unknown
}

export type Open115QrCodeStatus = {
  status: string
  errorMessage?: string
  accessToken?: string
  refreshToken?: string
  msg?: string
}

export type S3BucketItem = {
  name: string
  region?: string
  [key: string]: unknown
}
