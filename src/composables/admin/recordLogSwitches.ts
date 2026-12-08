import { updateLinkSettingReq } from '~/api/admin/admin-setting'
import type { LinkConfigUpdate } from '~/types/admin-setting'

export type LogConfigKey =
  | 'recordDirectLinkDownloadLog'
  | 'recordShortLinkDownloadLog'
  | 'recordProxyDownloadLog'
  | 'recordFrontendDownloadLog'
  | 'recordPreviewLog'

export interface RecordLogSwitchMeta {
  key: LogConfigKey
  label: string
  shortLabel: string
  tip: string
}

export const RECORD_LOG_SWITCHES: RecordLogSwitchMeta[] = [
  {
    key: 'recordDirectLinkDownloadLog',
    label: '记录直链下载日志',
    shortLabel: '直链下载',
    tip: '是否记录直链下载日志',
  },
  {
    key: 'recordShortLinkDownloadLog',
    label: '记录短链下载日志',
    shortLabel: '短链下载',
    tip: '是否记录短链下载日志',
  },
  {
    key: 'recordProxyDownloadLog',
    label: '记录代理下载日志',
    shortLabel: '代理下载',
    tip: '是否记录代理下载日志（S3 / OneDrive 等走代理兜底的下载）',
  },
  {
    key: 'recordFrontendDownloadLog',
    label: '记录前台下载日志',
    shortLabel: '前台下载',
    tip: '是否记录文件列表、分享页的下载日志',
  },
  {
    key: 'recordPreviewLog',
    label: '记录预览日志',
    shortLabel: '预览',
    tip: '是否记录文件预览日志（图片、视频、文档等）',
  },
]

export const enableRecordLogs = async (keys: LogConfigKey[]): Promise<void> => {
  const uniqueKeys = [...new Set(keys)]
  if (!uniqueKeys.length) {
    return
  }
  const payload: LinkConfigUpdate = {}
  uniqueKeys.forEach((key) => {
    payload[key] = true
  })
  await updateLinkSettingReq(payload)
}

export const updateRecordLogSwitch = async (key: LogConfigKey, enabled: boolean): Promise<void> => {
  await updateLinkSettingReq({
    [key]: enabled,
  })
}
