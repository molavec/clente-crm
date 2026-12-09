// Datos de la sesión de nuxt-auth-utils (cookie sellada). Solo lo necesario para
// identificar al usuario: el resto se lee de la base en cada petición (getCurrentUser).
declare module '#auth-utils' {
  interface User {
    id: string
    name: string
    email: string
  }

  interface UserSession {
    loggedInAt: number
  }
}

export {}
