import type { LogEntry, LogLevelName } from '~/types/admin/log'

const LEVELS: LogLevelName[] = ['TRACE', 'DEBUG', 'INFO', 'WARN', 'ERROR']

const STRUCTURED_PATTERN =
  /^\d{4}-\d{2}-\d{2} (\d{2}:\d{2}:\d{2}(?:\.\d{3})?)\s+(TRACE|DEBUG|INFO|WARN|ERROR)\s+\S*\s*---\s+(\[.*\])\s+(\S+)(?:\s+\d+)?\s+:\s?(.*)$/
const HEAD_PATTERN =
  /^\d{4}-\d{2}-\d{2} (\d{2}:\d{2}:\d{2}(?:\.\d{3})?)\s+(TRACE|DEBUG|INFO|WARN|ERROR)\b\s*(.*)$/
const BRACKET_PATTERN = /\[([^\]]*)\]/g

let nextId = 1

const createEntry = (patch: Partial<LogEntry>): LogEntry => ({
  id: nextId++,
  time: '',
  level: null,
  logger: '',
  thread: '',
  traceId: '',
  user: '',
  ip: '',
  message: '',
  stack: [],
  ...patch,
})

export const isLogLevelName = (value: string): value is LogLevelName =>
  (LEVELS as string[]).includes(value)

export const shortenLoggerName = (name: string) => {
  const parts = name.split('.')
  if (parts.length <= 1) return name
  const last = parts.pop()
  return `${parts.map((part) => part.charAt(0)).join('.')}.${last}`
}

export const appendLogLines = (entries: LogEntry[], lines: string[]): LogEntry[] => {
  const result = entries.slice()
  for (const raw of lines) {
    const line = raw.replace(/\r$/, '')
    if (line.trim() === '') continue
    const structured = line.match(STRUCTURED_PATTERN)
    if (structured) {
      const fields = Array.from(structured[3].matchAll(BRACKET_PATTERN), (match) => match[1].trim())
      const [traceId, user, ip] = fields.length >= 4 ? fields : []
      result.push(
        createEntry({
          time: structured[1],
          level: structured[2] as LogLevelName,
          traceId: traceId ?? '',
          user: user ?? '',
          ip: ip ?? '',
          thread: fields[fields.length - 1] ?? '',
          logger: structured[4],
          message: structured[5],
        })
      )
      continue
    }
    const head = line.match(HEAD_PATTERN)
    if (head) {
      result.push(createEntry({ time: head[1], level: head[2] as LogLevelName, message: head[3] }))
      continue
    }
    const last = result[result.length - 1]
    if (last && last.level) {
      result[result.length - 1] = { ...last, stack: [...last.stack, line.replace(/^\t/, '')] }
      continue
    }
    result.push(createEntry({ message: line }))
  }
  return result
}

export const logEntryText = (entry: LogEntry) =>
  [entry.message, entry.logger, entry.thread, entry.traceId, ...entry.stack].join('\n')

export const splitByKeyword = (text: string, keyword: string) => {
  if (!keyword) return [{ text, match: false }]
  const lower = text.toLowerCase()
  const target = keyword.toLowerCase()
  const parts: Array<{ text: string; match: boolean }> = []
  let cursor = 0
  let index = lower.indexOf(target)
  while (index !== -1) {
    if (index > cursor) parts.push({ text: text.slice(cursor, index), match: false })
    parts.push({ text: text.slice(index, index + target.length), match: true })
    cursor = index + target.length
    index = lower.indexOf(target, cursor)
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor), match: false })
  return parts
}
