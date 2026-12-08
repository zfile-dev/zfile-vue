import type { UploadAdapterContext } from '../types'
import { uploadEmptyFileReq } from '~/api/home/file-operator'

export const uploadEmptyFile = (ctx: UploadAdapterContext) => {
  uploadEmptyFileReq({
    storageKey: ctx.storageKey,
    path: ctx.uploadPath,
    name: ctx.task.name,
    conflictStrategy: ctx.task.conflictStrategy || 'overwrite',
  })
    .then(() => ctx.onSuccess())
    .catch((err: unknown) => ctx.onError(err))
}
