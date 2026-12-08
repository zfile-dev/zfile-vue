import { getExtension } from '~/extensions/registry'
import type { LoginMethodContext } from '~/types/extension'

export default function useLoginMethod(context: LoginMethodContext) {
  return getExtension('loginMethod')?.(context)
}
