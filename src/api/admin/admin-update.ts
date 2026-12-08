import axios from '~/http/request'

export interface UpdateSection {
  title: string
  proItems?: string[]
  items: string[]
}

export interface UpdateCheckResult {
  updateAvailable: boolean
  versionComparable: boolean
  currentVersionAhead: boolean
  currentVersion: string
  latestVersion: string
  releaseDate?: string | null
  title?: string | null
  summary?: string | null
  changelogUrl?: string | null
  downloadUrl?: string | null
  sections: UpdateSection[]
}

export const checkUpdateReq = (): Promise<ApiResponse<UpdateCheckResult>> => {
  return axios({
    url: '/api/admin/update/check',
    method: 'get',
    config: {
      showDefaultMsg: false,
    },
  })
}
