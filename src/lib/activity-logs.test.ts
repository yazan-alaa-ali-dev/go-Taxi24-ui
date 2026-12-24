import { describe, expect, it } from 'vitest'
import type { ApiError } from '@/api/types'
import {
  accountChoice,
  chooseAccount,
  customPeriod,
  deviceResults,
  emptyNotice,
  KIND_LABELS,
  logErrorNotice,
  logOutcome,
  logsQuery,
  logsSource,
  readFilters,
  readLogId,
  recordText,
  toLocalInput,
  WEBHOOK_RESULTS,
  webhookResult,
  widerPeriod,
  withoutContradiction,
  writeFilters,
  type LogFilters,
} from './activity-logs'

const NOW = Date.parse('2026-12-24T12:00:00Z')
const HOUR = 60 * 60 * 1000

const read = (search: string, everyAccount = true) =>
  readFilters(new URLSearchParams(search), everyAccount)
const address = (filters: LogFilters) => decodeURIComponent(writeFilters(filters).toString())

describe('whose records are read (AC-2, AC-3)', () => {
  it('logs.read.all reads every account, whatever account its holder belongs to', () => {
    expect(logsSource(true, 'acc_1')).toBeNull()
    expect(logsSource(true, '')).toBeNull()
  })

  it('anybody else reads their own account', () => {
    expect(logsSource(false, 'acc_1')).toBe('acc_1')
  })

  it('and nothing at all when they belong to none (TC-7)', () => {
    // Not `null`, which would ask for every account instead.
    expect(logsSource(false, '')).toBeUndefined()
    expect(logsSource(false, undefined)).toBeUndefined()
  })
})

describe('the address holds the filters (AC-6, TC-8)', () => {
  it('an empty address is the last 24 hours, unfiltered', () => {
    expect(read('')).toEqual({ period: '24h' })
    expect(address({ period: '24h' })).toBe('')
  })

  it.each([
    'level=error&kind=system&error_code=WEBHOOK_TIMEOUT&device_id=D1&request_id=req-1&period=7d',
    'error_code=WEBHOOK_DELIVERED&device_id=D1',
    'error_code=VALIDATION_ERROR',
    'account_id=acc_1',
    'unassigned=true',
    'from=2026-01-31T08:00:00.000Z&to=2026-01-31T09:00:00.000Z',
  ])('keeps %s through a reload', (search) => {
    expect(address(read(search))).toBe(search)
  })

  it('never holds a cursor or an open record', () => {
    expect(address(read('level=warn&cursor=abc&log=rec-1'))).toBe('level=warn')
  })

  it('an unknown value counts as absent', () => {
    expect(read('level=fatal&kind=other&period=2h&unassigned=1&device_id=%20')).toEqual({
      period: '24h',
    })
  })

  it('half a custom period, or one that ends before it starts, is no period', () => {
    expect(read('from=2026-01-31T08:00:00Z').period).toBe('24h')
    expect(read('from=2026-01-31T09:00:00Z&to=2026-01-31T08:00:00Z&period=7d').period).toBe('7d')
  })

  it('drops the account filters for a reader of one account (AC-2)', () => {
    // A link that a super administrator shared with an account administrator.
    expect(read('account_id=acc_9&level=error', false)).toEqual({ level: 'error', period: '24h' })
    expect(read('unassigned=true', false)).toEqual({ period: '24h' })
  })
})

describe('the record in a link (AC-8, TC-12)', () => {
  const link = (id: string) => readLogId(new URLSearchParams({ log: id }))

  it('is opened when it looks like a record id', () => {
    expect(link('019c1329-0000-7000-8000-000000000003')).toBe(
      '019c1329-0000-7000-8000-000000000003',
    )
  })

  it.each(['../app/logout', '..', '.', 'a/b', 'a%2Fb', 'a?b', 'a b', '', 'a'.repeat(65)])(
    'is ignored when it could lead a request somewhere else: %j',
    (id) => {
      expect(link(id)).toBeNull()
    },
  )

  it('is absent from an address without one', () => {
    expect(readLogId(new URLSearchParams('level=error'))).toBeNull()
  })
})

describe('the account filter is one choice (TC-2)', () => {
  it('sends `unassigned` or `account_id`, never both', () => {
    const one = chooseAccount({ period: '24h', level: 'error' }, 'id:acc_1')
    expect(one).toEqual({ period: '24h', level: 'error', account_id: 'acc_1' })
    expect(chooseAccount(one, 'none')).toEqual({ period: '24h', level: 'error', unassigned: true })
    expect(chooseAccount(one, 'all')).toEqual({ period: '24h', level: 'error' })
    // The same rule for an address that was written by hand.
    expect(read('account_id=acc_1&unassigned=true')).toEqual({ period: '24h', unassigned: true })
  })

  it.each(['acc_1', 'none', 'all'])('reads back an account called %s', (id) => {
    const chosen = chooseAccount({ period: '24h' }, `id:${id}`)
    expect(chosen.account_id).toBe(id)
    expect(accountChoice(chosen)).toBe(`id:${id}`)
  })

  it('reads back the two choices that are no account', () => {
    expect(accountChoice({ period: '24h' })).toBe('all')
    expect(accountChoice({ period: '24h', unassigned: true })).toBe('none')
  })
})

describe('a webhook code next to the other filters (outcomes §2, §7)', () => {
  const ERRORS: LogFilters = { period: '7d', device_id: 'D1', level: 'error' }
  const REQUESTS: LogFilters = { period: '7d', device_id: 'D1', kind: 'request' }

  it.each([ERRORS, REQUESTS])('replaces a level or a kind it never has: %j', (before) => {
    // Otherwise the list is empty for every period, and reads as "nothing was delivered".
    const chosen = { ...before, error_code: 'WEBHOOK_DELIVERED' }
    expect(withoutContradiction(before, chosen)).toEqual({
      period: '7d',
      device_id: 'D1',
      error_code: 'WEBHOOK_DELIVERED',
    })
  })

  it.each([ERRORS, REQUESTS])('gives way to one that is chosen after it: %j', (chosen) => {
    const before = { period: '7d', device_id: 'D1', error_code: 'WEBHOOK_DELIVERED' } as const
    expect(withoutContradiction(before, { ...before, ...chosen })).toEqual(chosen)
  })

  it.each([
    { level: 'error', kind: 'system', error_code: 'WEBHOOK_TIMEOUT' },
    { level: 'info', error_code: 'WEBHOOK_DISABLED' },
    // Nothing is known about the level of any other code.
    { level: 'warn', kind: 'request', error_code: 'VALIDATION_ERROR' },
  ] as const)('stays next to what it can match together: %j', (filters) => {
    const chosen: LogFilters = { period: '24h', ...filters }
    expect(withoutContradiction({ period: '24h' }, chosen)).toEqual(chosen)
    expect(withoutContradiction({ ...chosen, level: undefined }, chosen)).toEqual(chosen)
  })

  it('leaves filters without a code alone', () => {
    expect(withoutContradiction({ period: '24h' }, ERRORS)).toEqual(ERRORS)
  })
})

it('the newest results of a device include its deliveries, up to the present (outcomes §7)', () => {
  const { to, ...query } = logsQuery(deviceResults('D1'), NOW)

  expect(query).toEqual({ kind: 'system', device_id: 'D1', from: expect.any(String) })
  expect(Date.parse(to)).toBeGreaterThan(NOW)
})

describe('the time window of a request', () => {
  it.each([
    ['1h', 1],
    ['24h', 24],
    ['7d', 7 * 24],
    ['14d', 14 * 24],
  ] as const)('%s starts %i hours ago', (period, hours) => {
    const { from } = logsQuery({ period }, NOW)
    expect(NOW - Date.parse(from)).toBe(hours * HOUR)
  })

  it.each([0, 3, 23])(
    'holds the newest record when the clock is %i hours slow (AC-16, TC-14)',
    (slow) => {
      const { to } = logsQuery({ period: '1h' }, NOW - slow * HOUR)
      expect(Date.parse(to)).toBeGreaterThan(NOW)
    },
  )

  it('a custom period is sent as it was picked', () => {
    const period = { from: '2026-01-31T08:00:00.000Z', to: '2026-01-31T09:00:00.000Z' }
    expect(logsQuery({ period, level: 'error' }, NOW)).toEqual({ ...period, level: 'error' })
  })

  it.each(['1h' as const, { from: '2026-12-24T08:00:00.000Z', to: '2026-12-24T09:00:00.000Z' }])(
    'a request id is searched in every stored record (AC-15, TC-11): %j',
    (period) => {
      const { from, to } = logsQuery({ period, request_id: 'req-1' }, NOW)
      // Nothing is older than this, however long the server keeps its records.
      expect(Date.parse(from)).toBe(0)
      expect(Date.parse(to)).toBeGreaterThan(NOW)
    },
  )

  it('carries the filters and never the period itself', () => {
    expect(
      Object.keys(logsQuery(read('level=error&account_id=acc_1&period=7d'), NOW)),
    ).not.toContain('period')
    expect(logsQuery(read('level=error&account_id=acc_1'), NOW)).toMatchObject({
      level: 'error',
      account_id: 'acc_1',
    })
  })
})

describe('a custom period (AC-14, TC-3)', () => {
  it('has to start before it ends', () => {
    expect(customPeriod('2026-12-24T10:00', '2026-12-24T09:00')).toEqual({
      error: 'يجب أن تكون بداية الفترة قبل نهايتها.',
    })
    expect(customPeriod('2026-12-24T10:00', '2026-12-24T10:00')).toHaveProperty('error')
  })

  it('needs both ends', () => {
    expect(customPeriod('', '2026-12-24T10:00')).toHaveProperty('error')
    expect(customPeriod('2026-12-24T10:00', '')).toHaveProperty('error')
  })

  it('reads the inputs in local time, and fills them again with the same values', () => {
    const period = customPeriod('2026-12-24T10:00', '2026-12-24T11:30')
    if ('error' in period) throw new Error(period.error)
    expect(period.from).toBe(new Date(2026, 11, 24, 10).toISOString())
    expect(toLocalInput(period.from)).toBe('2026-12-24T10:00')
    expect(toLocalInput(period.to)).toBe('2026-12-24T11:30')
  })
})

describe('an empty list (AC-11, AC-15)', () => {
  it('offers the next longer preset (TC-10)', () => {
    expect(widerPeriod('1h', NOW)).toBe('24h')
    expect(widerPeriod('24h', NOW)).toBe('7d')
    expect(widerPeriod('7d', NOW)).toBe('14d')
    expect(widerPeriod('14d', NOW)).toBeUndefined()

    const { title, offer } = emptyNotice({ period: '24h', level: 'error' }, NOW)
    expect(title).toBe('لا توجد سجلات في هذه الفترة')
    expect(offer).toEqual({ label: 'عرض آخر 7 أيام', filters: { period: '7d', level: 'error' } })
    expect(emptyNotice({ period: '14d' }, NOW).offer).toBeUndefined()
  })

  it('offers a custom period only a preset that holds it', () => {
    const daysAgo = (days: number) => ({
      from: new Date(NOW - days * 24 * HOUR).toISOString(),
      to: new Date(NOW - days * 24 * HOUR + HOUR).toISOString(),
    })
    // Yesterday, 28 hours ago: the last 24 hours would leave it out.
    expect(widerPeriod(daysAgo(28 / 24), NOW)).toBe('7d')
    expect(widerPeriod(daysAgo(10), NOW)).toBe('14d')
    expect(widerPeriod(daysAgo(30), NOW)).toBeUndefined()
  })

  it('offers a request id search again without the other filters (TC-13)', () => {
    const { offer } = emptyNotice({ period: '7d', request_id: 'req-1', level: 'error' }, NOW)
    expect(offer?.filters).toEqual({ period: '7d', request_id: 'req-1' })
  })

  it('offers nothing when a request id alone was not found', () => {
    // A longer period would be a promise it cannot keep: all of them were searched.
    const notice = emptyNotice(read('request_id=req-1&period=1h'), NOW)
    expect(notice.offer).toBeUndefined()
    expect(notice.hint).toBeTruthy()
  })
})

describe('the text of a record (AC-7, AC-10)', () => {
  it('shows "—" for a field that does not apply, and a zero as a zero', () => {
    expect(recordText(null)).toBe('—')
    expect(recordText(undefined)).toBe('—')
    expect(recordText('')).toBe('—')
    expect(recordText(0)).toBe('0')
  })

  it('drops the characters that reorder the text around them', () => {
    expect(recordText('ok\u202Egnirts\u202C\u200F')).toBe('okgnirts')
  })

  it('does not cut what the server stored', () => {
    expect(recordText('m'.repeat(500), 500)).toBe('m'.repeat(500))
    expect(recordText('m'.repeat(501), 500)).toHaveLength(501)
  })
})

/** The codes of both contracts, with the outcome and the level the server gives each one. */
const WEBHOOK_CODES = [
  ['WEBHOOK_DELIVERED', 'delivered', 'info'],
  ['WEBHOOK_DISABLED', 'skipped', 'info'],
  ['WEBHOOK_EVENT_NOT_SELECTED', 'skipped', 'info'],
  ['WEBHOOK_NOT_CONFIGURED', 'skipped', 'info'],
  ['WEBHOOK_AUTH_REJECTED', 'failed', 'error'],
  ['WEBHOOK_SIGNATURE_ERROR', 'failed', 'error'],
  ['WEBHOOK_HTTP_ERROR', 'failed', 'error'],
  ['WEBHOOK_TIMEOUT', 'failed', 'error'],
  ['WEBHOOK_TLS_ERROR', 'failed', 'error'],
  ['WEBHOOK_CONNECTION_FAILED', 'failed', 'error'],
  ['WEBHOOK_REDIRECT_REFUSED', 'failed', 'error'],
  ['WEBHOOK_DELIVERY_FAILED', 'failed', 'error'],
] as const

describe('the webhook codes (AC-9, outcomes §3)', () => {
  it('are offered as a filter, all of them and no other', () => {
    expect(WEBHOOK_RESULTS.map(({ code }) => code)).toEqual(WEBHOOK_CODES.map(([code]) => code))
  })

  it.each(WEBHOOK_CODES)('%s has an Arabic text and is %s', (code, outcome, level) => {
    expect(webhookResult(code)?.text).toMatch(/\p{Script=Arabic}/u)
    expect(webhookResult(code)?.outcome).toBe(outcome)
    expect(logOutcome({ level, error_code: code })).toBe(outcome)
  })

  it('any other code has none, and neither has the name of a built-in', () => {
    for (const code of [
      null,
      'VALIDATION_ERROR',
      'WEBHOOK_SOMETHING_NEW',
      'constructor',
      'toString',
    ]) {
      expect(webhookResult(code)).toBeUndefined()
    }
  })
})

describe('what counts as an error (outcomes §2, §8)', () => {
  const CODES = [null, 'VALIDATION_ERROR', 'WEBHOOK_SOMETHING_NEW', 'constructor']

  it.each([...CODES, 'WEBHOOK_DELIVERED'])(
    'every record at level error has failed, also with the code %s',
    (error_code) => {
      expect(logOutcome({ level: 'error', error_code })).toBe('failed')
    },
  )

  it.each(CODES)('below it no record has, also with the code %s', (error_code) => {
    expect(logOutcome({ level: 'info', error_code })).toBeUndefined()
    expect(logOutcome({ level: 'warn', error_code })).toBeUndefined()
  })

  it('a system record is not called an error', () => {
    expect(KIND_LABELS.system).not.toContain('خطأ')
  })
})

describe('the errors of contract §9 (AC-12)', () => {
  const failed = (status: number, code: string, message = ''): ApiError => ({
    status,
    code,
    message,
  })

  it('a refused filter shows the reason the server gave', () => {
    const notice = logErrorNotice(failed(400, 'BAD_REQUEST', 'level must be info, warn or error'))
    expect(notice.text).toContain('level must be info, warn or error')
    // The same request would be refused again.
    expect(notice.action).toBeUndefined()
  })

  it('a refused cursor starts again from the first page (TC-15)', () => {
    const error = failed(400, 'BAD_REQUEST', 'cursor is not valid; start again without it')
    expect(logErrorNotice(error, true).action).toBe('restart')
  })

  it.each([
    ['a search that took too long', failed(503, 'LOG_QUERY_TIMEOUT'), 'اختر فترة أقصر'],
    ['a server error', failed(500, 'INTERNAL_SERVER_ERROR'), 'حدث خطأ في الـ server'],
    ['no connection', failed(0, 'NETWORK_ERROR', 'Network Error'), 'تعذّر الوصول إلى الـ server'],
    ['an answer that is no log page', failed(0, 'MALFORMED_LOG_PAGE'), 'لا يحتوي على قائمة سجلات'],
    ['a refusal by a proxy', failed(403, 'HTTP_ERROR', 'blocked by policy'), 'blocked by policy'],
  ])('%s can be tried again, on either page', (_case, error, text) => {
    for (const nextPage of [false, true]) {
      const notice = logErrorNotice(error, nextPage)
      expect(notice.text).toContain(text)
      expect(notice.action).toBe('retry')
    }
  })

  it('a 503 from a proxy is not reported as a search that took too long', () => {
    expect(logErrorNotice(failed(503, 'HTTP_ERROR')).text).not.toContain('فترة أقصر')
  })

  it('a missing account leads to the accounts list', () => {
    expect(logErrorNotice(failed(404, 'ACCOUNT_NOT_FOUND')).action).toBe('accounts')
  })

  it('a missing record says so, and an ended session offers nothing to press', () => {
    expect(logErrorNotice(failed(404, 'LOG_NOT_FOUND'))).toEqual({
      text: 'السجل غير موجود أو انتهت مدته',
    })
    expect(logErrorNotice(failed(401, 'UNAUTHENTICATED')).action).toBeUndefined()
  })

  it('caps text this app did not write', () => {
    expect(logErrorNotice(failed(418, 'HTTP_ERROR', 'x'.repeat(5_000))).text.length).toBeLessThan(
      300,
    )
  })
})
