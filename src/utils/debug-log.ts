export const devLog = (scope: string, ...args: unknown[]) => {
  if (import.meta.env.DEV) {
    console.info(`[${scope}]`, ...args)
  }
}
