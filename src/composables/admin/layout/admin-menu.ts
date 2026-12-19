import type { AdminSidebarMenuGroupData, AdminSidebarMenuItemData } from '~/types/admin-menu'
import { getExtensionContributions } from '~/extensions/registry'
import useEdition from '~/composables/useEdition'
import DocumentTextIcon from '~icons/heroicons/document-text'
import Cog8ToothIcon from '~icons/heroicons/cog-8-tooth'
import CircleStackIcon from '~icons/heroicons/circle-stack'
import EyeIcon from '~icons/heroicons/eye'
import UsersIcon from '~icons/heroicons/users'
import LinkIcon from '~icons/heroicons/link'
import ShareIcon from '~icons/heroicons/share'
import ClipboardDocumentListIcon from '~icons/heroicons/clipboard-document-list'
import QrCodeIcon from '~icons/heroicons/qr-code'
import FingerPrintIcon from '~icons/heroicons/finger-print'
import LockClosedIcon from '~icons/heroicons/lock-closed'
import CloudArrowUpIcon from '~icons/heroicons/cloud-arrow-up'
import ServerStackIcon from '~icons/heroicons/server-stack'
import SignalIcon from '~icons/heroicons/signal'
import GlobeAsiaAustraliaIcon from '~icons/heroicons/globe-asia-australia'
import Squares2x2Icon from '~icons/heroicons/squares-2x2'
import EnvelopeIcon from '~icons/heroicons/envelope'
import UserPlusIcon from '~icons/heroicons/user-plus'
import ShieldCheckIcon from '~icons/heroicons/shield-check'

interface AdminMenuOptions {
  dnsWarning?: boolean
}

const buildCoreAdminMenuGroups = (options: AdminMenuOptions): AdminSidebarMenuGroupData[] => [
  {
    title: '站点与存储',
    order: 100,
    items: [
      {
        id: 'dashboard',
        order: 100,
        name: '仪表盘',
        href: '/admin/dashboard',
        icon: Squares2x2Icon,
      },
      {
        id: 'site-setting',
        order: 200,
        name: '基础设置',
        href: '/admin/site-setting',
        icon: Cog8ToothIcon,
        keywords: ['站点设置', '基本设置'],
      },
      {
        id: 'storage-list',
        order: 300,
        name: '存储源管理',
        href: '/admin/storage-list',
        activePaths: [
          '/admin/storage-edit',
          '/admin/storage-filter',
          '/admin/storage-password',
          '/admin/storage-readme',
          '/admin/storage-permission',
        ],
        icon: CircleStackIcon,
        keywords: ['存储管理', '存储源'],
      },
      {
        id: 'view-setting',
        order: 400,
        name: '显示设置',
        href: '/admin/view-setting',
        icon: EyeIcon,
      },
      {
        id: 'upload-setting',
        order: 500,
        name: '上传设置',
        href: '/admin/upload-setting',
        icon: CloudArrowUpIcon,
      },
    ],
  },
  {
    title: '用户与安全',
    order: 200,
    items: [
      {
        id: 'user-list',
        order: 100,
        name: '用户与权限',
        href: '/admin/user-list',
        activePaths: ['/admin/user-edit'],
        icon: UsersIcon,
      },
      {
        id: 'registration',
        order: 200,
        name: '注册与账号来源',
        href: '/admin/registration',
        icon: UserPlusIcon,
        keywords: ['注册管理', '注册验证'],
      },
      {
        id: 'security-setting',
        order: 300,
        name: '登录安全',
        href: '/admin/security-setting',
        icon: LockClosedIcon,
        keywords: ['安全设置', '身份验证'],
      },
      {
        id: 'access-setting',
        order: 400,
        name: '访问控制',
        href: '/admin/access-setting',
        icon: ShieldCheckIcon,
        keywords: ['访客首页', '网站安全', '游客', '匿名访问'],
      },
      {
        id: 'sso',
        order: 500,
        name: '单点登录（OAuth2）',
        href: '/admin/sso',
        icon: FingerPrintIcon,
        keywords: ['SSO', 'OAuth2', 'OIDC', '第三方登录'],
      },
    ],
  },
  {
    title: '链接与分享',
    order: 300,
    items: [
      {
        id: 'download-link-setting',
        order: 100,
        name: '直/短链设置',
        href: '/admin/download-link/setting',
        icon: LinkIcon,
        keywords: ['直链', '短链'],
      },
      {
        id: 'download-link',
        order: 200,
        name: '短链管理',
        href: '/admin/download-link',
        icon: QrCodeIcon,
      },
      {
        id: 'share-link',
        order: 300,
        name: '分享管理',
        href: '/admin/share-link',
        icon: ShareIcon,
      },
    ],
  },
  {
    title: '网络与服务',
    order: 400,
    items: [
      {
        id: 'mail-setting',
        order: 100,
        name: '邮件服务',
        href: '/admin/mail-setting',
        icon: EnvelopeIcon,
        keywords: ['SMTP', '账号邮件', '邮件模板', '邮箱验证码'],
      },
      {
        id: 'dns-setting',
        order: 200,
        name: 'DNS 设置',
        href: '/admin/dns-setting',
        icon: SignalIcon,
        warning: options.dnsWarning,
      },
      {
        id: 'proxy-list',
        order: 300,
        name: '代理池管理',
        href: '/admin/proxy-list',
        icon: GlobeAsiaAustraliaIcon,
        keywords: ['网络代理'],
      },
      {
        id: 'mcp-setting',
        order: 400,
        name: 'MCP 服务',
        href: '/admin/mcp-setting',
        icon: ServerStackIcon,
        keywords: ['MCP', 'AI', 'Agent', 'API Key'],
      },
    ],
  },
  {
    title: '监控与日志',
    order: 500,
    items: [
      {
        id: 'download-log',
        order: 100,
        name: '下载日志',
        href: '/admin/download-link/log',
        icon: ClipboardDocumentListIcon,
      },
      {
        id: 'login-log',
        order: 200,
        name: '登录日志',
        href: '/admin/login-log',
        icon: DocumentTextIcon,
      },
      {
        id: 'log-monitor',
        order: 300,
        name: '运行日志',
        href: '/admin/log-monitor',
        icon: DocumentTextIcon,
        keywords: ['系统日志', '日志级别'],
      },
    ],
  },
]

const sortByOrder = <T extends { order?: number }>(list: T[]) =>
  [...list].sort(
    (a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER)
  )

const insertMenuItems = (
  items: AdminSidebarMenuItemData[],
  extraItems: AdminSidebarMenuItemData[],
  anchor: { before?: string; after?: string }
) => {
  const anchorHref = anchor.before ?? anchor.after
  if (!anchorHref) return sortByOrder([...items, ...extraItems])
  const anchorIndex = items.findIndex((item) => item.href === anchorHref)
  if (anchorIndex < 0) return sortByOrder([...items, ...extraItems])
  const index = anchor.before ? anchorIndex : anchorIndex + 1
  return [...items.slice(0, index), ...extraItems, ...items.slice(index)]
}

export const buildAdminMenuGroups = (options: AdminMenuOptions = {}) => {
  const groups = buildCoreAdminMenuGroups(options)
  for (const contribution of getExtensionContributions('adminMenu')) {
    const extraItems = contribution.items()
    const group = groups.find((item) => item.title === contribution.group)
    if (group) {
      if (contribution.groupOrder !== undefined) group.order = contribution.groupOrder
      if (contribution.hideTitle !== undefined) group.hideTitle = contribution.hideTitle
      if (contribution.divided !== undefined) group.divided = contribution.divided
      group.items = insertMenuItems(group.items, extraItems, contribution)
      continue
    }
    groups.push({
      title: contribution.group,
      order: contribution.groupOrder,
      hideTitle: contribution.hideTitle,
      divided: contribution.divided,
      items: sortByOrder(extraItems),
    })
  }
  return sortByOrder(groups)
}

const isMenuItemAvailable = (
  item: AdminSidebarMenuItemData,
  proAuthorized: boolean,
  maxAuthorized: boolean
) => !item.pro || item.allowUnauthorized || (item.proTier === 'max' ? maxAuthorized : proAuthorized)

export const markAdminMenuByProAuthorization = (groups: AdminSidebarMenuGroupData[]) => {
  const { proAuthorized, maxAuthorized } = useEdition()
  return groups.map((group) => ({
    ...group,
    items: group.items.map((item) =>
      isMenuItemAvailable(item, proAuthorized.value, maxAuthorized.value)
        ? item
        : { ...item, locked: true }
    ),
  }))
}

export const filterAdminMenuByProAuthorization = (groups: AdminSidebarMenuGroupData[]) => {
  const { proAuthorized, maxAuthorized } = useEdition()
  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        isMenuItemAvailable(item, proAuthorized.value, maxAuthorized.value)
      ),
    }))
    .filter((group) => group.items.length > 0)
}
