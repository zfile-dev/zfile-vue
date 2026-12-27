import type { ReleaseGuide } from '~/types/admin/release-guide'

const release: ReleaseGuide = {
  version: '5.1.6',
  features: [
    {
      title: '按目录组织存储源',
      description: '将存储源挂载到「/影视/电影」这样的多级目录，原来的别名链接仍可使用。',
      action: '选择存储源',
      illustration: 'mount',
      path: '/admin/storage-list',
      query: { field: 'mountPath' },
      selector: '[data-guide-storage]',
      hint: '点击存储源名称，或添加存储源，在基本信息里设置挂载路径。',
    },
    {
      title: '在独立页面预览文件',
      description: '开启后，可复制浏览器地址再次打开预览。访问者仍需拥有预览权限。',
      action: '设置预览',
      illustration: 'preview',
      path: '/admin/view-setting',
      query: { tab: 'preview' },
      selector: '#view-setting-previewer [data-setting-item]',
      hint: '开启并保存后，文件将在当前标签页中打开。',
    },
    {
      title: '自定义文件图标',
      description: '按后缀指定图标，导入 SVG 图标包，预览浅色和深色模式下的效果。',
      action: '管理图标',
      illustration: 'icons',
      path: '/admin/view-setting',
      query: { tab: 'icons' },
      selector: '#view-setting-icons [data-setting-item]',
      hint: '从「图标包」导入图标，或选择文件类型单独编辑。',
    },
    {
      title: '通过 MCP 连接 AI 助手',
      description: '为每个客户端创建独立密钥，按需授权文件查询、读取和管理操作。',
      action: '配置 MCP',
      illustration: 'mcp',
      path: '/admin/mcp-setting',
      selector: '[data-segment-value="settings"]',
      hint: '在服务设置中启用 MCP 并保存，再为客户端创建密钥。',
    },
  ],
}

export default release
