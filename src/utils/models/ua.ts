export type UserAgentKind =
  | 'desktop'
  | 'mobile'
  | 'tablet'
  | 'bot'
  | 'tool'
  | 'dav'
  | 'player'
  | 'unknown'

export type UserAgentIcon =
  | 'chrome'
  | 'edge'
  | 'firefox'
  | 'safari'
  | 'opera'
  | 'wechat'
  | 'qq'
  | 'browser'
  | 'bot'
  | 'tool'
  | 'dav'
  | 'player'

export interface ParsedUserAgent {
  raw: string
  empty: boolean
  name: string
  version: string
  label: string
  os: string
  osVersion: string
  osLabel: string
  kind: UserAgentKind
  kindText: string
  engine: string
  icon: UserAgentIcon
}

type ClientRule = [RegExp, string, 'bot' | 'tool' | 'dav' | 'player', boolean?]
type BrowserRule = [RegExp, string, UserAgentIcon, 'major' | 'minor']

const CLIENT_RULES: ClientRule[] = [
  [/Googlebot\/([\d.]+)/, 'Googlebot', 'bot'],
  [/bingbot\/([\d.]+)/i, 'Bingbot', 'bot'],
  [/Baiduspider(?:-render)?\/([\d.]+)/, 'Baiduspider', 'bot'],
  [/YandexBot\/([\d.]+)/, 'YandexBot', 'bot'],
  [/Bytespider/, 'Bytespider', 'bot'],
  [/Sogou web spider\/([\d.]+)/, '搜狗爬虫', 'bot'],
  [/360Spider/, '360 爬虫', 'bot'],
  [/facebookexternalhit\/([\d.]+)/, 'Facebook 抓取', 'bot'],
  [/TelegramBot/, 'Telegram 预览', 'bot'],
  [/Slackbot/, 'Slack 预览', 'bot'],
  [/Discordbot/, 'Discord 预览', 'bot'],
  [/Twitterbot/, 'X 预览', 'bot'],
  [/^curl\/([\d.]+)/i, 'curl', 'tool'],
  [/^Wget\/([\d.]+)/i, 'Wget', 'tool'],
  [/^aria2\/([\d.]+)/i, 'aria2', 'tool'],
  [/^rclone\/v?([\d.]+)/i, 'rclone', 'tool'],
  [/^python-requests\/([\d.]+)/i, 'Python requests', 'tool'],
  [/^python-urllib\d?\/([\d.]+)/i, 'Python urllib', 'tool'],
  [/^python-httpx\/([\d.]+)/i, 'Python httpx', 'tool'],
  [/aiohttp\/([\d.]+)/, 'aiohttp', 'tool'],
  [/^Go-http-client\/([\d.]+)/, 'Go HTTP', 'tool'],
  [/^okhttp\/([\d.]+)/i, 'OkHttp', 'tool'],
  [/^Java\/([\d.]+)/, 'Java', 'tool'],
  [/Apache-HttpClient\/([\d.]+)/, 'Apache HttpClient', 'tool'],
  [/^axios\/([\d.]+)/, 'axios', 'tool'],
  [/^node-fetch/, 'node-fetch', 'tool'],
  [/^undici/, 'Node.js undici', 'tool'],
  [/^PostmanRuntime\/([\d.]+)/, 'Postman', 'tool'],
  [/WindowsPowerShell\/([\d.]+)/, 'PowerShell', 'tool'],
  [/^Microsoft-WebDAV-MiniRedir\/([\d.]+)/, 'Windows 资源管理器', 'dav', true],
  [/^WebDAVFS\/([\d.]+)/, 'macOS 访达', 'dav', true],
  [/^davfs2\/([\d.]+)/, 'davfs2', 'dav'],
  [/Cyberduck\/([\d.]+)/, 'Cyberduck', 'dav'],
  [/Mountain Duck\/([\d.]+)/, 'Mountain Duck', 'dav'],
  [/RaiDrive\/([\d.]+)/i, 'RaiDrive', 'dav'],
  [/^gvfs\/([\d.]+)/, 'GNOME 文件', 'dav'],
  [/^VLC\/([\d.]+)/, 'VLC', 'player'],
  [/^Lavf\/([\d.]+)/, 'FFmpeg 播放器', 'player'],
  [/^mpv ([\d.]+)/, 'mpv', 'player'],
  [/^IINA\/([\d.]+)/, 'IINA', 'player'],
  [/Kodi\/([\d.]+)/, 'Kodi', 'player'],
  [/nPlayer\/([\d.]+)/i, 'nPlayer', 'player'],
  [/Infuse\/([\d.]+)/, 'Infuse', 'player'],
  [/ExoPlayerLib\/([\d.]+)/, 'ExoPlayer', 'player'],
  [/PotPlayer/i, 'PotPlayer', 'player'],
  [/MXPlayer/i, 'MX Player', 'player'],
  [/^AppleCoreMedia\/([\d.]+)/, 'Apple 媒体播放', 'player', true],
  [/^Dalvik\/([\d.]+)/, 'Android 应用', 'tool', true],
]

const BROWSER_RULES: BrowserRule[] = [
  [/MicroMessenger\/([\d.]+)/, '微信内置浏览器', 'wechat', 'minor'],
  [/wxwork\/([\d.]+)/, '企业微信', 'wechat', 'minor'],
  [/ DingTalk\/([\d.]+)/, '钉钉', 'browser', 'minor'],
  [/ QQ\/([\d.]+)/, 'QQ 内置浏览器', 'qq', 'minor'],
  [/M?QQBrowser\/([\d.]+)/, 'QQ 浏览器', 'browser', 'major'],
  [/Quark\/([\d.]+)/, '夸克', 'browser', 'major'],
  [/UCBrowser\/([\d.]+)/, 'UC 浏览器', 'browser', 'major'],
  [/baiduboxapp\/([\d.]+)/, '百度 App', 'browser', 'major'],
  [/HuaweiBrowser\/([\d.]+)/, '华为浏览器', 'browser', 'major'],
  [/MiuiBrowser\/([\d.]+)/, '小米浏览器', 'browser', 'major'],
  [/HeyTapBrowser\/([\d.]+)/, 'OPPO 浏览器', 'browser', 'major'],
  [/VivoBrowser\/([\d.]+)/, 'vivo 浏览器', 'browser', 'major'],
  [/SamsungBrowser\/([\d.]+)/, 'Samsung Internet', 'browser', 'major'],
  [/YaBrowser\/([\d.]+)/, 'Yandex', 'browser', 'major'],
  [/(?:OPR|OPiOS)\/([\d.]+)/, 'Opera', 'opera', 'major'],
  [/(?:Edg|EdgA|EdgiOS)\/([\d.]+)/, 'Edge', 'edge', 'major'],
  [/(?:Firefox|FxiOS)\/([\d.]+)/, 'Firefox', 'firefox', 'major'],
  [/CriOS\/([\d.]+)/, 'Chrome', 'chrome', 'major'],
  [/Chrome\/([\d.]+)/, 'Chrome', 'chrome', 'major'],
  [/Version\/([\d.]+).*Safari\//, 'Safari', 'safari', 'minor'],
  [/Trident\/.*rv:([\d.]+)/, 'Internet Explorer', 'browser', 'major'],
  [/MSIE ([\d.]+)/, 'Internet Explorer', 'browser', 'major'],
]

const KIND_TEXT: Record<UserAgentKind, string> = {
  desktop: '桌面',
  mobile: '手机',
  tablet: '平板',
  bot: '爬虫',
  tool: '下载工具 / 脚本',
  dav: 'WebDAV 客户端',
  player: '播放器',
  unknown: '未知',
}

const WINDOWS_VERSIONS: Record<string, string> = {
  '10.0': '10/11',
  '6.3': '8.1',
  '6.2': '8',
  '6.1': '7',
  '6.0': 'Vista',
  '5.1': 'XP',
}

type DeviceKind = Extract<UserAgentKind, 'desktop' | 'mobile' | 'tablet' | 'unknown'>

const parseOs = (ua: string): [string, string, DeviceKind] => {
  let m: RegExpMatchArray | null
  if ((m = ua.match(/(?:iPhone|iPod).*? OS (\d+)/))) return ['iOS', m[1], 'mobile']
  if ((m = ua.match(/iPad.*? OS (\d+)/))) return ['iPadOS', m[1], 'tablet']
  if ((m = ua.match(/(?:HarmonyOS|OpenHarmony)[ /]?(\d+)?/i)) || /ArkWeb/.test(ua)) {
    return ['HarmonyOS', m?.[1] ?? '', /Mobile|Phone/.test(ua) ? 'mobile' : 'tablet']
  }
  if ((m = ua.match(/Android (\d+)/)))
    return ['Android', m[1], /Mobile/.test(ua) ? 'mobile' : 'tablet']
  if (/Windows Phone/.test(ua)) return ['Windows Phone', '', 'mobile']
  if ((m = ua.match(/Windows NT (\d+\.\d+)/))) {
    return ['Windows', WINDOWS_VERSIONS[m[1]] ?? m[1], 'desktop']
  }
  if (/CrOS/.test(ua)) return ['ChromeOS', '', 'desktop']
  if (/Macintosh|Mac OS X/.test(ua)) return ['macOS', '', 'desktop']
  if (/Ubuntu/.test(ua)) return ['Ubuntu', '', 'desktop']
  if (/Linux|X11/.test(ua)) return ['Linux', '', 'desktop']
  return ['', '', 'unknown']
}

const detectEngine = (ua: string) => {
  if (/Firefox\//.test(ua) && /Gecko\/\d/.test(ua)) return 'Gecko'
  if (/Chrome\/|CriOS\//.test(ua)) return 'Blink'
  if (/AppleWebKit/.test(ua)) return 'WebKit'
  if (/Trident/.test(ua)) return 'Trident'
  return ''
}

const trimVersion = (version: string, precision: 'major' | 'minor') => {
  const parts = version.split('.')
  return precision === 'major' ? parts[0] : parts.slice(0, 2).join('.')
}

export const parseUserAgent = (input?: string | null): ParsedUserAgent => {
  const raw = (input ?? '').trim()
  const base = {
    raw,
    empty: false,
    name: '',
    version: '',
    label: '',
    os: '',
    osVersion: '',
    osLabel: '',
    kind: 'unknown' as UserAgentKind,
    kindText: '',
    engine: '',
    icon: 'browser' as UserAgentIcon,
  }
  if (!raw) return { ...base, empty: true }

  const [os, osVersion, device] = parseOs(raw)
  const osLabel = os ? `${os}${osVersion ? ` ${osVersion}` : ''}` : ''
  const withOs = { ...base, os, osVersion, osLabel }

  for (const [re, name, kind, hideVersion] of CLIENT_RULES) {
    const m = raw.match(re)
    if (!m) continue
    const version = hideVersion ? '' : (m[1] ?? '')
    return {
      ...withOs,
      name,
      version,
      label: version ? `${name} ${version}` : name,
      kind,
      kindText: KIND_TEXT[kind],
      icon: kind,
    }
  }

  for (const [re, name, icon, precision] of BROWSER_RULES) {
    const m = raw.match(re)
    if (!m) continue
    const version = trimVersion(m[1], precision)
    return {
      ...withOs,
      name,
      version,
      label: `${name} ${version}`,
      kind: device,
      kindText: KIND_TEXT[device],
      engine: detectEngine(raw),
      icon,
    }
  }

  const generic = raw.split(/[\s(;]/)[0].match(/^([^/]+)\/v?([\d.]+)/)
  if (generic && !/^Mozilla$/i.test(generic[1])) {
    return {
      ...withOs,
      name: generic[1],
      version: generic[2],
      label: `${generic[1]} ${generic[2]}`,
      kind: 'tool',
      kindText: '其他客户端',
      icon: 'tool',
    }
  }

  return {
    ...withOs,
    name: '未识别',
    label: '未识别',
    kind: device,
    kindText: KIND_TEXT[device],
  }
}

export const isBrowserUserAgentKind = (kind: UserAgentKind) =>
  kind === 'desktop' || kind === 'mobile' || kind === 'tablet'

export const formatUserAgent = (ua: string | null | undefined): string => {
  const parsed = parseUserAgent(ua)
  if (parsed.empty) return '-'
  const second = isBrowserUserAgentKind(parsed.kind) ? parsed.osLabel : parsed.kindText
  return second ? `${parsed.label} · ${second}` : parsed.label
}
