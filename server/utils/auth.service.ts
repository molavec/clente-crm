// Login de personas: email y contraseña, Google y la sesión (cookie sellada de nuxt-auth-utils).
// Solo con NUXT_PUBLIC_LOGIN_ENABLED; el usuario de cada petición lo resuelve getCurrentUser.
import type { H3Event } from 'h3'
import { and, eq, gt, isNull, sql } from 'drizzle-orm'
import type { AuthOptions } from '../../shared/types/auth'
import { hashResetToken } from '../database/password-reset'
import { users } from '../database/schema'

/** El mismo mensaje para email desconocido y contraseña errónea: no revela qué cuentas existen. */
const INVALID_LOGIN = 'Email o contraseña incorrectos.'

/** Duración de la sesión: 30 días. */
const SESSION_MAX_AGE = 60 * 60 * 24 * 30

const fail = (statusCode: number, statusMessage: string): never => {
  throw createError({ statusCode, statusMessage })
}

/** Reglas de NUXT_LOGIN_ALLOWED_EMAILS: '@dominio.cl' o 'persona@correo.com'. */
const allowedEmailRules = () =>
  useRuntimeConfig().login.allowedEmails.split(',').map((rule) => rule.trim().toLowerCase()).filter(Boolean)

/** ¿Puede registrarse (o crear su cuenta con Google) alguien con este email? */
export const isEmailAllowed = (email: string) => {
  const target = email.trim().toLowerCase()
  return allowedEmailRules().some((rule) => (rule.startsWith('@') ? target.endsWith(rule) : target === rule))
}

/** Lo que ofrece la pantalla de login. */
export const getAuthOptions = (): AuthOptions => {
  const { google } = useRuntimeConfig().oauth
  return { google: !!google.clientId && !!google.clientSecret, signup: allowedEmailRules().length > 0 }
}

/** Sin login activo, las rutas de login no existen. */
export const assertLoginEnabled = () => {
  if (!isAuthEnabled()) fail(404, 'El login no está activado.')
}

async function findUserByEmail(email: string) {
  const [user] = await useDb().select().from(users).where(eq(sql`lower(${users.email})`, email.toLowerCase()))
  return user ?? null
}

/** Un usuario de sistema (Agente MCP) o desactivado no entra. */
const assertCanLogIn = (user: UserRow) => {
  if (user.isSystem) fail(403, 'Esta cuenta no puede iniciar sesión.')
  if (user.disabledAt) fail(403, 'Tu cuenta está desactivada. Pide acceso a un administrador.')
}

export async function loginWithPassword(input: LoginInput) {
  const user = await findUserByEmail(input.email)
  if (!user?.passwordHash || !(await verifyPassword(user.passwordHash, input.password))) fail(401, INVALID_LOGIN)
  assertCanLogIn(user!)
  return user!
}

export async function signUpWithPassword(input: SignupInput) {
  if (!isEmailAllowed(input.email)) fail(403, 'Ese email no está habilitado para registrarse. Pide acceso a un administrador.')
  if (await findUserByEmail(input.email)) fail(409, 'Ya existe una cuenta con ese email. Inicia sesión.')
  const [user] = await useDb()
    .insert(users)
    .values({ name: input.name, email: input.email, passwordHash: await hashPassword(input.password) })
    .returning()
  return user!
}

/**
 * Usuario de una cuenta de Google: el ya enlazado (por `sub`), o el que tiene ese email
 * (se enlaza; así entra quien fue creado por el seed), o uno nuevo si el email está permitido.
 */
export async function findOrCreateGoogleUser(profile: { sub: string, email: string, name: string, emailVerified: boolean }) {
  if (!profile.emailVerified) fail(403, 'Tu email de Google no está verificado.')
  const db = useDb()

  const [linked] = await db.select().from(users).where(eq(users.googleSub, profile.sub))
  if (linked) {
    assertCanLogIn(linked)
    return linked
  }

  const byEmail = await findUserByEmail(profile.email)
  if (byEmail) {
    assertCanLogIn(byEmail)
    const [updated] = await db.update(users).set({ googleSub: profile.sub }).where(eq(users.id, byEmail.id)).returning()
    return updated!
  }

  if (!isEmailAllowed(profile.email)) fail(403, 'Ese email no está habilitado para entrar. Pide acceso a un administrador.')
  const [created] = await db
    .insert(users)
    .values({ name: profile.name || profile.email, email: profile.email.toLowerCase(), googleSub: profile.sub })
    .returning()
  return created!
}

/**
 * Cambia la contraseña propia; las sesiones abiertas antes dejan de valer (getCurrentUser).
 * Quien no tiene una (entró con Google) la define sin indicar la actual.
 */
export async function changePassword(user: UserRow, input: ChangePasswordInput) {
  if (isDemoMode()) fail(403, 'En la demo no se puede cambiar la contraseña.')
  if (user.passwordHash && !(await verifyPassword(user.passwordHash, input.currentPassword))) {
    fail(400, 'La contraseña actual no es correcta.')
  }
  await useDb()
    .update(users)
    .set({
      passwordHash: await hashPassword(input.password),
      passwordChangedAt: new Date(),
      resetTokenHash: null,
      resetTokenExpiresAt: null,
    })
    .where(eq(users.id, user.id))
}

/** Pone la contraseña con un enlace de restablecimiento. El UPDATE lo consume: sirve una sola vez. */
export async function resetPassword(input: ResetPasswordInput) {
  const [user] = await useDb()
    .update(users)
    .set({
      passwordHash: await hashPassword(input.password),
      passwordChangedAt: new Date(),
      resetTokenHash: null,
      resetTokenExpiresAt: null,
    })
    .where(and(
      eq(users.resetTokenHash, hashResetToken(input.token)),
      gt(users.resetTokenExpiresAt, new Date()),
      eq(users.isSystem, false),
      isNull(users.disabledAt),
    ))
    .returning({ email: users.email })
  if (!user) fail(400, 'El enlace no es válido o ya venció. Pide uno nuevo.')
  return user!
}

/** Abre la sesión (cookie) y anota el último ingreso. */
export async function startSession(event: H3Event, user: UserRow) {
  await replaceUserSession(
    event,
    { user: { id: user.id, name: user.name, email: user.email }, loggedInAt: Date.now() },
    { maxAge: SESSION_MAX_AGE },
  )
  await useDb().update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id))
  return { id: user.id, name: user.name, email: user.email }
}
