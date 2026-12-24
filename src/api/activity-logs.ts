import type { ApiError } from '@/api/types'
import { http, results } from '@/lib/http'

/**
 * The activity log, read-only: every API request, the server errors no response ever
 * showed, and what became of each webhook delivery. Typed off
 * `docs/activity-logs-frontend-contract.md`; the webhook outcomes have their own file,
 * `docs/activity-logs-webhook-outcomes-contract.md`.
 */

export type LogKind = 'request' | 'system'
export type LogLevel = 'info' | 'warn' | 'error'

/** One record (§4). Every key but `detail` is always there; `null` means "does not apply". */
export interface ActivityLog {
  id: string
  created_at: string
  kind: LogKind
  level: LogLevel
  account_id: string | null
  request_id: string | null
  method: string | null
  /** The route template, never the real URL; `unmatched` for an address that does not exist. */
  route: string | null
  status: number | null
  duration_ms: number | null
  actor_type: 'user' | 'service_key' | 'anonymous' | null
  actor_id: string | null
  /** The name at the time of the request. */
  actor_name: string | null
  device_id: string | null
  /** Not always an error: a successful webhook delivery has a code too. `level` decides. */
  error_code: string | null
  message: string | null
  /** Internal error text, sent only to a holder of `logs.read.all`. */
  detail?: string
}

export interface ActivityLogPage {
  items: ActivityLog[]
  /** Opaque (§5): sent back as it came, never read, never put in the address. `null` = last page. */
  next_cursor: string | null
}

/** The list parameters this app sends (§3). An `undefined` one is left out of the request. */
export interface ActivityLogQuery {
  /** Inclusive. */
  from: string
  /** Exclusive. */
  to: string
  level?: LogLevel
  kind?: LogKind
  /** One code, matched exactly. The server takes no list of them. */
  error_code?: string
  device_id?: string
  request_id?: string
  /** `/logs` only, and never together with `unassigned`. */
  account_id?: string
  /** `/logs` only: records that belong to no account (§7). */
  unassigned?: true
  cursor?: string
}

/** `null` reads every account and needs `logs.read.all`; an id reads that account alone (§2). */
const logsPath = (accountId: string | null) =>
  accountId === null ? '/logs' : `/accounts/${encodeURIComponent(accountId)}/logs`

/** Newest first, 50 a page. */
export async function listActivityLogs(
  accountId: string | null,
  query: ActivityLogQuery,
  signal?: AbortSignal,
): Promise<ActivityLogPage> {
  const page = await results<Partial<ActivityLogPage> | undefined>(
    http.get(logsPath(accountId), { params: query, signal }),
  )
  // A proxy that answers 200 with something else must not read as "no records".
  if (!Array.isArray(page?.items)) {
    const malformed: ApiError = {
      status: 0,
      code: 'MALFORMED_LOG_PAGE',
      message: 'The activity log answered without a list of records',
    }
    throw malformed
  }
  return { items: page.items, next_cursor: page.next_cursor || null }
}

/** For a direct link only: a listed record already carries every field (§6). */
export async function getActivityLog(
  accountId: string | null,
  logId: string,
  signal?: AbortSignal,
): Promise<ActivityLog> {
  return results(http.get(`${logsPath(accountId)}/${encodeURIComponent(logId)}`, { signal }))
}
