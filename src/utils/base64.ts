export type BufferLike = ArrayBuffer | ArrayBufferView

export const toUint8Array = (buffer: BufferLike): Uint8Array => {
  if (buffer instanceof ArrayBuffer) {
    return new Uint8Array(buffer)
  }
  return new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength)
}

export const base64ToArrayBuffer = (base64: string): ArrayBuffer => {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes.buffer
}

export const arrayBufferToBase64 = (buffer: BufferLike): string => {
  const bytes = toUint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

export const base64UrlToArrayBuffer = (base64url: string): ArrayBuffer => {
  let base64 = base64url.replace(/-/g, '+').replace(/_/g, '/')
  const padding = base64.length % 4
  if (padding) {
    base64 += '='.repeat(4 - padding)
  }
  return base64ToArrayBuffer(base64)
}

export const arrayBufferToBase64Url = (buffer: BufferLike): string => {
  return arrayBufferToBase64(buffer).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
}
