import { createHmac, timingSafeEqual } from 'node:crypto'

export const ADMIN_COOKIE = 'hbp_admin'
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30 // 30 gün

function secret(): string | null {
  const pw = process.env.ADMIN_PASSWORD
  return pw && pw.length > 0 ? pw : null
}

function sign(payload: string, key: string) {
  return createHmac('sha256', `hbp-session:${key}`)
    .update(payload)
    .digest('base64url')
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a)
  const bb = Buffer.from(b)
  return ab.length === bb.length && timingSafeEqual(ab, bb)
}

export function isPasswordConfigured() {
  return secret() !== null
}

export function checkPassword(input: string) {
  const key = secret()
  if (!key) return false
  // Compare hashes so lengths always match.
  const a = createHmac('sha256', 'pw').update(input).digest('hex')
  const b = createHmac('sha256', 'pw').update(key).digest('hex')
  return safeEqual(a, b)
}

export function createSessionToken() {
  const key = secret()
  if (!key) throw new Error('not configured')
  const exp = String(Math.floor(Date.now() / 1000) + MAX_AGE_SECONDS)
  return `${exp}.${sign(exp, key)}`
}

export function verifySessionToken(token: string | undefined | null) {
  const key = secret()
  if (!key || !token) return false
  const [exp, sig] = token.split('.')
  if (!exp || !sig) return false
  if (Number(exp) * 1000 < Date.now()) return false
  return safeEqual(sig, sign(exp, key))
}

function readCookie(header: string | null, name: string) {
  if (!header) return undefined
  for (const part of header.split(';')) {
    const [k, ...rest] = part.trim().split('=')
    if (k === name) return decodeURIComponent(rest.join('='))
  }
  return undefined
}

export function isAdminRequest(request: Request) {
  return verifySessionToken(
    readCookie(request.headers.get('cookie'), ADMIN_COOKIE),
  )
}

export function sessionCookie(token: string) {
  return `${ADMIN_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${MAX_AGE_SECONDS}`
}

export function clearedSessionCookie() {
  return `${ADMIN_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`
}

export function unauthorized() {
  return Response.json(
    { error: 'Bu işlem sadece site sahibine açık.' },
    { status: 401 },
  )
}
