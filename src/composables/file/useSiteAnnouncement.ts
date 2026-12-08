import md5 from 'md5'
import MessageBox from '~/components/messageBox/messageBox'
import useStorageConfigStore from '~/stores/storage-config'
import { registerUserPreference } from '~/composables/user-preference/useUserPreferenceSync'

interface AnnouncementPreference {
  hash: string
  hidden: boolean
}

const preference = useStorage<AnnouncementPreference>('zfile-announcement-preference', {
  hash: '',
  hidden: false,
})
registerUserPreference({ key: 'zfile-announcement-preference', ref: preference })

export default function useSiteAnnouncement() {
  const storageConfigStore = useStorageConfigStore()

  const text = computed(() => {
    const { showAnnouncement, announcement } = storageConfigStore.globalConfig
    return showAnnouncement && announcement ? announcement : ''
  })
  const textHash = computed(() => (text.value ? md5(text.value) : ''))
  const dismissed = computed(
    () => Boolean(textHash.value) && preference.value.hash === textHash.value
  )
  const visible = computed(
    () => Boolean(textHash.value) && !(dismissed.value && preference.value.hidden)
  )

  const dismiss = async () => {
    if (dismissed.value) {
      preference.value = { hash: textHash.value, hidden: true }
      return
    }
    try {
      await MessageBox.confirm(
        '内容更新前不再自动显示，可点击顶部的公告按钮重新查看。',
        '关闭公告',
        {
          confirmButtonText: '不再显示',
          cancelButtonText: '取消',
        }
      )
    } catch {
      return
    }
    preference.value = { hash: textHash.value, hidden: true }
  }

  const toggle = () => {
    preference.value = { hash: textHash.value, hidden: visible.value }
  }

  return { text, visible, dismissed, dismiss, toggle }
}
