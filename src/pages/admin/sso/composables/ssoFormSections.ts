import type { FormInstance } from 'element-plus'
import type { Ref } from 'vue'
import { ssoMappingFields } from '../ssoMeta'
import type { SsoProtocolType } from '~/composables/admin/sso/types'

export const revealSsoErrors = async (
  form: FormInstance | undefined,
  protocol: SsoProtocolType,
  sections: Ref<string[]>,
  advanced: string[]
) => {
  if (!form) return
  const errors = form.fields
    .filter((field) => field.validateState === 'error')
    .map((field) => String(field.prop))
  if (!errors.length) return
  const open = new Set(sections.value)
  if (ssoMappingFields(protocol).some((field) => errors.includes(field.key))) open.add('mapping')
  if (advanced.some((field) => errors.includes(field))) open.add('advanced')
  sections.value = [...open]
  await nextTick()
  form.scrollToField(errors[0])
}
