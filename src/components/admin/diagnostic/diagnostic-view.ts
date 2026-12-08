import type { Component } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import type {
  DiagnosticItemResult,
  DiagnosticStatus,
  SystemDiagnosticResult,
} from '~/api/admin/admin-diagnostic'
import IconCheckCircle from '~icons/heroicons/check-circle'
import IconExclamationTriangle from '~icons/heroicons/exclamation-triangle'
import IconXCircle from '~icons/heroicons/x-circle'
import IconMinusCircle from '~icons/heroicons/minus-circle'

export type DiagnosticBadgeType = 'success' | 'warning' | 'danger' | 'neutral'

export interface DiagnosticAction {
  label: string
  to: RouteLocationRaw
}

export type DiagnosticFilter = 'ALL' | DiagnosticStatus

interface DiagnosticStatusMeta {
  label: string
  badgeType: DiagnosticBadgeType
  icon: Component
  iconClass: string
}

export const STATUS_META: Record<DiagnosticStatus, DiagnosticStatusMeta> = {
  HEALTHY: {
    label: '正常',
    badgeType: 'success',
    icon: IconCheckCircle,
    iconClass: 'text-success',
  },
  WARNING: {
    label: '警告',
    badgeType: 'warning',
    icon: IconExclamationTriangle,
    iconClass: 'text-warning',
  },
  FAILED: {
    label: '异常',
    badgeType: 'danger',
    icon: IconXCircle,
    iconClass: 'text-danger',
  },
  SKIPPED: {
    label: '已跳过',
    badgeType: 'neutral',
    icon: IconMinusCircle,
    iconClass: 'text-secondary',
  },
}

export const isProblemStatus = (status?: DiagnosticStatus) =>
  status === 'FAILED' || status === 'WARNING'

/** 跳过项可能是上轮中止时未完成的诊断，也允许重试。 */
export const isRetryableStatus = (status?: DiagnosticStatus) => !!status && status !== 'HEALTHY'

const DIAGNOSTIC_ACTIONS: Record<string, DiagnosticAction> = {
  database: {
    label: '系统监控',
    to: { path: '/admin/dashboard', hash: '#monitor' },
  },
  filesystem: {
    label: '系统监控',
    to: { path: '/admin/dashboard', hash: '#monitor' },
  },
  'tus-storage': {
    label: '上传设置',
    to: '/admin/upload-setting',
  },
  dns: {
    label: 'DNS 设置',
    to: '/admin/dns-setting',
  },
  mail: {
    label: 'SMTP 配置',
    to: { path: '/admin/mail-setting', query: { tab: 'smtp' } },
  },
  onlyoffice: {
    label: 'OnlyOffice 设置',
    to: { path: '/admin/view-setting', query: { tab: 'service' } },
  },
  kkfileview: {
    label: 'kkFileView 设置',
    to: { path: '/admin/view-setting', query: { tab: 'service' } },
  },
  'onlyoffice-topology': {
    label: 'OnlyOffice 设置',
    to: { path: '/admin/view-setting', query: { tab: 'service' } },
  },
  'kkfileview-topology': {
    label: 'kkFileView 设置',
    to: { path: '/admin/view-setting', query: { tab: 'service' } },
  },
}

export const resolveDiagnosticAction = (item: DiagnosticItemResult): DiagnosticAction | null => {
  if (item.state !== 'FINISHED' || !item.status || item.status === 'HEALTHY') return null

  const storageMatch = /^storage-(\d+)$/.exec(item.key)
  if (storageMatch) {
    return {
      label: '存储源设置',
      to: `/admin/storage-edit/${storageMatch[1]}`,
    }
  }

  return DIAGNOSTIC_ACTIONS[item.key] ?? null
}

export const formatCost = (costMs: number) =>
  costMs >= 1000 ? `${(costMs / 1000).toFixed(1)} 秒` : `${costMs} ms`

export const formatElapsed = (elapsedMs: number) => `${(elapsedMs / 1000).toFixed(1)} 秒`

export const formatCheckedAt = (timestamp: number) =>
  timestamp > 0 ? new Date(timestamp).toLocaleString('zh-CN', { hour12: false }) : ''

export const buildMarkdownReport = (result: SystemDiagnosticResult) => {
  const lines: string[] = ['# ZFile 系统诊断报告', '']

  lines.push(`- 检测时间：${formatCheckedAt(result.checkedAt || result.startedAt)}`)
  lines.push(`- 检测耗时：${formatElapsed(result.elapsedMillis)}`)
  lines.push(
    `- 统计：正常 ${result.healthyCount} · 警告 ${result.warningCount} · ` +
      `异常 ${result.failedCount} · 已跳过 ${result.skippedCount}`
  )
  if (result.taskStatus === 'CANCELLED') {
    lines.push('- 说明：本次诊断被提前停止，未完成的诊断项记为已跳过')
  }
  if (result.effectiveBackendAddress) {
    lines.push(`- ZFile 后端地址：${result.effectiveBackendAddress}`)
  }
  if (result.browserOrigin) {
    lines.push(`- 浏览器访问来源：${result.browserOrigin}`)
  }

  let currentCategory = ''
  for (const item of result.items) {
    if (item.category !== currentCategory) {
      currentCategory = item.category
      lines.push('', `## ${currentCategory}`)
    }
    const status = item.status ? STATUS_META[item.status].label : '未检测'
    const cost = item.costMs > 0 ? ` · 耗时 ${formatCost(item.costMs)}` : ''
    lines.push('', `### [${status}] ${item.name}${cost}`)
    if (item.message) {
      lines.push(item.message)
    }
    for (const [name, value] of Object.entries(item.details || {})) {
      lines.push(`- ${name}: ${value}`)
    }
  }

  return lines.join('\n')
}

export const buildItemReport = (item: DiagnosticItemResult) => {
  const status = item.status ? STATUS_META[item.status].label : '未检测'
  const lines = [`[${status}] ${item.category} / ${item.name}`]
  if (item.message) {
    lines.push(item.message)
  }
  for (const [name, value] of Object.entries(item.details || {})) {
    lines.push(`${name}: ${value}`)
  }
  return lines.join('\n')
}
