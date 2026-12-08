export type DeploymentMode = 'integrated' | 'separated'

export type NetworkIssueSeverity = 'danger' | 'warning' | 'info'

export type NetworkIssueTarget = 'backend' | 'frontend' | 'proxy'

export type NetworkActionId =
  | 'apply-backend-manual'
  | 'normalize-backend'
  | 'switch-backend-auto'
  | 'apply-front-origin'
  | 'clear-front-domain'
  | 'normalize-front-domain'
  | 'open-headers'
  | 'open-nginx-guide'

export interface NetworkUrlSegment {
  text: string
  diff: boolean
}

export interface NetworkAddressComparison {
  expectedLabel: string
  expectedSegments: NetworkUrlSegment[]
  actualLabel: string
  actualSegments: NetworkUrlSegment[]
  missingHeaders: string[]
  reason: string
}

export interface NetworkIssueAction {
  id: NetworkActionId
  label: string
}

export interface NetworkIssue {
  id: string
  severity: NetworkIssueSeverity
  target: NetworkIssueTarget
  title: string
  description: string
  comparison?: NetworkAddressComparison
  primaryAction?: NetworkIssueAction
  secondaryActions?: NetworkIssueAction[]
}

export interface NetworkAddressInput {
  forceBackendAddress: string
  frontDomain: string
  baseUrl: string
  frontOrigin: string
  serverAddress: string
  serverHeaders: string
  probeState?: 'ready' | 'loading' | 'failed'
}

export interface ParsedHeaderCheck {
  name: string
  value: string
  status: 'ok' | 'missing' | 'mismatch'
  hint: string
}

export interface NetworkDiagnostics {
  deploymentMode: DeploymentMode
  isSeparated: boolean
  backendMode: 'auto' | 'manual'
  frontDetectServerAddress: string
  effectiveBackendAddress: string
  effectiveBackendSource: 'manual' | 'auto' | 'probing'
  proxyConsistent: boolean
  proxyComparison: NetworkAddressComparison | null
  overallStatus: 'healthy' | 'overridden' | 'warning' | 'danger' | 'loading'
  overallLabel: string
  issues: NetworkIssue[]
  backendIssues: NetworkIssue[]
  frontendIssues: NetworkIssue[]
  proxyIssue: NetworkIssue | null
  headerChecks: ParsedHeaderCheck[]
}

export const NGINX_PROXY_DOCS_URL = 'https://docs.zfile.vip/question/nginx-proxy-config'

export function normalizeBaseUrl(raw: string): string {
  return (raw || '').trim().replace(/\/+$/, '')
}

interface UrlParts {
  valid: boolean
  protocol: string
  hostname: string
  port: string
  pathname: string
  hasExtraPath: boolean
  origin: string
}

export function parseHttpUrl(raw: string): UrlParts {
  const trimmed = (raw || '').trim()
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) {
    return {
      valid: false,
      protocol: '',
      hostname: '',
      port: '',
      pathname: '',
      hasExtraPath: false,
      origin: '',
    }
  }
  try {
    const url = new URL(trimmed)
    const protocol = url.protocol.toLowerCase()
    if (protocol !== 'http:' && protocol !== 'https:') {
      return {
        valid: false,
        protocol: '',
        hostname: '',
        port: '',
        pathname: '',
        hasExtraPath: false,
        origin: '',
      }
    }
    const hasExtraPath =
      (url.pathname && url.pathname !== '/') || Boolean(url.search) || Boolean(url.hash)
    return {
      valid: true,
      protocol,
      hostname: url.hostname.toLowerCase(),
      port: url.port,
      pathname: url.pathname === '/' ? '' : url.pathname,
      hasExtraPath,
      origin: url.origin,
    }
  } catch {
    return {
      valid: false,
      protocol: '',
      hostname: '',
      port: '',
      pathname: '',
      hasExtraPath: false,
      origin: '',
    }
  }
}

export function buildUrlComparison(
  expectedRaw: string,
  actualRaw: string,
  expectedLabel: string,
  actualLabel: string
): NetworkAddressComparison {
  const expected = normalizeBaseUrl(expectedRaw)
  const actual = normalizeBaseUrl(actualRaw)
  const expParts = parseHttpUrl(expected)
  const actParts = parseHttpUrl(actual)

  if (!expParts.valid || !actParts.valid) {
    return {
      expectedLabel,
      expectedSegments: [{ text: expected || '未检测到', diff: true }],
      actualLabel,
      actualSegments: [{ text: actual || '未检测到', diff: true }],
      missingHeaders: ['Host', 'X-Forwarded-Proto'],
      reason: '反向代理未将外部访问协议与域名正确透传给后端服务。',
    }
  }

  const protoDiff = expParts.protocol !== actParts.protocol
  const hostDiff = expParts.hostname !== actParts.hostname
  const portDiff = expParts.port !== actParts.port
  const pathDiff = expParts.pathname !== actParts.pathname

  const toSegments = (parts: UrlParts): NetworkUrlSegment[] => {
    const segs: NetworkUrlSegment[] = [
      { text: `${parts.protocol}//`, diff: protoDiff },
      { text: parts.hostname, diff: hostDiff },
    ]
    if (parts.port) {
      segs.push({ text: `:${parts.port}`, diff: portDiff })
    }
    if (parts.pathname) {
      segs.push({ text: parts.pathname, diff: pathDiff })
    }
    return segs
  }

  const missingHeaders: string[] = []
  if (protoDiff) missingHeaders.push('X-Forwarded-Proto')
  if (hostDiff) missingHeaders.push('Host')
  if (portDiff && !hostDiff) missingHeaders.push('X-Forwarded-Port')

  let reason = '反向代理未透传必要的请求头，导致后端拼接出的外部链接与当前访问地址不一致。'
  if (protoDiff && !hostDiff && !portDiff) {
    reason = '反向代理未透传 X-Forwarded-Proto，后端误判为 HTTP 访问。'
  } else if (!protoDiff && (hostDiff || portDiff)) {
    reason = '反向代理未透传 Host / X-Forwarded-Host，后端只能识别到内部监听地址。'
  } else if (protoDiff && (hostDiff || portDiff)) {
    reason = '反向代理未透传 Host 与 X-Forwarded-Proto，外部直链与回调可能不可达。'
  }

  return {
    expectedLabel,
    expectedSegments: toSegments(expParts),
    actualLabel,
    actualSegments: toSegments(actParts),
    missingHeaders: missingHeaders.length > 0 ? missingHeaders : ['Host', 'X-Forwarded-Proto'],
    reason,
  }
}

export function parseHeaderChecks(
  serverHeaders: string,
  expectedBackend: string
): ParsedHeaderCheck[] {
  let map: Record<string, string> = {}
  if (serverHeaders) {
    try {
      const parsed = JSON.parse(serverHeaders) as Record<string, unknown>
      for (const [k, v] of Object.entries(parsed)) {
        map[k.toLowerCase()] = String(v ?? '')
      }
    } catch {
      map = {}
    }
  }

  const expected = parseHttpUrl(expectedBackend)
  const expectedHostPort = expected.valid
    ? expected.port
      ? `${expected.hostname}:${expected.port}`
      : expected.hostname
    : ''
  const expectedProto = expected.valid ? expected.protocol.replace(':', '') : ''

  const host = map['host'] || ''
  const xForwardedHost = map['x-forwarded-host'] || ''
  const xForwardedProto = map['x-forwarded-proto'] || ''
  const xForwardedPort = map['x-forwarded-port'] || ''
  const origin = map['origin'] || ''
  const axiosFrom = map['axios-from'] || ''

  const effectiveHost = (xForwardedHost || host).toLowerCase()
  const hostOk = !expectedHostPort || effectiveHost === expectedHostPort
  const protoOk = !expectedProto || xForwardedProto.toLowerCase() === expectedProto

  return [
    {
      name: 'Host',
      value: host,
      status: !host ? 'missing' : hostOk ? 'ok' : 'mismatch',
      hint: !host
        ? '未收到 Host 请求头'
        : hostOk
          ? '与当前访问域名一致'
          : `期望为 ${expectedHostPort}，请检查 proxy_set_header Host`,
    },
    {
      name: 'X-Forwarded-Proto',
      value: xForwardedProto,
      status: !xForwardedProto ? 'missing' : protoOk ? 'ok' : 'mismatch',
      hint: !xForwardedProto
        ? expectedProto === 'https'
          ? '未透传，HTTPS 站点反代时必须配置 $scheme'
          : '未配置（HTTP 直连时可省略）'
        : protoOk
          ? '协议透传正常'
          : `期望为 ${expectedProto}，当前为 ${xForwardedProto}`,
    },
    {
      name: 'X-Forwarded-Host',
      value: xForwardedHost,
      status: xForwardedHost ? (hostOk ? 'ok' : 'mismatch') : 'missing',
      hint: xForwardedHost ? '已透传外部主机名' : '可选，未设置时后端优先读取 Host',
    },
    {
      name: 'X-Forwarded-Port',
      value: xForwardedPort,
      status: xForwardedPort ? 'ok' : 'missing',
      hint: xForwardedPort ? '已显式传递端口' : '可选，默认随 Host 或协议推导',
    },
    {
      name: 'Axios-From',
      value: axiosFrom,
      status: axiosFrom ? 'ok' : 'missing',
      hint: axiosFrom
        ? '前端页面请求自动携带（但直链/WebDAV/OnlyOffice 回调不会携带）'
        : '未检测到前端请求来源头',
    },
    {
      name: 'Origin',
      value: origin,
      status: origin ? 'ok' : 'missing',
      hint: origin ? '跨域请求或浏览器提交时携带的前端源地址' : '同域 GET 请求通常不携带',
    },
  ]
}

export function buildNginxSnippet(missingHeaders: string[]): string {
  const needsProto = missingHeaders.includes('X-Forwarded-Proto')
  const needsHost = missingHeaders.includes('Host')
  return [
    'location / {',
    '    proxy_pass http://127.0.0.1:8080;',
    `    proxy_set_header Host $http_host;${needsHost ? '  # 关键：透传外部域名与端口' : ''}`,
    `    proxy_set_header X-Forwarded-Proto $scheme;${needsProto ? '  # 关键：透传 http / https 协议' : ''}`,
    '    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;',
    '    proxy_set_header X-Real-IP $remote_addr;',
    '}',
  ].join('\n')
}

export function analyzeNetworkAddress(input: NetworkAddressInput): NetworkDiagnostics {
  const probeState = input.probeState || 'ready'
  const baseUrl = normalizeBaseUrl(input.baseUrl)
  const isSeparated = baseUrl.length > 0
  const deploymentMode: DeploymentMode = isSeparated ? 'separated' : 'integrated'

  const frontOrigin = normalizeBaseUrl(input.frontOrigin)
  const frontDetectServerAddress = normalizeBaseUrl(baseUrl || frontOrigin)
  const serverAddress = normalizeBaseUrl(input.serverAddress)
  const rawForceBackend = (input.forceBackendAddress || '').trim()
  const normalizedForceBackend = normalizeBaseUrl(rawForceBackend)
  const rawFrontDomain = (input.frontDomain || '').trim()
  const normalizedFrontDomain = normalizeBaseUrl(rawFrontDomain)

  const backendMode: 'auto' | 'manual' = rawForceBackend ? 'manual' : 'auto'
  const issues: NetworkIssue[] = []

  const backendParts = parseHttpUrl(rawForceBackend)
  const frontOriginParts = parseHttpUrl(frontOrigin)
  const frontDomainParts = parseHttpUrl(rawFrontDomain)

  if (probeState === 'loading') {
    issues.push({
      id: 'probe-loading',
      severity: 'info',
      target: 'proxy',
      title: '正在探测后端服务识别地址',
      description: '正在向后端请求实际收到的服务地址与代理请求头。',
    })
  } else if (probeState === 'failed') {
    issues.push({
      id: 'probe-failed',
      severity: 'warning',
      target: 'proxy',
      title: '探测接口请求失败',
      description: '暂无法校验反向代理透传状态，若外链异常可改用手动指定。',
      primaryAction: { id: 'apply-backend-manual', label: '改用手动指定' },
    })
  }

  if (backendMode === 'manual') {
    if (!backendParts.valid) {
      issues.push({
        id: 'backend-invalid-format',
        severity: 'danger',
        target: 'backend',
        title: '地址格式无效，需以 http:// 或 https:// 开头',
        description: '请填写完整服务地址（例如 https://pan.example.com）。',
        primaryAction: frontDetectServerAddress
          ? { id: 'apply-backend-manual', label: '填入当前地址' }
          : undefined,
      })
    } else {
      if (frontOriginParts.protocol === 'https:' && backendParts.protocol === 'http:') {
        issues.push({
          id: 'backend-mixed-content',
          severity: 'warning',
          target: 'backend',
          title: 'HTTPS 站点指向了 HTTP 地址，可能触发混合内容拦截',
          description: `当前站点为 HTTPS，但手动指定为 ${normalizedForceBackend}。`,
          primaryAction: frontDetectServerAddress.startsWith('https://')
            ? { id: 'apply-backend-manual', label: '改为 HTTPS' }
            : undefined,
        })
      }
      if (rawForceBackend.endsWith('/')) {
        issues.push({
          id: 'backend-trailing-slash',
          severity: 'info',
          target: 'backend',
          title: '地址末尾包含多余斜杠',
          description: '建议去除末尾的 /，保持标准根地址格式。',
          primaryAction: { id: 'normalize-backend', label: '规范化' },
        })
      }
    }
  }

  const canCompareProxy =
    probeState === 'ready' && Boolean(serverAddress) && Boolean(frontDetectServerAddress)
  const proxyConsistent = !canCompareProxy || serverAddress === frontDetectServerAddress
  const proxyComparison =
    !proxyConsistent && canCompareProxy
      ? buildUrlComparison(
          frontDetectServerAddress,
          serverAddress,
          isSeparated ? '前端请求的后端地址' : '当前访问',
          '后端收到'
        )
      : null

  if (!proxyConsistent && proxyComparison) {
    if (backendMode === 'auto') {
      issues.push({
        id: 'proxy-mismatch',
        severity: 'warning',
        target: 'proxy',
        title: '反向代理未透传真实访问地址',
        description: proxyComparison.reason,
        comparison: proxyComparison,
        primaryAction: { id: 'apply-backend-manual', label: '改用手动指定' },
        secondaryActions: [
          { id: 'open-nginx-guide', label: '查看反代配置' },
          { id: 'open-headers', label: '查看请求头' },
        ],
      })
    } else if (backendParts.valid) {
      issues.push({
        id: 'proxy-mismatch-overridden',
        severity: 'info',
        target: 'proxy',
        title: '已通过手动指定生效',
        description: `后端自动识别仍为 ${serverAddress}，当前由手动地址兜底生效。`,
        comparison: proxyComparison,
        secondaryActions: [
          { id: 'open-nginx-guide', label: '查看反代配置' },
          { id: 'open-headers', label: '查看请求头' },
        ],
      })
    }
  }

  if (rawFrontDomain && !frontDomainParts.valid) {
    issues.push({
      id: 'front-domain-invalid',
      severity: 'danger',
      target: 'frontend',
      title: '前端地址格式无效',
      description: '请填写含 http:// 或 https:// 的完整站点根地址，避免 Passkey 与登录回调失败。',
      primaryAction: isSeparated
        ? { id: 'apply-front-origin', label: '填入当前域名' }
        : { id: 'clear-front-domain', label: '清空' },
    })
  } else if (rawFrontDomain && frontDomainParts.hasExtraPath) {
    issues.push({
      id: 'front-domain-extra-path',
      severity: 'warning',
      target: 'frontend',
      title: '前端地址不应包含路径或参数',
      description: `建议仅保留根地址 ${frontDomainParts.origin}，避免 Passkey Origin 校验失败。`,
      primaryAction: { id: 'normalize-front-domain', label: '仅保留根地址' },
    })
  } else if (isSeparated) {
    if (!normalizedFrontDomain) {
      issues.push({
        id: 'front-domain-missing',
        severity: 'warning',
        target: 'frontend',
        title: '未填写前端页面地址',
        description: '留空时 SSO 跳回与错误页会指向后端地址，Passkey 也会触发告警。',
        primaryAction: frontOrigin
          ? { id: 'apply-front-origin', label: `填入 ${frontOrigin}` }
          : undefined,
      })
    } else if (frontOrigin && normalizedFrontDomain !== frontOrigin) {
      issues.push({
        id: 'front-domain-mismatch',
        severity: 'warning',
        target: 'frontend',
        title: '与当前浏览器域名不一致',
        description: `当前访问域名为 ${frontOrigin}，如已更换域名请同步更新。`,
        comparison: buildUrlComparison(
          frontOrigin,
          normalizedFrontDomain,
          '当前访问域名',
          '当前填写地址'
        ),
        primaryAction: { id: 'apply-front-origin', label: '同步当前域名' },
      })
    }
  } else if (normalizedFrontDomain) {
    issues.push({
      id: 'front-domain-redundant',
      severity: 'warning',
      target: 'frontend',
      title: '合并部署无需前端页面地址',
      description: `合并部署自动沿用后端地址，残留值 ${normalizedFrontDomain} 可能导致跳转异常。`,
      primaryAction: { id: 'clear-front-domain', label: '一键清空' },
    })
  }

  const order: Record<NetworkIssueSeverity, number> = { danger: 0, warning: 1, info: 2 }
  issues.sort((a, b) => order[a.severity] - order[b.severity])

  const effectiveBackendAddress =
    backendMode === 'manual'
      ? normalizedForceBackend || rawForceBackend
      : serverAddress || frontDetectServerAddress
  const effectiveBackendSource: NetworkDiagnostics['effectiveBackendSource'] =
    backendMode === 'manual'
      ? 'manual'
      : probeState === 'loading' && !serverAddress
        ? 'probing'
        : 'auto'

  const hasDanger = issues.some((item) => item.severity === 'danger')
  const hasWarning = issues.some((item) => item.severity === 'warning')
  const hasOverridden = issues.some((item) => item.id === 'proxy-mismatch-overridden')

  let overallStatus: NetworkDiagnostics['overallStatus'] = 'healthy'
  let overallLabel = '配置正常'

  if (probeState === 'loading' && !hasDanger && !hasWarning) {
    overallStatus = 'loading'
    overallLabel = '探测中'
  } else if (hasDanger) {
    overallStatus = 'danger'
    overallLabel = '配置有误'
  } else if (hasWarning) {
    overallStatus = 'warning'
    const warnCount = issues.filter((i) => i.severity === 'warning').length
    overallLabel = warnCount > 1 ? `发现 ${warnCount} 项异常` : '需检查配置'
  } else if (hasOverridden) {
    overallStatus = 'overridden'
    overallLabel = '已手动覆盖'
  }

  return {
    deploymentMode,
    isSeparated,
    backendMode,
    frontDetectServerAddress,
    effectiveBackendAddress,
    effectiveBackendSource,
    proxyConsistent,
    proxyComparison,
    overallStatus,
    overallLabel,
    issues,
    backendIssues: issues.filter((i) => i.target === 'backend'),
    frontendIssues: issues.filter((i) => i.target === 'frontend'),
    proxyIssue: issues.find((i) => i.target === 'proxy') || null,
    headerChecks: parseHeaderChecks(input.serverHeaders, frontDetectServerAddress),
  }
}
