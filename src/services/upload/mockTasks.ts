import type { UploadTask } from './types'

type BuildUploadMockTasksOptions = {
  startIndex?: number
  now?: number
}

const createMockFile = (name: string) => {
  try {
    return new File([new Blob(['mock'])], name)
  } catch (_) {
    return { name } as unknown as File
  }
}

const makeTask = (
  index: number,
  now: number,
  payload: Partial<UploadTask> & Pick<UploadTask, 'name' | 'status' | 'uploadPath'>
): UploadTask => {
  const file = createMockFile(payload.name)
  const base: UploadTask = {
    index,
    file,
    name: payload.name,
    size: payload.size ?? 1024 * 1024,
    loaded: payload.loaded ?? 0,
    progress: payload.progress ?? 0,
    speed: payload.speed ?? '-',
    status: payload.status,
    paused: payload.paused ?? false,
    startTime: payload.startTime ?? now,
    endTime: payload.endTime,
    msg: payload.msg ?? '',
    uploadBasePath: payload.uploadBasePath,
    uploadPath: payload.uploadPath,
    transport: payload.transport ?? 'PROXY',
    isResumable: payload.isResumable ?? false,
    isProxyUpload: payload.isProxyUpload ?? false,
    silent: true,
  }
  return { ...base, ...payload }
}

export const buildUploadMockTasks = (options: BuildUploadMockTasksOptions = {}) => {
  const now = options.now ?? Date.now()
  let index = options.startIndex ?? 0

  const tasks: UploadTask[] = [
    makeTask(index++, now, {
      name: '演示-断点续传-上传中.mp4',
      status: 'uploading',
      transport: 'S3',
      isResumable: true,
      size: 1024 * 1024 * 900,
      loaded: 1024 * 1024 * 360,
      progress: 40,
      speed: '6.8MB',
      startTime: now - 26_000,
      uploadPath: '/mock/video',
      msg: '',
    }),
    makeTask(index++, now, {
      name: '演示-普通上传-上传中.zip',
      status: 'uploading',
      transport: 'PROXY',
      isResumable: false,
      size: 1024 * 1024 * 120,
      loaded: 1024 * 1024 * 84,
      progress: 70,
      speed: '1.2MB',
      startTime: now - 18_000,
      uploadPath: '/mock/pack',
      msg: '',
    }),
    makeTask(index++, now, {
      name: '演示-中转中-服务器处理中.iso',
      status: 'uploading',
      transport: 'PROXY',
      isResumable: false,
      isProxyUpload: true,
      size: 1024 * 1024 * 1500,
      loaded: 1024 * 1024 * 1500,
      progress: 100,
      speed: '-',
      startTime: now - 45_000,
      uploadPath: '/mock/proxy',
      msg: '上传完成，服务器中转中…',
    }),
    makeTask(index++, now, {
      name: '演示-等待上传-长文件名用于测试移动端换行与截断效果-2025-12-13.pdf',
      status: 'waiting',
      transport: 'MICROSOFT',
      isResumable: true,
      size: 1024 * 1024 * 38,
      progress: 0,
      speed: '-',
      startTime: now - 3_000,
      uploadPath: '/mock/docs',
      msg: '等待上传…',
    }),
    makeTask(index++, now, {
      name: '演示-已暂停.png',
      status: 'waiting',
      paused: true,
      transport: 'S3',
      isResumable: true,
      size: 1024 * 1024 * 8,
      loaded: 1024 * 1024 * 2,
      progress: 25,
      speed: '-',
      startTime: now - 8_000,
      uploadPath: '/mock/images',
      msg: '已暂停',
    }),
    makeTask(index++, now, {
      name: '演示-已完成.docx',
      status: 'finished',
      transport: 'UPYUN',
      isResumable: true,
      size: 1024 * 1024 * 6,
      loaded: 1024 * 1024 * 6,
      progress: 100,
      speed: '-',
      startTime: now - 22_000,
      endTime: now - 10_000,
      uploadPath: '/mock/office',
      msg: '上传成功',
    }),
    makeTask(index++, now, {
      name: '演示-失败-网络异常.mov',
      status: 'error',
      transport: 'S3',
      isResumable: true,
      size: 1024 * 1024 * 240,
      loaded: 1024 * 1024 * 24,
      progress: 10,
      speed: '-',
      startTime: now - 12_000,
      endTime: now - 2_000,
      uploadPath: '/mock/error',
      msg: '上传失败：网络异常，请稍后重试',
    }),
  ]

  return {
    tasks,
    nextIndex: index,
  }
}
