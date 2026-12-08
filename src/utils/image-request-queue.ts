import type { ImageRequestOptions } from '~/types/image-request'
import { galleryPreviewDefaults } from '~/utils/gallery-settings'

interface ImageRequestTask {
  options: ImageRequestOptions
  state: 'queued' | 'active' | 'finished' | 'cancelled'
  abort?: () => void
}

const priorities = { current: 3, visible: 2, preload: 1 }

export const createImageRequestQueue = (initialConcurrency: number) => {
  const queued: ImageRequestTask[] = []
  const active = new Set<ImageRequestTask>()
  let concurrency = 0
  let scheduled = false

  const schedule = () => {
    if (scheduled) return
    scheduled = true
    queueMicrotask(() => {
      scheduled = false
      drain()
    })
  }

  const finish = (task: ImageRequestTask) => {
    if (task.state !== 'active') return
    task.state = 'finished'
    active.delete(task)
    schedule()
  }

  const drain = () => {
    queued.sort((a, b) => priorities[b.options.priority] - priorities[a.options.priority])
    while (active.size < concurrency && queued.length > 0) {
      const task = queued.shift()!
      if (task.options.canStart && !task.options.canStart()) {
        task.state = 'cancelled'
        task.options.onSkip?.()
        continue
      }
      task.state = 'active'
      active.add(task)
      try {
        const abort = task.options.start(() => finish(task))
        if (abort) task.abort = abort
      } catch (error) {
        finish(task)
        throw error
      }
    }
  }

  const enqueue = (options: ImageRequestOptions) => {
    const task: ImageRequestTask = { options, state: 'queued' }
    queued.push(task)
    schedule()
    return () => {
      if (task.state === 'finished' || task.state === 'cancelled') return
      const wasActive = task.state === 'active'
      task.state = 'cancelled'
      if (wasActive) {
        task.abort?.()
        active.delete(task)
      } else {
        queued.splice(queued.indexOf(task), 1)
      }
      schedule()
    }
  }

  const setConcurrency = (value: number) => {
    if (!Number.isInteger(value) || value < 1) {
      throw new RangeError('图片加载并发数必须为正整数')
    }
    if (concurrency === value) return
    concurrency = value
    schedule()
  }

  setConcurrency(initialConcurrency)

  return { enqueue, setConcurrency }
}

export const imageRequestQueue = createImageRequestQueue(galleryPreviewDefaults.imageConcurrency)
