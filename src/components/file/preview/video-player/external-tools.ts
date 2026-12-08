export interface ExternalTool {
  key: string
  name: string
  icon: string
  tooltip: string
  type: 'download' | 'player'
  getUrl: (_videoUrl: string, _videoName: string) => string
}

export const downloadTools: ExternalTool[] = [
  {
    key: 'download',
    name: '下载',
    icon: 'video-download.png',
    tooltip: '直接下载',
    type: 'download',
    getUrl: (url) => url,
  },
  {
    key: 'thunder',
    name: '迅雷',
    icon: 'video-thunder.png',
    tooltip: '使用迅雷下载',
    type: 'download',
    getUrl: (url) => `thunder://${btoa('AA' + url + 'ZZ')}`,
  },
  {
    key: 'motrix',
    name: 'Motrix',
    icon: 'video-motrix.png',
    tooltip: '使用 Motrix 下载',
    type: 'download',
    getUrl: (url, name) =>
      `motrix://new-task?uri=${encodeURIComponent(url)}&out=${encodeURIComponent(name)}`,
  },
]

export const playerTools: ExternalTool[] = [
  {
    key: 'potplayer',
    name: 'PotPlayer',
    icon: 'video-potplayer.png',
    tooltip: '使用 PotPlayer 播放',
    type: 'player',
    getUrl: (url) => `potplayer://${url}`,
  },
  {
    key: 'iina',
    name: 'IINA',
    icon: 'video-iina.png',
    tooltip: '使用 IINA 播放',
    type: 'player',
    getUrl: (url) => `iina://weblink?url=${encodeURIComponent(url)}`,
  },
  {
    key: 'vlc',
    name: 'VLC',
    icon: 'video-vlc.png',
    tooltip: '使用 VLC 播放',
    type: 'player',
    getUrl: (url) => `vlc://${url}`,
  },
  {
    key: 'nplayer',
    name: 'nPlayer',
    icon: 'video-nplayer.png',
    tooltip: '使用 nPlayer 播放',
    type: 'player',
    getUrl: (url) => `nplayer-${url}`,
  },
  {
    key: 'mxplayer',
    name: 'MXPlayer',
    icon: 'video-mxplayer.png',
    tooltip: '使用 MXPlayer(Free) 播放',
    type: 'player',
    getUrl: (url, name) =>
      `intent:${url}#Intent;package=com.mxtech.videoplayer.ad;S.title=${name};end`,
  },
  {
    key: 'mxplayer-pro',
    name: 'MXPlayer Pro',
    icon: 'video-mxplayer-pro.png',
    tooltip: '使用 MXPlayer(Pro) 播放',
    type: 'player',
    getUrl: (url, name) =>
      `intent:${url}#Intent;package=com.mxtech.videoplayer.pro;S.title=${name};end`,
  },
]

export function openExternalTool(tool: ExternalTool, videoUrl: string, videoName: string): void {
  const targetUrl = tool.getUrl(videoUrl, videoName)
  window.location.href = targetUrl
}
