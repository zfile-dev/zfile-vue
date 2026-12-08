const numberFormatter = new Intl.NumberFormat('zh-CN')

export const formatCount = (value: number) => numberFormatter.format(value)
