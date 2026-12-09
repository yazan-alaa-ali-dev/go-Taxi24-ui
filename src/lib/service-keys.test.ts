import { AxiosError, AxiosHeaders } from 'axios'
import { describe, expect, it } from 'vitest'
import type { ServiceKey } from '@/api/service-keys'
import {
  expiryToIso,
  integrationBaseUrl,
  isNotConfigured,
  keyBadge,
  liveKeyCount,
  nameError,
  relativeTime,
  serviceKeyErrorMessage,
} from './service-keys'

const NOW = Date.parse('2026-12-09T10:00:00Z')
const DAY = 24 * 60 * 60 * 1000

function key(overrides: Partial<ServiceKey> = {}): ServiceKey {
  return {
    id: 'k1',
    account_id: 'acc_1',
    name: 'crm',
    key_prefix: 't24k_3f9a1c0b7d2e4a6f8b1c2d3e',
    scopes: ['messages.send'],
    origin_kind: 'system',
    status: 'active',
    expires_at: null,
    created_by: 'u1',
    created_at: '2026-12-01T10:00:00Z',
    last_used_at: null,
    revoked_at: null,
    ...overrides,
  }
}

function apiFailure(status: number, code?: string, message = '') {
  const config = { headers: new AxiosHeaders() }
  return new AxiosError('failed', 'ERR', config, null, {
    status,
    statusText: '',
    headers: {},
    config,
    data: code ? { code, message } : undefined,
  })
}

describe('keyBadge (§3)', () => {
  it('reports revoked first, whatever the expiry', () => {
    expect(keyBadge(key({ status: 'revoked', expires_at: '2020-01-01T00:00:00Z' }), NOW)).toBe(
      'revoked',
    )
  })
  it('computes expired from expires_at <= now', () => {
    expect(keyBadge(key({ expires_at: new Date(NOW).toISOString() }), NOW)).toBe('expired')
  })
  it('is expiring within 7 days and active beyond', () => {
    expect(keyBadge(key({ expires_at: new Date(NOW + 6 * DAY).toISOString() }), NOW)).toBe(
      'expiring',
    )
    expect(keyBadge(key({ expires_at: new Date(NOW + 8 * DAY).toISOString() }), NOW)).toBe('active')
  })
  it('treats a null expiry as never expiring', () => {
    expect(keyBadge(key(), NOW)).toBe('active')
  })
})

describe('liveKeyCount', () => {
  it('counts neither revoked nor expired keys', () => {
    const keys = [
      key(),
      key({ expires_at: new Date(NOW + DAY).toISOString() }),
      key({ status: 'revoked' }),
      key({ expires_at: new Date(NOW - DAY).toISOString() }),
    ]
    expect(liveKeyCount(keys, NOW)).toBe(2)
  })
})

describe('nameError (§2.1)', () => {
  it('requires 1–64 characters', () => {
    expect(nameError('')).not.toBeNull()
    expect(nameError('a'.repeat(64))).toBeNull()
    expect(nameError('a'.repeat(65))).not.toBeNull()
  })
  it('counts characters, not UTF-16 units', () => {
    expect(nameError('😀'.repeat(64))).toBeNull()
  })
  it('rejects newlines and control characters', () => {
    expect(nameError('a\nb')).not.toBeNull()
    expect(nameError('a\tb')).not.toBeNull()
    expect(nameError('تكامل crm')).toBeNull()
  })
})

describe('expiryToIso (§4.3)', () => {
  it('sends null for never', () => {
    expect(expiryToIso('never', '', NOW)).toEqual({ value: null })
  })
  it('adds the preset days in UTC, whole seconds', () => {
    expect(expiryToIso('30d', '', NOW)).toEqual({ value: '2027-01-08T10:00:00Z' })
    expect(expiryToIso('365d', '', NOW)).toEqual({ value: '2027-12-09T10:00:00Z' })
  })
  it('rejects a missing or past custom date', () => {
    expect(expiryToIso('custom', '', NOW)).toHaveProperty('error')
    expect(expiryToIso('custom', '2020-01-01T00:00', NOW)).toHaveProperty('error')
  })
  it('converts a future custom date to UTC', () => {
    const result = expiryToIso('custom', '2027-06-30T23:59', NOW)
    expect(result).toHaveProperty('value')
    expect((result as { value: string }).value).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/)
  })
})

describe('relativeTime', () => {
  it('says never used for null', () => {
    expect(relativeTime(null, NOW)).toBe('لم يُستخدم بعد')
  })
  it('renders a past time relatively', () => {
    expect(relativeTime(new Date(NOW - 3 * 3600_000).toISOString(), NOW)).not.toBe('الآن')
    expect(relativeTime(new Date(NOW - 10_000).toISOString(), NOW)).toBe('الآن')
  })
})

describe('serviceKeyErrorMessage (§6)', () => {
  it('shows the server message for a 400', () => {
    expect(
      serviceKeyErrorMessage(apiFailure(400, 'INVALID_SERVICE_KEY_REQUEST', 'name is too long')),
    ).toContain('name is too long')
  })
  it.each([
    [401, 'UNAUTHENTICATED', 'انتهت الجلسة'],
    [403, 'PERMISSION_DENIED', 'لا تملك صلاحية'],
    [404, 'ACCOUNT_NOT_FOUND', 'الحساب غير موجود'],
    [404, 'SERVICE_KEY_NOT_FOUND', 'المفتاح غير موجود'],
    [409, 'SERVICE_KEY_LIMIT', 'للحد الأقصى'],
    [503, 'SERVICE_KEYS_NOT_CONFIGURED', 'غير مفعّلة'],
  ])('maps %i %s to Arabic copy', (status, code, expected) => {
    expect(serviceKeyErrorMessage(apiFailure(status, code))).toContain(expected)
  })
  it('does not read a code-less 503 as the feature being off', () => {
    expect(isNotConfigured(apiFailure(503))).toBe(false)
    expect(isNotConfigured(apiFailure(503, 'SERVICE_KEYS_NOT_CONFIGURED'))).toBe(true)
  })
})

describe('integrationBaseUrl (§7)', () => {
  it('is the origin plus the API prefix', () => {
    expect(integrationBaseUrl({ origin: 'https://panel.example.com' })).toBe(
      'https://panel.example.com/api',
    )
  })
})
