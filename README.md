# ZFile 前端

GitHub 上的开源前端从 ZFile 完整版中提取免费功能，仅供学习参考。正式发行版的功能和交付内容以官网发布为准。

项目使用 Vue 3、Vite、TypeScript、Pinia、Vue Router、Element Plus 和 Tailwind CSS。

[在线预览](https://zfile.vip/) · [后端仓库](https://github.com/zfile-dev/zfile)

## 本地开发

Node.js 和 pnpm 版本见 [package.json](package.json) 的 `engines` 和 `packageManager`。

1. 运行 `pnpm install --frozen-lockfile` 安装依赖。CI 环境使用 `CI=true pnpm install --frozen-lockfile`。
2. 启动 ZFile 后端，在 [public/zfile.config.json](public/zfile.config.json) 中把 `baseUrl` 设为后端地址。
3. 运行 `pnpm dev`，以终端输出为准访问前端。用户前台为 `/`，初始安装为 `/install`，管理后台为 `/admin`。

生产构建使用 `pnpm build`。与后端同源部署时，将 `baseUrl` 留空，把 `dist/` 中的内容复制到后端运行目录的 `static/`。
