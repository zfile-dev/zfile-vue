import type { AxiosResponse } from 'axios'

export const downloadFileUrl = (
  url: string,
  filename: string,
  downloadUrl?: string | null
): void => {
  if (!downloadUrl) {
    window.open(url, '_blank')
    return
  }

  if (new URL(downloadUrl, window.location.href).origin !== window.location.origin) {
    window.open(downloadUrl, '_blank')
    return
  }

  const anchor = document.createElement('a')
  anchor.href = downloadUrl
  anchor.download = filename
  anchor.style.display = 'none'
  document.body.appendChild(anchor)
  try {
    anchor.click()
  } finally {
    anchor.remove()
  }
}

export const downloadBlob = (blob: Blob, filename: string): void => {
  const url = window.URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.style.display = 'none'
  document.body.appendChild(anchor)
  try {
    anchor.click()
  } finally {
    anchor.remove()
    window.URL.revokeObjectURL(url)
  }
}

export const downloadResponseBlob = (res: AxiosResponse<BlobPart>, filename: string): void => {
  const contentType = res.headers['content-type']?.toString() || 'application/octet-stream'
  downloadBlob(new Blob([res.data], { type: contentType }), filename)
}

export const downloadDataUrl = (dataUrl: string, filename: string): void => {
  const anchor = document.createElement('a')
  anchor.href = dataUrl
  anchor.download = filename
  anchor.click()
}

const CSV_BOM = '\uFEFF'

const escapeCsvCell = (value: unknown): string => {
  const text = value == null ? '' : String(value)
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export const buildCsvBlob = (headers: string[], rows: unknown[][]): Blob => {
  const lines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(','))
  return new Blob([CSV_BOM + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
}
