import type { ActivityLog, ActivityLogQuery, LogKind, LogLevel } from '@/api/activity-logs'
import { toApiError } from '@/lib/api-error'
import { MAX_SERVER_MESSAGE } from '@/lib/auth-messages'
import { displayText } from '@/lib/surfaces'

/**
 * The pure half of the activity log: whose records are read, which of them, and
 * what the screen says when there are none or when a request fails. No React, no
 * store, no request — so the rules of `docs/activity-logs-frontend-contract.md` can be
 * asserted in a test. "Outcomes" with a section number is
 * `docs/activity-logs-webhook-outcomes-contract.md`.
 *
 * The surface's copy is Arabic and rendered right-to-left, as the contract words it.
 */

export const LEVEL_LABELS: Record<LogLevel, string> = {
  error: 'خطأ',
  warn: 'تحذير',
  info: 'معلومة',
}

export const KIND_LABELS: Record<LogKind, string> = {
  request: 'طلب API',
  system: 'حدث من الـ server',
}

export const ACTOR_LABELS: Record<NonNullable<ActivityLog['actor_type']>, string> = {
  user: 'مستخدم',
  service_key: 'service key',
  anonymous: 'بدون تسجيل دخول',
}

export const LEVELS = Object.keys(LEVEL_LABELS) as LogLevel[]
export const KINDS = Object.keys(KIND_LABELS) as LogKind[]

/**
 * A record's value as it is shown: plain text, without the invisible characters that
 * reorder what is written around them, and "—" when the field does not apply (§4).
 * `max` is the server's own limit, so nothing it stored is cut here.
 */
export function recordText(value: string | number | null | undefined, max = 255): string {
  return displayText(value?.toString(), max) || '—'
}

/** Who sent the request: the name it had at the time, or else what kind of sender it was. */
export function actorText({ actor_name, actor_type }: ActivityLog): string {
  return recordText(actor_name ?? (actor_type && ACTOR_LABELS[actor_type]))
}

export function durationText(milliseconds: number | null): string {
  return milliseconds === null ? '—' : `${milliseconds} ms`
}

/**
 * Whose records to read (§2): `null` is every account's, an id is that account's
 * alone, and `undefined` is nobody's — an administrator who belongs to no account
 * has no list to ask for.
 */
export function logsSource(
  mayReadAll: boolean,
  ownAccountId: string | undefined,
): string | null | undefined {
  if (mayReadAll) return null
  return ownAccountId || undefined
}

// ---------------------------------------------------------------------------
// Filters, and the address that holds them
// ---------------------------------------------------------------------------

export type Preset = '1h' | '24h' | '7d' | '14d'

/** Shortest first, which is the order `widerPeriod` tries them in. */
const PRESET_HOURS: Record<Preset, number> = { '1h': 1, '24h': 24, '7d': 7 * 24, '14d': 14 * 24 }

export const PRESETS = Object.keys(PRESET_HOURS) as Preset[]

export const PRESET_LABELS: Record<Preset, string> = {
  '1h': 'آخر ساعة',
  '24h': 'آخر 24 ساعة',
  '7d': 'آخر 7 أيام',
  '14d': 'آخر 14 يوماً',
}

const DEFAULT_PERIOD: Preset = '24h'

/** A typed start and end, as UTC times. */
export type CustomPeriod = Pick<ActivityLogQuery, 'from' | 'to'>

/** What the user picked, named as the API names it, which is also how the address holds it. */
export interface LogFilters extends Omit<ActivityLogQuery, 'from' | 'to' | 'cursor'> {
  period: Preset | CustomPeriod
}

/**
 * The filters in the address. An unknown value counts as absent, so an old or
 * mistyped link still opens a list.
 *
 * The account filters exist only on the list of every account. For anybody else
 * they are dropped here, which keeps them out of the request and out of the next
 * address alike.
 */
export function readFilters(params: URLSearchParams, everyAccount: boolean): LogFilters {
  const text = (name: string) => params.get(name)?.trim() || undefined
  const oneOf = <T extends string>(name: string, known: readonly T[]) =>
    known.find((value) => value === params.get(name))
  const custom = customPeriod(params.get('from') ?? '', params.get('to') ?? '')
  const unassigned = (everyAccount && params.get('unassigned') === 'true') || undefined

  return {
    level: oneOf('level', LEVELS),
    kind: oneOf('kind', KINDS),
    error_code: text('error_code'),
    device_id: text('device_id'),
    request_id: text('request_id'),
    unassigned,
    account_id: everyAccount && !unassigned ? text('account_id') : undefined,
    period: 'error' in custom ? (oneOf('period', PRESETS) ?? DEFAULT_PERIOD) : custom,
  }
}

/** The address of these filters. It has no cursor and no open record. */
export function writeFilters({ period, ...filters }: LogFilters): URLSearchParams {
  const window =
    typeof period === 'object' ? period : { period: period === DEFAULT_PERIOD ? undefined : period }
  const params = new URLSearchParams()
  for (const [name, value] of Object.entries({ ...filters, ...window })) {
    if (value !== undefined) params.set(name, String(value))
  }
  return params
}

/**
 * The record a link opens, or `null` when the value cannot be a record id.
 *
 * It becomes part of a request path, and escaping does not make every value safe
 * there: `..` is left as it is, and a proxy may undo an escaped slash. A shared link
 * could otherwise send its reader's token to an endpoint of the sender's choosing.
 */
export function readLogId(params: URLSearchParams): string | null {
  const id = params.get('log') ?? ''
  return /^[\w-]{1,64}$/.test(id) ? id : null
}

/** The account filter as one choice: every account, records of no account (§7), or one account. */
export function accountChoice({ account_id, unassigned }: LogFilters): string {
  if (unassigned) return 'none'
  return account_id === undefined ? 'all' : `id:${account_id}`
}

/** The same filters with that choice made. The prefix keeps an account named `none` an account. */
export function chooseAccount(filters: LogFilters, choice: string): LogFilters {
  return {
    ...filters,
    unassigned: choice === 'none' || undefined,
    account_id: choice.startsWith('id:') ? choice.slice(3) : undefined,
  }
}

/**
 * The next filters, without an earlier choice that contradicts the new one.
 *
 * The server requires every filter to match, and a webhook code belongs to one kind and one
 * level. "Errors only" with `WEBHOOK_DELIVERED` would be an empty list for any period, and
 * would read as "nothing was delivered".
 */
export function withoutContradiction(previous: LogFilters, next: LogFilters): LogFilters {
  const result = webhookResult(next.error_code)
  if (!result) return next
  const level: LogLevel = result.outcome === 'failed' ? 'error' : 'info'
  if (next.kind !== 'request' && (next.level ?? level) === level) return next
  return next.error_code === previous.error_code
    ? { ...next, error_code: undefined }
    : { ...next, kind: undefined, level: undefined }
}

/**
 * The newest webhook results of one device (outcomes §7). Nothing of the earlier list is
 * kept: its period may be over, and "errors only" would hide the delivery being waited for.
 */
export function deviceResults(deviceId: string): LogFilters {
  return { period: DEFAULT_PERIOD, kind: 'system', device_id: deviceId }
}

// ---------------------------------------------------------------------------
// Time
// ---------------------------------------------------------------------------

const HOUR = 60 * 60 * 1000

/**
 * A start and an end as a period, or why they are not one. They are either the
 * values of `datetime-local` inputs, read in the browser's own time zone, or the UTC
 * times of the address.
 */
export function customPeriod(from: string, to: string): CustomPeriod | { error: string } {
  const start = new Date(from).getTime()
  const end = new Date(to).getTime()
  if (Number.isNaN(start) || Number.isNaN(end)) return { error: 'اختر بداية الفترة ونهايتها.' }
  if (start >= end) return { error: 'يجب أن تكون بداية الفترة قبل نهايتها.' }
  return { from: new Date(start).toISOString(), to: new Date(end).toISOString() }
}

/** A UTC time as a `datetime-local` input holds it: in the browser's own time zone. */
export function toLocalInput(iso: string): string {
  const date = new Date(iso)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

/**
 * The request for the first page. Both ends are always sent, because every next page
 * has to repeat them (§5).
 *
 * A preset ends a day from now rather than now. "Now" is the user's clock, and on a
 * computer that is slow by minutes — or by hours, with the wrong time zone set — it
 * would cut off the newest records, which are the ones being looked for.
 *
 * A request id names one request, so its search ignores the period and covers
 * everything the server still keeps.
 */
export function logsQuery({ period, ...filters }: LogFilters, now: number): ActivityLogQuery {
  const iso = (time: number) => new Date(time).toISOString()
  const to = iso(now + 24 * HOUR)
  if (filters.request_id) return { ...filters, from: iso(0), to }
  if (typeof period === 'object') return { ...filters, ...period }
  return { ...filters, from: iso(now - PRESET_HOURS[period] * HOUR), to }
}

/** The shortest preset that starts earlier than this period, if there is one. */
export function widerPeriod(period: LogFilters['period'], now: number): Preset | undefined {
  const startOf = (preset: Preset) => now - PRESET_HOURS[preset] * HOUR
  const start = typeof period === 'object' ? Date.parse(period.from) : startOf(period)
  return PRESETS.find((preset) => startOf(preset) < start)
}

// ---------------------------------------------------------------------------
// What the screen says
// ---------------------------------------------------------------------------

export interface EmptyNotice {
  title: string
  hint?: string
  /** A wider search, as the filters that run it. */
  offer?: { label: string; filters: LogFilters }
}

export function emptyNotice(filters: LogFilters, now: number): EmptyNotice {
  const { period, request_id, ...others } = filters
  if (request_id) {
    // The server requires every filter to match. A leftover "errors only" therefore
    // hides a request that succeeded, and the empty list reads as "never recorded".
    if (Object.values(others).some((value) => value !== undefined)) {
      return {
        title: 'لا يوجد سجل بهذا الـ request_id مع بقية الـ filters',
        offer: { label: 'ابحث بدون بقية الـ filters', filters: { period, request_id } },
      }
    }
    return {
      title: 'لا يوجد سجل بهذا الـ request_id',
      hint: 'تأكد من القيمة. تُحذف السجلات تلقائياً بعد انتهاء مدة حفظها.',
    }
  }
  const wider = widerPeriod(period, now)
  return {
    title: 'لا توجد سجلات في هذه الفترة',
    offer: wider && {
      label: `عرض ${PRESET_LABELS[wider]}`,
      filters: { ...filters, period: wider },
    },
  }
}

/** How something ended: a webhook delivery, or anything else that failed (outcomes §8). */
export type LogOutcome = 'delivered' | 'skipped' | 'failed'

export const OUTCOME_LABELS: Record<LogOutcome, string> = {
  delivered: 'Delivered',
  skipped: 'Skipped',
  failed: 'Failed',
}

export const OUTCOMES = Object.keys(OUTCOME_LABELS) as LogOutcome[]

export interface WebhookResult {
  code: string
  outcome: LogOutcome
  text: string
}

/** Every webhook code, and its text as the contracts word it (§8, outcomes §3). */
export const WEBHOOK_RESULTS: readonly WebhookResult[] = [
  {
    code: 'WEBHOOK_DELIVERED',
    outcome: 'delivered',
    text: 'تم إرسال الرسالة إلى الـ webhook بنجاح',
  },
  {
    code: 'WEBHOOK_DISABLED',
    outcome: 'skipped',
    text: 'لم تُرسل: الـ webhook معطّل لهذا الجهاز',
  },
  {
    code: 'WEBHOOK_EVENT_NOT_SELECTED',
    outcome: 'skipped',
    text: 'لم تُرسل: هذا الـ event غير مختار',
  },
  {
    code: 'WEBHOOK_NOT_CONFIGURED',
    outcome: 'skipped',
    text: 'لم تُرسل: لا يوجد webhook URL مضبوط',
  },
  {
    code: 'WEBHOOK_AUTH_REJECTED',
    outcome: 'failed',
    text: 'الجهة الخارجية رفضت الـ authentication. تحقق من الـ secret واسم الـ header وطريقة الـ signature',
  },
  {
    code: 'WEBHOOK_SIGNATURE_ERROR',
    outcome: 'failed',
    text: 'إعداد الـ signature غير صالح. تحقق من الـ secret والـ signature scheme',
  },
  {
    code: 'WEBHOOK_HTTP_ERROR',
    outcome: 'failed',
    text: 'الجهة الخارجية ردّت بخطأ، والرقم موجود في message',
  },
  {
    code: 'WEBHOOK_TIMEOUT',
    outcome: 'failed',
    text: 'الجهة الخارجية لم ترد في الوقت المحدد',
  },
  {
    code: 'WEBHOOK_TLS_ERROR',
    outcome: 'failed',
    text: 'مشكلة في شهادة الـ HTTPS عند الجهة الخارجية',
  },
  {
    code: 'WEBHOOK_CONNECTION_FAILED',
    outcome: 'failed',
    text: 'تعذّر الوصول إلى الجهة الخارجية. تحقق من الـ URL',
  },
  {
    code: 'WEBHOOK_REDIRECT_REFUSED',
    outcome: 'failed',
    text: 'استخدم الرابط النهائي مباشرة في إعدادات الـ webhook',
  },
  {
    code: 'WEBHOOK_DELIVERY_FAILED',
    outcome: 'failed',
    text: 'فشل إرسال الحدث',
  },
]

/** What a webhook code says, or nothing: any other code is explained by its message alone. */
export function webhookResult(code: string | null | undefined): WebhookResult | undefined {
  return WEBHOOK_RESULTS.find((result) => result.code === code)
}

/**
 * The outcome of a record, if it has one. The level decides first: every record at level
 * `error` has failed, whatever its kind and code. Below that level only a webhook code has
 * an outcome, so neither a code nor the kind `system` ever makes a record an error.
 */
export function logOutcome({
  level,
  error_code,
}: Pick<ActivityLog, 'level' | 'error_code'>): LogOutcome | undefined {
  return level === 'error' ? 'failed' : webhookResult(error_code)?.outcome
}

/** What "delivered" does not prove: the server cannot know which secret is the right one (outcomes §5). */
export const DELIVERED_HINT =
  'هذه النتيجة تعني فقط أن الجهة المستقبلة ردّت بـ 2xx، وقد تردّ بذلك حتى مع secret خاطئ. إذا لم تظهر الرسالة عندها، تحقق من الـ logs عند الجهة المستقبلة.'

export interface LogErrorNotice {
  text: string
  /** The one thing worth offering: the same request, the first page, or the accounts list. */
  action?: 'retry' | 'restart' | 'accounts'
}

/**
 * What a failed request says, and what the user can do about it (§9). Code first,
 * status second: a `503` from a proxy is not a search that took too long.
 *
 * `nextPage` tells the two meanings of `BAD_REQUEST` apart. The first page answered
 * with the same filters, so on a next page the server can only be refusing the cursor.
 */
export function logErrorNotice(error: unknown, nextPage = false): LogErrorNotice {
  const { status, code, message } = toApiError(error)
  const reason = displayText(message, MAX_SERVER_MESSAGE)
  switch (code) {
    case 'BAD_REQUEST':
      return nextPage
        ? { text: `تعذّر إكمال القائمة من هذا الموضع: ${reason}`, action: 'restart' }
        : { text: `رفض الـ server أحد الـ filters: ${reason}` }
    case 'UNAUTHENTICATED':
      return { text: 'انتهت الجلسة — سجّل الدخول مرة أخرى.' }
    case 'ACCOUNT_NOT_FOUND':
      return { text: 'الحساب غير موجود، أو لم يعد من حساباتك.', action: 'accounts' }
    case 'LOG_NOT_FOUND':
      return { text: 'السجل غير موجود أو انتهت مدته' }
    case 'LOG_QUERY_TIMEOUT':
      return { text: 'استغرق البحث وقتاً أطول من المسموح. اختر فترة أقصر.', action: 'retry' }
    case 'MALFORMED_LOG_PAGE':
      return { text: 'وصل رد لا يحتوي على قائمة سجلات. أعد المحاولة.', action: 'retry' }
    case 'NETWORK_ERROR':
      return {
        text: 'تعذّر الوصول إلى الـ server. تحقق من الاتصال ثم أعد المحاولة.',
        action: 'retry',
      }
  }
  return status >= 500
    ? { text: 'حدث خطأ في الـ server. أعد المحاولة بعد قليل.', action: 'retry' }
    : { text: `تعذّر تحميل السجلات: ${reason}`, action: 'retry' }
}
