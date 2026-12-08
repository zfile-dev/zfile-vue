declare const __FRONT_GIT_SHA__: string
declare const __FRONT_COMMIT_TIME__: string
declare const __FRONT_BUILD_TIME__: string

interface Window {
  /** 后端渲染 index.html 时注入的运行中 ZFile 版本号。 */
  __ZFILE_VERSION__?: string
}
