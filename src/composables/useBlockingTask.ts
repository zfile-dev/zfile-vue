import { computed, ref } from 'vue'

export type BlockingTaskVariant = 'pill' | 'card'

export interface BlockingTaskOptions {
  text: string
  hint?: string
  variant?: BlockingTaskVariant
}

export interface BlockingTaskEntry {
  id: number
  text: string
  hint?: string
  variant: BlockingTaskVariant
  visible: boolean
  finished: boolean
  startedAt: number
  shownAt: number
  elapsed: number
}

const SHOW_DELAY = 300
const MIN_VISIBLE = 500

const tasks = ref<BlockingTaskEntry[]>([])
let seq = 0

const removeEntry = (id: number) => {
  tasks.value = tasks.value.filter((item) => item.id !== id)
}

export const runBlockingTask = async <T>(
  task: () => Promise<T>,
  options: BlockingTaskOptions
): Promise<T> => {
  const entry = ref<BlockingTaskEntry>({
    id: ++seq,
    text: options.text,
    hint: options.hint,
    variant: options.variant ?? 'pill',
    visible: false,
    finished: false,
    startedAt: Date.now(),
    shownAt: 0,
    elapsed: 0,
  }).value
  tasks.value.push(entry)

  const showTimer = window.setTimeout(() => {
    entry.visible = true
    entry.shownAt = Date.now()
  }, SHOW_DELAY)
  const tickTimer = window.setInterval(() => {
    entry.elapsed = Math.floor((Date.now() - entry.startedAt) / 1000)
  }, 500)

  try {
    return await task()
  } finally {
    window.clearTimeout(showTimer)
    window.clearInterval(tickTimer)
    entry.finished = true
    const remain = entry.visible ? Math.max(0, MIN_VISIBLE - (Date.now() - entry.shownAt)) : 0
    window.setTimeout(() => removeEntry(entry.id), remain)
  }
}

export default function useBlockingTask() {
  const current = computed(() => {
    const last = tasks.value[tasks.value.length - 1]
    return last?.visible ? last : null
  })
  const locked = computed(() => tasks.value.some((item) => !item.finished))

  return {
    current,
    locked,
    runBlockingTask,
  }
}
