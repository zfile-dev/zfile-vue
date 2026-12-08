import type { InviteBatchVO, InviteCodeVO } from '~/api/admin/admin-registration'

export const isInviteBatchExpired = (batch: Pick<InviteBatchVO, 'expiresAt'>, now: number) =>
  batch.expiresAt !== null && new Date(batch.expiresAt.replace(' ', 'T')).getTime() <= now

export const countAvailableInviteUses = (batches: InviteBatchVO[], now: number) =>
  batches
    .filter((batch) => batch.enabled && !batch.exhausted && !isInviteBatchExpired(batch, now))
    .reduce((count, batch) => count + Math.max(0, batch.maxUseCount - batch.usedCount), 0)

export const inviteCodeStatus = (code: InviteCodeVO, batch: InviteBatchVO, now: number) => {
  if (code.revoked) return '已撤销'
  if (isInviteBatchExpired(batch, now)) return '已过期'
  if (!batch.enabled) return '批次已停用'
  if (code.exhausted) return '已耗尽'
  return '有效'
}
