export interface BreadcrumbItem {
  name: string
  href: string
  /** 数据源字段：仅标记末段；当前段仍允许点击刷新。 */
  disable?: boolean
}
