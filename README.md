<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://zfile.vip/assets/logo/zfile-horizontal.dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="https://zfile.vip/assets/logo/zfile-horizontal.svg" />
  <img alt="ZFile" src="https://zfile.vip/assets/logo/zfile-horizontal.svg" height="80" />
</picture>

<br /><br />

**ZFile 在线网盘系统的现代 Web 前端，覆盖文件前台、多格式预览画廊与管理后台**

[![Release](https://img.shields.io/github/v/release/zfile-dev/zfile-vue?style=flat-square&color=2563eb)](https://github.com/zfile-dev/zfile-vue/releases)
[![License](https://img.shields.io/github/license/zfile-dev/zfile-vue?style=flat-square&color=10b981)](LICENSE)
[![Vue](https://img.shields.io/badge/Vue-3.5-42b883?style=flat-square)](package.json)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?style=flat-square)](package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?style=flat-square)](package.json)
[![Stars](https://img.shields.io/github/stars/zfile-dev/zfile-vue?style=flat-square)](https://github.com/zfile-dev/zfile-vue/stargazers)

[官方网站](https://zfile.vip)&ensp;·&ensp;[在线演示](https://demo.zfile.vip)&ensp;·&ensp;[后端源码](https://github.com/zfile-dev/zfile)&ensp;·&ensp;[使用文档](https://docs.zfile.vip)&ensp;·&ensp;[交流社区](https://bbs.zfile.vip)

</div>

> [!NOTE]
> 本仓库为 ZFile 开源版前端源码，提取自完整版的免费功能并按 [MIT 许可证](LICENSE)分发，需搭配同版本的 [ZFile 后端](https://github.com/zfile-dev/zfile)运行。
> 正式发行版的功能与安装包交付内容以[官方网站](https://zfile.vip)为准。

---

## 界面预览

<table>
  <tr>
    <td align="center" width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="https://zfile.vip/assets/zoom/preview/document/office-preview.dark.webp" />
        <source media="(prefers-color-scheme: light)" srcset="https://zfile.vip/assets/zoom/preview/document/office-preview.webp" />
        <img src="https://zfile.vip/assets/zoom/preview/document/office-preview.webp" alt="Excel 表格预览" />
      </picture>
      <br /><sub>Excel 表格在线预览</sub>
    </td>
    <td align="center" width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="https://zfile.vip/assets/zoom/preview/media-preview/gallery.dark.webp" />
        <source media="(prefers-color-scheme: light)" srcset="https://zfile.vip/assets/zoom/preview/media-preview/gallery.webp" />
        <img src="https://zfile.vip/assets/zoom/preview/media-preview/gallery.webp" alt="画廊模式" />
      </picture>
      <br /><sub>自定义列数与间距的瀑布流画廊</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="https://zfile.vip/assets/zoom/preview/media-preview/music-preview.dark.webp" />
        <source media="(prefers-color-scheme: light)" srcset="https://zfile.vip/assets/zoom/preview/media-preview/music-preview.webp" />
        <img src="https://zfile.vip/assets/zoom/preview/media-preview/music-preview.webp" alt="沉浸式音乐播放器" />
      </picture>
      <br /><sub>沉浸式音乐播放器</sub>
    </td>
    <td align="center" width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="https://zfile.vip/assets/zoom/preview/media-preview/3d-preview.dark.webp" />
        <source media="(prefers-color-scheme: light)" srcset="https://zfile.vip/assets/zoom/preview/media-preview/3d-preview.webp" />
        <img src="https://zfile.vip/assets/zoom/preview/media-preview/3d-preview.webp" alt="3D 模型预览" />
      </picture>
      <br /><sub>3D 模型在线预览</sub>
    </td>
  </tr>
</table>

---

## 前端亮点

- **桌面级文件交互**：支持拖拽与 `Ctrl + V` 粘贴上传文件/文件夹、框选批量操作、右键菜单及常用快捷键（`Ctrl + A` / `Shift` / `Delete` / `Backspace`）。
- **大文件分片与断点续传**：大文件自动分片上传，支持暂停、恢复及网络中断后续传。
- **多端兼容与 PWA**：兼容桌面端与移动端浏览器，支持 PWA 安装，覆盖文件前台、分享页、安装引导与管理后台。

### 内置在线预览能力

| 类别       | 预览体验                                                                                      |
| ---------- | --------------------------------------------------------------------------------------------- |
| 图片与画廊 | 瀑布流画廊模式（支持自定义列数、间距与长图裁切）、全屏缩放、缩略图切换与键盘浏览              |
| 视频与音频 | 在线视频播放（支持流媒体、弹幕、画中画及调用本地播放器）；沉浸式音乐播放与歌词、曲目信息展示  |
| 文本与代码 | 代码语法高亮与在线编辑，自动识别文件编码与语言                                                |
| 文档与办公 | 在线阅读 PDF（带缩略图与目录导航）、Markdown 渲染（含目录大纲、公式与图表）及常见办公文档预览 |
| 3D 与网页  | 支持常见 3D 模型交互预览与网页文件直接浏览                                                    |

---

## 技术栈

| 分类       | 核心依赖                                                                         |
| ---------- | -------------------------------------------------------------------------------- |
| 框架与构建 | Vue 3.5 · Vite 8 · TypeScript 5.9 · Pinia · Vue Router 4                         |
| UI 与样式  | Element Plus · Tailwind CSS · Sass · Iconify（按需图标）                         |
| 预览与交互 | CodeMirror 6 · ArtPlayer · PDF.js · md-editor-v3 · Uppy / TUS · ECharts · VueUse |
| 质量保障   | Vitest · ESLint · Prettier · vue-tsc                                             |

浏览器最低支持范围：Chrome 99+ / Edge 99+ / Firefox 97+ / Safari 15.4+。

---

## 本地开发

> [!TIP]
> 环境要求：**Node.js >= 20.19.0**、**pnpm 10**（精确版本见 [package.json](package.json) 的 `engines` 与 `packageManager`，支持通过 Corepack 启用）。

1. **安装依赖**

   ```bash
   pnpm install --frozen-lockfile
   ```

   CI 环境可使用 `CI=true pnpm install --frozen-lockfile`。

2. **配置后端地址**

   先启动同版本 ZFile 后端，再修改 [public/zfile.config.json](public/zfile.config.json) 中的 `baseUrl` 指向后端服务地址（例如 `http://127.0.0.1:8080`）。

3. **启动开发服务器**

   ```bash
   pnpm dev
   ```

   启动后按终端输出地址访问（默认端口 `5173`）：

   | 页面         | 路径           |
   | ------------ | -------------- |
   | 用户前台     | `/`            |
   | 初始安装向导 | `/install`     |
   | 管理后台     | `/admin`       |
   | 文件分享页   | `/share/<key>` |

### 常用命令

| 命令                | 说明                                             |
| ------------------- | ------------------------------------------------ |
| `pnpm dev`          | 启动本地开发服务器                               |
| `pnpm build`        | 构建生产产物至 `dist/`                           |
| `pnpm preview`      | 本地预览生产构建结果                             |
| `pnpm typecheck`    | 执行 `vue-tsc` 类型检查                          |
| `pnpm lint`         | 运行 ESLint 代码检查（`pnpm lint:fix` 自动修复） |
| `pnpm format:check` | 检查 Prettier 格式（`pnpm format` 自动格式化）   |
| `pnpm test`         | 运行单元测试与组件测试                           |

---

## 配置与部署

[public/zfile.config.json](public/zfile.config.json) 为运行时配置文件，打包后修改 `dist/zfile.config.json` 即可生效，无需重新构建。常用项包括后端接口地址（`baseUrl`）、路由模式（`router.mode`）、画廊默认布局（`gallery`）、图片预览行为（`imagePreview`）及骨架屏选项（`skeleton`）。

### 同源整合部署（推荐）

将 `public/zfile.config.json` 中的 `baseUrl` 留空，执行 `pnpm build` 后把 `dist/` 中的全部内容复制到后端运行目录的 `static/` 下，即可由后端直接托管前端资源。

### 前后端分离部署

将 `dist/` 托管至 Nginx、CDN 或静态站点服务，并在 `dist/zfile.config.json` 中填写后端地址（`baseUrl`）。使用 `history` 路由模式时需配置单页应用回退：

<details>
<summary>展开查看 Nginx History 路由配置示例</summary>

```nginx
server {
    listen 80;
    server_name your-domain.example;
    root /var/www/zfile-web;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

</details>

---

## 目录结构

```text
src/
├── api/          # 后端接口定义
├── components/   # 通用组件与多格式文件预览器（file/preview/ 等）
├── composables/  # 组合式逻辑封装
├── extensions/   # 扩展点注册机制
├── http/         # Axios 实例与拦截器
├── layouts/      # 前台与管理后台布局
├── pages/        # 基于文件系统的页面路由（前台、安装、分享、后台）
├── stores/       # Pinia 状态管理
├── styles/       # 全局样式与设计令牌
├── types/        # TypeScript 类型声明
└── utils/        # 工具函数
```

---

## 相关仓库与许可

- 后端仓库：[zfile-dev/zfile](https://github.com/zfile-dev/zfile)
- 问题反馈：[GitHub Issues](https://github.com/zfile-dev/zfile-vue/issues) · [安全策略](https://github.com/zfile-dev/zfile/blob/main/.github/SECURITY.md)
- 开源协议：[MIT License](LICENSE)
