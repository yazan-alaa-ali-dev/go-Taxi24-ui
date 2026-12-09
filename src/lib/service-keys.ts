import type { ServiceKey, ServiceKeyOrigin, ServiceKeyScope } from '@/api/service-keys'
import { toApiError } from '@/lib/api-error'
import { MAX_SERVER_MESSAGE } from '@/lib/auth-messages'
import { API_PREFIX } from '@/lib/url'

/**
 * The pure half of the service-keys surface: status, validation, expiry and
 * error copy. No React, no store, no request — so every rule the guide states
 * (`docs/service-keys-frontend-guide.md`) can be asserted in a test.
 *
 * The surface's copy is Arabic and rendered right-to-left, per the guide; the
 * rest of the panel is not touched.
 */

/** At most this many active keys per account (§4.1); the 11th is `409 SERVICE_KEY_LIMIT`. */
export const MAX_ACTIVE_KEYS = 10

/** `name` is 1–64 characters (§2.1). */
export const NAME_MAX = 64

/** A key whose expiry falls within this window is "expiring soon" (§3). */
const EXPIRING_SOON_MS = 7 * 24 * 60 * 60 * 1000

export const SCOPE_LABELS: Record<ServiceKeyScope, string> = {
  'messages.send': 'إرسال رسائل نصية عادية.',
  'otp.send': 'إرسال رموز تحقق OTP.',
  'otp.verify': 'التحقق من رمز OTP أدخله المستخدم.',
}

export const ORIGIN_LABELS: Record<ServiceKeyOrigin, { title: string; hint: string }> = {
  system: { title: 'نظام (system)', hint: 'تكامل نظامي عادي؛ الرسائل تظهر بمصدر api.' },
  ai_agent: {
    title: 'وكيل ذكي (ai_agent)',
    hint: 'الرسائل تُوسَم بأنها من AI agent داخل المحادثات.',
  },
}

// ---------------------------------------------------------------------------
// Status (§3) — "expired" is computed here, never reported by the server.
// ---------------------------------------------------------------------------

export type KeyBadge = 'revoked' | 'expired' | 'expiring' | 'active'

export const BADGE_LABELS: Record<KeyBadge, string> = {
  revoked: 'ملغى',
  expired: 'منتهي الصلاحية',
  expiring: 'ينتهي قريباً',
  active: 'فعّال',
}

export function keyBadge(key: Pick<ServiceKey, 'status' | 'expires_at'>, now: number): KeyBadge {
  if (key.status === 'revoked') return 'revoked'
  if (key.expires_at) {
    const expires = new Date(key.expires_at).getTime()
    if (!Number.isNaN(expires)) {
      if (expires <= now) return 'expired'
      if (expires - now <= EXPIRING_SOON_MS) return 'expiring'
    }
  }
  return 'active'
}

/**
 * Keys that still work: not revoked and not past their expiry. This is what the
 * `X / 10` counter shows and what disables the create button. An expired key is
 * still `status: active` on the wire; whether the server counts it towards the
 * limit is not stated, and the `409` copy covers that case either way.
 */
export function liveKeyCount(keys: readonly ServiceKey[], now: number): number {
  return keys.filter((key) => {
    const badge = keyBadge(key, now)
    return badge === 'active' || badge === 'expiring'
  }).length
}

// ---------------------------------------------------------------------------
// Validation (§2.1)
// ---------------------------------------------------------------------------

/** Characters, not UTF-16 units, so an Arabic or emoji name counts as it reads. */
export function nameLength(name: string): number {
  return [...name].length
}

/** Control characters — newlines and tabs included — are not printable. */
const NON_PRINTABLE = /\p{Cc}/u

/** `null` when the name is acceptable, otherwise the reason in Arabic. */
export function nameError(name: string): string | null {
  const length = nameLength(name)
  if (length === 0) return 'الاسم مطلوب.'
  if (length > NAME_MAX) return `الاسم أطول من ${NAME_MAX} حرفاً.`
  if (NON_PRINTABLE.test(name)) return 'الاسم يحتوي أحرفاً غير قابلة للطباعة أو أسطراً جديدة.'
  return null
}

// ---------------------------------------------------------------------------
// Expiry (§4.3) — always sent as a UTC RFC 3339 string, or null.
// ---------------------------------------------------------------------------

export type ExpiryChoice = 'never' | '30d' | '90d' | '365d' | 'custom'

export const EXPIRY_LABELS: Record<ExpiryChoice, string> = {
  never: 'بلا انتهاء',
  '30d': '30 يوماً',
  '90d': '90 يوماً',
  '365d': 'سنة',
  custom: 'تاريخ مخصص',
}

const DAYS: Record<'30d' | '90d' | '365d', number> = { '30d': 30, '90d': 90, '365d': 365 }

function toRfc3339(date: Date): string {
  // Whole seconds: valid RFC 3339 either way, and shorter on the wire.
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z')
}

/**
 * The `expires_at` to send. `custom` is the value of a `datetime-local` input,
 * read in the browser's own time zone and converted to UTC.
 *
 * Returns `{ error }` for a custom date that is missing, unreadable or not in the
 * future — the server rejects a past date too, but the guide asks for it to be
 * caught before sending (§8).
 */
export function expiryToIso(
  choice: ExpiryChoice,
  custom: string,
  now: number,
): { value: string | null } | { error: string } {
  if (choice === 'never') return { value: null }
  if (choice === 'custom') {
    if (!custom) return { error: 'اختر تاريخ الانتهاء.' }
    const date = new Date(custom)
    if (Number.isNaN(date.getTime())) return { error: 'تاريخ الانتهاء غير صالح.' }
    if (date.getTime() <= now) return { error: 'تاريخ الانتهاء يجب أن يكون في المستقبل.' }
    return { value: toRfc3339(date) }
  }
  return { value: toRfc3339(new Date(now + DAYS[choice] * 24 * 60 * 60 * 1000)) }
}

// ---------------------------------------------------------------------------
// Display
// ---------------------------------------------------------------------------

const dateFormat = new Intl.DateTimeFormat('ar', { dateStyle: 'medium', timeStyle: 'short' })
const relativeFormat = new Intl.RelativeTimeFormat('ar', { numeric: 'auto' })

export function formatKeyDate(iso: string | null, whenNull: string): string {
  if (!iso) return whenNull
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? iso : dateFormat.format(date)
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
]

/**
 * `last_used_at` as relative time (§3). The server throttles that write to about
 * a minute, so anything under a minute reads as "now" rather than in seconds.
 */
export function relativeTime(iso: string | null, now: number): string {
  if (!iso) return 'لم يُستخدم بعد'
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return iso
  const seconds = Math.round((then - now) / 1000)
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) return relativeFormat.format(Math.round(seconds / size), unit)
  }
  return 'الآن'
}

/**
 * The base URL an external system calls (§7): this page's origin plus the same
 * prefix this panel's own requests use, which the deployment maps onto the
 * server's `APP_BASE_PATH`.
 */
export function integrationBaseUrl(location: { origin: string } = window.location): string {
  return `${location.origin.replace(/\/+$/, '')}${API_PREFIX}`
}

// ---------------------------------------------------------------------------
// Errors (§6)
// ---------------------------------------------------------------------------

export const NOT_CONFIGURED_CODE = 'SERVICE_KEYS_NOT_CONFIGURED'

function capped(message: string): string {
  const trimmed = message.trim()
  return trimmed.length <= MAX_SERVER_MESSAGE ? trimmed : `${trimmed.slice(0, MAX_SERVER_MESSAGE)}…`
}

/**
 * The Arabic message for a failed service-key request. Code first, status
 * second: a `503` from a proxy carries no `SERVICE_KEYS_NOT_CONFIGURED` code and
 * must not be reported as the feature being switched off.
 *
 * A `401` needs no action here — `src/lib/http.ts` already attempts one refresh
 * and ends the session, which returns the user to the sign-in screen.
 */
export function serviceKeyErrorMessage(error: unknown): string {
  const { status, code, message } = toApiError(error)
  switch (code) {
    case 'INVALID_SERVICE_KEY_REQUEST': {
      const detail = capped(message)
      return detail ? `الطلب غير صالح: ${detail}` : 'الطلب غير صالح — راجع الحقول وأعد المحاولة.'
    }
    case 'UNAUTHENTICATED':
      return 'انتهت الجلسة — سجّل الدخول مرة أخرى.'
    case 'PERMISSION_DENIED':
      return 'لا تملك صلاحية إدارة المفاتيح أو منح هذا الـ scope.'
    case 'ACCOUNT_NOT_FOUND':
      return 'الحساب غير موجود — أعد تحميل القائمة.'
    case 'SERVICE_KEY_NOT_FOUND':
      return 'المفتاح غير موجود — أعد تحميل القائمة.'
    case 'SERVICE_KEY_LIMIT':
      return `وصلت للحد الأقصى (${MAX_ACTIVE_KEYS}) من المفاتيح الفعّالة — ألغِ مفتاحاً قديماً أولاً.`
    case NOT_CONFIGURED_CODE:
      return 'ميزة Service Keys غير مفعّلة على الـ server — تواصل مع مسؤول النظام.'
  }
  switch (status) {
    case 401:
      return 'انتهت الجلسة — سجّل الدخول مرة أخرى.'
    case 403:
      return 'لا تملك صلاحية لهذا الإجراء.'
    case 404:
      return 'العنصر المطلوب غير موجود — أعد تحميل القائمة.'
    case 0:
      return 'تعذّر الوصول إلى الـ server — تحقّق من الاتصال وأعد المحاولة.'
  }
  const detail = capped(message)
  return detail ? `تعذّر إكمال الطلب: ${detail}` : 'تعذّر إكمال الطلب، ولم يوضّح الـ server السبب.'
}

/** Whether a failed create means the feature is switched off on the server (§6). */
export function isNotConfigured(error: unknown): boolean {
  return toApiError(error).code === NOT_CONFIGURED_CODE
}
