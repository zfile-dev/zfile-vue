import { fileSizeFormat } from '~/utils'

export interface SpeedWindow {
  time: number
  loaded: number
}

export function calculateUploadSpeed(
  speedWindow: SpeedWindow[],
  loaded: number,
  startTime: number
): string {
  const now = Date.now()

  speedWindow.push({
    time: now,
    loaded,
  })

  const cutoff = now - 3000
  while (speedWindow.length > 1 && speedWindow[0].time < cutoff) {
    speedWindow.shift()
  }

  const first = speedWindow[0]
  const last = speedWindow[speedWindow.length - 1]
  let deltaBytes = last.loaded - first.loaded
  let deltaTime = last.time - first.time

  if (deltaBytes <= 0 || deltaTime <= 0) {
    const totalTime = now - startTime
    if (totalTime <= 0) {
      return '-'
    }
    deltaBytes = loaded
    deltaTime = totalTime
  }

  return fileSizeFormat(Math.round((deltaBytes / deltaTime) * 1000))
}
