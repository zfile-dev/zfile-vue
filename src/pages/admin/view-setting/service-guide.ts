export const ONLYOFFICE_JWT_COMMAND =
  "docker exec onlyoffice /var/www/onlyoffice/documentserver/npm/json -f /etc/onlyoffice/documentserver/local.json 'services.CoAuthoring.secret.session.string'"

export const ONLYOFFICE_RUN_COMMAND = [
  'docker run -d --restart=always --name onlyoffice \\',
  '  -p 8081:80 \\',
  '  -v /app/onlyoffice/DocumentServer/logs:/var/log/onlyoffice \\',
  '  -v /app/onlyoffice/DocumentServer/data:/var/www/onlyoffice/Data \\',
  '  -v /app/onlyoffice/DocumentServer/lib:/var/lib/onlyoffice \\',
  '  -v /app/onlyoffice/DocumentServer/db:/var/lib/postgresql \\',
  '  onlyoffice/documentserver:latest',
].join('\n')

export const PROXY_CONFIG = [
  'proxy_http_version 1.1;',
  'proxy_set_header Upgrade $http_upgrade;',
  'proxy_set_header Connection "upgrade";',
  'proxy_set_header X-Forwarded-Proto $scheme;',
].join('\n')

export const KK_FILE_VIEW_URL_ERROR = '地址需以 http:// 或 https:// 开头。'

export const isKkFileViewUrlInvalid = (url?: string | null) => {
  const value = (url || '').trim()
  return !!value && !/^https?:\/\//i.test(value)
}
