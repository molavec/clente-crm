// Estado del arranque (server/plugins/bootstrap.ts): /api/health responde 503 (Service Unavailable) hasta que termine.

let ready = false
let startupError: string | null = null

export const isAppReady = () => ready
export const getStartupError = () => startupError

export const markAppReady = () => {
  ready = true
}

export const markStartupFailed = (message: string) => {
  startupError = message
}
