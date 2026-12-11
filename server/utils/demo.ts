// Demo pública (NUXT_DEMO_MODE): sin MCP y con reinicio diario de datos (docs/demo-vercel.md)
export const isDemoMode = () => useRuntimeConfig().demoMode === true
