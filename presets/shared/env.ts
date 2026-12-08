import { loadEnv } from 'vite'

const { NODE_ENV } = process.env

export const isDevelopment = NODE_ENV === 'development'

export const isProduction = NODE_ENV === 'production'

const stringToBoolean = (v?: string) => {
  return v === 'true'
}

const useEnv = () => {
  const env = isProduction ? loadEnv('production', '.') : loadEnv('development', '.')

  const {
    VITE_APP_TITLE,
    VITE_APP_API_AUTO_IMPORT,
    VITE_APP_DEV_TOOLS,
    VITE_APP_BUILD_VISUALIZER,
    VITE_APP_BUILD_CSS_SPLIT,
    VITE_APP_BUILD_SOURCEMAP,
  } = env

  const newEnv = {
    VITE_APP_TITLE,
    VITE_APP_API_AUTO_IMPORT: stringToBoolean(VITE_APP_API_AUTO_IMPORT),
    VITE_APP_DEV_TOOLS: stringToBoolean(VITE_APP_DEV_TOOLS),
    VITE_APP_BUILD_VISUALIZER: stringToBoolean(VITE_APP_BUILD_VISUALIZER),
    VITE_APP_BUILD_CSS_SPLIT: stringToBoolean(VITE_APP_BUILD_CSS_SPLIT),
    VITE_APP_BUILD_SOURCEMAP: stringToBoolean(VITE_APP_BUILD_SOURCEMAP),
  }
  return newEnv
}

export const env = useEnv()
