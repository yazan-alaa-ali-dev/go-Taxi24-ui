import { http, results } from '@/lib/http'

/**
 * The three service-key endpoints, typed off `docs/service-keys-frontend-guide.md`
 * §2 — the approved contract. Nothing here is inferred beyond that document.
 *
 * **The raw key appears on exactly one type, and only as a return value.**
 * `CreatedServiceKey.key` is the one place the secret exists in this app: it is
 * handed to the reveal dialog, held in component state while that dialog is
 * open, and dropped when it closes (guide §4.4 / §5). It is never written to a
 * query cache, a store, web storage, a URL or the console — which is why
 * `createServiceKey` is called from a plain mutation and its result is never
 * passed to `setQueryData`.
 */

const enc = encodeURIComponent

/** The scopes a key may carry (§2.1). Closed list; anything else is a `400`. */
export type ServiceKeyScope = 'messages.send' | 'otp.send' | 'otp.verify'

export const SERVICE_KEY_SCOPES: readonly ServiceKeyScope[] = [
  'messages.send',
  'otp.send',
  'otp.verify',
]

/** `system` (default) tags messages as `api`; `ai_agent` tags them as an AI agent's. */
export type ServiceKeyOrigin = 'system' | 'ai_agent'

/**
 * One key as the list and the revoke response report it. No secret: only the
 * public `key_prefix` identifies it. `status` is `active` or `revoked` — "expired"
 * is not a server state, it is computed from `expires_at` (§3).
 */
export interface ServiceKey {
  id: string
  account_id: string
  name: string
  key_prefix: string
  scopes: ServiceKeyScope[]
  origin_kind: ServiceKeyOrigin
  status: 'active' | 'revoked'
  /** `null` = never expires. */
  expires_at: string | null
  created_by: string
  created_at: string
  last_used_at: string | null
  revoked_at: string | null
}

/** The `201` result: the view above plus the raw key, shown this once only. */
export interface CreatedServiceKey extends ServiceKey {
  key: string
}

/**
 * The strict create body (§2.1) — an unknown field is a `400`, so this carries
 * exactly the four documented fields and no more. `expires_at` is RFC 3339 in
 * the future, or `null` for a key that never expires.
 */
export interface CreateServiceKeyPayload {
  name: string
  scopes: ServiceKeyScope[]
  origin_kind: ServiceKeyOrigin
  expires_at: string | null
}

/** Newest first, at most 100 (§2.2). */
export async function listServiceKeys(accountId: string): Promise<ServiceKey[]> {
  const data = await results<{ account_id: string; keys: ServiceKey[] | null }>(
    http.get(`/accounts/${enc(accountId)}/service-keys`),
  )
  return data?.keys ?? []
}

/** The only response that carries the raw key. See the module header. */
export async function createServiceKey(
  accountId: string,
  payload: CreateServiceKeyPayload,
): Promise<CreatedServiceKey> {
  return results(http.post(`/accounts/${enc(accountId)}/service-keys`, payload))
}

/** Idempotent: revoking a revoked key is also a `200`. Effective immediately (§2.3). */
export async function revokeServiceKey(accountId: string, keyId: string): Promise<ServiceKey> {
  return results(http.delete(`/accounts/${enc(accountId)}/service-keys/${enc(keyId)}`))
}
