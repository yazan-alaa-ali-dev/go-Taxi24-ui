import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ActivityLog } from '@/api/activity-logs'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ActivityLogsPanel } from '@/features/activity-logs/activity-logs-panel'
import { LogDetails } from '@/features/activity-logs/log-details-sheet'
import { LogError } from '@/features/activity-logs/log-error'
import { LogRow, LogTable } from '@/features/activity-logs/log-table'
import { webhookResult, type LogFilters } from '@/lib/activity-logs'
import { accountsKey, activityLogsKey } from '@/lib/query-keys'

/**
 * Real renders, asserted on real markup. The store is mocked for the reason
 * `src/components/shared/can.test.tsx` gives. No request leaves during a static
 * render, so the lists below are put into the query cache first: a list that shows
 * up was looked for under exactly that account and those filters.
 */

const session = { permissions: [] as string[], account_id: '' }

vi.mock('@/stores/auth', () => ({
  useAuth: (selector: (state: unknown) => unknown) =>
    selector({ status: 'authenticated', user: session }),
}))

/** The refused request and the webhook failure of contract §5, and the anonymous one of §7. */
const REFUSED: ActivityLog = {
  id: '019c1329-0000-7000-8000-000000000002',
  created_at: '2026-01-31T08:02:00Z',
  kind: 'request',
  level: 'warn',
  account_id: 'acc_123',
  request_id: 'req-refused',
  method: 'POST',
  route: '/send/message',
  status: 400,
  duration_ms: 3,
  actor_type: 'service_key',
  actor_id: 'key_1',
  actor_name: 'Shipping',
  device_id: 'D1',
  error_code: 'VALIDATION_ERROR',
  message: 'phone: cannot be blank.',
}
const NOTHING = {
  request_id: null,
  method: null,
  route: null,
  status: null,
  duration_ms: null,
  actor_type: null,
  actor_id: null,
  actor_name: null,
}
const WEBHOOK: ActivityLog = {
  ...REFUSED,
  ...NOTHING,
  id: '019c1329-0000-7000-8000-000000000003',
  kind: 'system',
  level: 'error',
  error_code: 'WEBHOOK_AUTH_REJECTED',
  message: 'Webhook delivery of message to hooks.example.com failed',
}
/** The delivered message of outcomes contract §4, and one that the settings held back. */
const DELIVERED: ActivityLog = {
  ...WEBHOOK,
  id: '019c1329-0000-7000-8000-000000000005',
  level: 'info',
  error_code: 'WEBHOOK_DELIVERED',
  message: 'Webhook delivery of message to hooks.example.com succeeded: the receiver accepted it',
}
const SKIPPED: ActivityLog = {
  ...DELIVERED,
  error_code: 'WEBHOOK_DISABLED',
  message: "Webhook delivery of message was skipped: the device's webhook is disabled",
}
const ANONYMOUS: ActivityLog = {
  ...REFUSED,
  id: '019c1329-0000-7000-8000-000000000004',
  account_id: null,
  actor_type: 'anonymous',
  actor_id: null,
  actor_name: null,
  device_id: null,
}

let client: QueryClient

function render(node: ReactNode, address = '/logs') {
  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <TooltipProvider>
        <MemoryRouter initialEntries={[address]}>{node}</MemoryRouter>
      </TooltipProvider>
    </QueryClientProvider>,
  )
}

function serverHas(
  accountId: string | null,
  filters: LogFilters,
  items: ActivityLog[],
  next = false,
) {
  client.setQueryData(activityLogsKey(accountId, filters), {
    pages: [{ items, next: next ? { from: '', to: '', cursor: 'c' } : null }],
    pageParams: [null],
  })
}

const row = (log: ActivityLog) =>
  render(
    <table>
      <tbody>
        <LogRow log={log} showAccount={false} />
      </tbody>
    </table>,
  )

/** What a reader sees: the markup without its tags. */
const textOf = (markup: string) => markup.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ')

beforeEach(() => {
  client = new QueryClient()
  session.permissions = []
  session.account_id = 'acc_123'
})

describe('whose records the page shows (AC-2, AC-3)', () => {
  it('an account administrator sees their own account, without an account filter', () => {
    session.permissions = ['logs.read']
    serverHas('acc_123', { period: '24h' }, [REFUSED])
    // The address is one a super administrator might have shared.
    const markup = render(<ActivityLogsPanel />, '/logs?account_id=acc_9')

    expect(markup).toContain('/send/message')
    expect(markup).not.toContain('log-account')
    expect(markup).not.toContain('acc_9')
  })

  it('a super administrator sees every account, and whose each record is', () => {
    session.permissions = ['logs.read.all', 'accounts.manage']
    client.setQueryData(accountsKey(), [{ account_id: 'acc_123', name: 'Shop\u202E One' }])
    serverHas(null, { period: '24h' }, [REFUSED, ANONYMOUS])
    const markup = render(<ActivityLogsPanel />)

    expect(markup).toContain('log-account')
    expect(markup).toContain('acc_123')
    expect(markup).toContain('>Shop One<')
  })

  it('somebody with neither account nor logs.read.all gets an explanation (TC-7)', () => {
    session.permissions = ['logs.read']
    session.account_id = ''
    const markup = render(<ActivityLogsPanel />)

    expect(markup).toContain('لا يوجد حساب لعرض سجلاته')
    // Neither a list nor the filters of one, and so nothing that asks for one.
    expect(markup).not.toContain('<table')
    expect(client.getQueryCache().getAll()).toHaveLength(0)
  })
})

describe('the states of the list', () => {
  beforeEach(() => {
    session.permissions = ['logs.read']
  })

  it('shows skeleton rows while the first page loads (AC-11)', () => {
    const markup = render(<ActivityLogsPanel />)

    expect(markup).toContain('aria-busy="true"')
    expect(markup.match(/data-slot="skeleton"/g)).toHaveLength(8)
    expect(markup).not.toContain('لا توجد سجلات')
  })

  it('says that a period is empty, and offers a longer one (AC-11, TC-10)', () => {
    serverHas('acc_123', { period: '24h' }, [])
    const markup = render(<ActivityLogsPanel />)

    expect(markup).toContain('لا توجد سجلات في هذه الفترة')
    expect(markup).toContain('عرض آخر 7 أيام')
  })

  it('offers more records only while there are any (AC-5)', () => {
    serverHas('acc_123', { period: '24h' }, [REFUSED], true)
    serverHas('acc_123', { period: '7d' }, [REFUSED])

    expect(render(<ActivityLogsPanel />)).toContain('تحميل المزيد')
    expect(render(<ActivityLogsPanel />, '/logs?period=7d')).not.toContain('تحميل المزيد')
  })

  it('fills the form from the address (AC-6, TC-8)', () => {
    const markup = render(<ActivityLogsPanel />, '/logs?device_id=D1&request_id=req-1&level=error')

    expect(markup).toMatch(/<input[^>]*id="log-device"[^>]*value="D1"/)
    expect(markup).toMatch(/<input[^>]*id="log-request"[^>]*value="req-1"/)
    expect(markup).toMatch(/aria-selected="true"[^>]*>الأخطاء فقط/)
  })

  it('asks for the webhook code of the address (outcomes §7)', () => {
    const filters: LogFilters = {
      period: '24h',
      error_code: 'WEBHOOK_DELIVERED',
      device_id: 'D1',
    }
    serverHas('acc_123', filters, [DELIVERED])

    expect(
      render(<ActivityLogsPanel />, '/logs?error_code=WEBHOOK_DELIVERED&device_id=D1'),
    ).toContain(`data-log="${DELIVERED.id}"`)
  })

  it('explains what the webhook results leave open (outcomes §5, §6)', () => {
    const text = textOf(render(<ActivityLogsPanel />))

    expect(text).toContain('كيف أقرأ نتائج الـ webhook؟')
    // A failure that comes late, two records of one message, and a message without any.
    for (const part of ['45 ثانية', 'the AI agent request', 'سجلين لرسالة واحدة', 'message.ack']) {
      expect(text).toContain(part)
    }
  })

  it('says that a request id search ignores the selected period (AC-15)', () => {
    const note = 'ولا يتقيد بالفترة المختارة'

    expect(render(<ActivityLogsPanel />, '/logs?request_id=req-1')).toContain(note)
    expect(render(<ActivityLogsPanel />)).not.toContain(note)
  })
})

describe('a row (AC-7, AC-10)', () => {
  it('shows the request, its result and its sender', () => {
    const text = textOf(row(REFUSED))

    for (const part of ['POST /send/message', '400', '3 ms', 'Shipping', 'D1', REFUSED.message!]) {
      expect(text).toContain(part)
    }
  })

  it('shows "—" for what does not apply, and no line for a message that is not there', () => {
    const quiet = { ...REFUSED, message: null }
    expect(textOf(row(quiet))).not.toContain('—')
    expect(row(quiet).match(/<p/g)).toHaveLength(row(REFUSED).match(/<p/g)!.length - 1)

    expect(textOf(row(ANONYMOUS))).toContain('بدون تسجيل دخول')
    expect(textOf(row(ANONYMOUS))).toContain('—')
  })

  it('shows the message of a system record in place of a route', () => {
    const text = textOf(row(WEBHOOK))

    expect(text).toContain('Webhook delivery of message to hooks.example.com failed')
    // Duration and sender. The outcome stands in for a status, and there is no empty route.
    expect(text.match(/—/g)).toHaveLength(2)
  })

  it('shows a delivered message in green, and nothing about an error (outcomes §2, §8)', () => {
    const markup = row(DELIVERED)

    expect(markup).toMatch(/emerald[^>]*>Delivered</)
    expect(textOf(markup)).toContain('معلومة')
    expect(markup).not.toContain('bg-destructive')
    // The headings of the table included.
    const table = render(<LogTable logs={[DELIVERED]} onOpen={() => {}} />)
    expect(textOf(table)).not.toMatch(/خطأ|Failed/)
  })

  it.each(['WEBHOOK_DISABLED', 'WEBHOOK_EVENT_NOT_SELECTED', 'WEBHOOK_NOT_CONFIGURED'])(
    'shows a message skipped with %s in a neutral colour (outcomes §8)',
    (error_code) => {
      const markup = row({ ...SKIPPED, error_code })

      expect(markup).toMatch(/bg-muted text-muted-foreground[^>]*>Skipped</)
      expect(markup).not.toContain('bg-destructive')
    },
  )

  it.each([
    ['a webhook failure', WEBHOOK],
    ['a system error with a code of its own', { ...WEBHOOK, error_code: 'WEBHOOK_SOMETHING_NEW' }],
    ['a request, next to its status', { ...REFUSED, level: 'error' as const, status: 500 }],
  ])('shows as failed %s (outcomes §8)', (_case, log) => {
    expect(row(log)).toMatch(/bg-destructive\/15 text-destructive[^>]*>Failed</)
    if (log.status) expect(textOf(row(log))).toContain(`${log.status}`)
  })

  it('has no outcome for a refused request or a code it does not know', () => {
    const unknown = { ...DELIVERED, error_code: 'WEBHOOK_SOMETHING_NEW' }

    expect(textOf(row(unknown))).toContain(DELIVERED.message!)
    for (const log of [REFUSED, unknown]) {
      expect(textOf(row(log))).not.toMatch(/Delivered|Skipped|Failed/)
    }
  })

  it('shows a message as text, whatever is in it (TC-9)', () => {
    const markup = row({ ...REFUSED, message: '<img src=x onerror=alert(1)>\u202Etxt' })

    expect(markup).not.toContain('<img')
    expect(markup).toContain('&lt;img src=x onerror=alert(1)&gt;txt')
  })
})

describe('the details of a record (AC-7, AC-9, AC-10)', () => {
  const details = (log: ActivityLog) => render(<LogDetails log={log} onShowResults={() => {}} />)

  it('shows every field the server sent', () => {
    const markup = details({ ...REFUSED, detail: 'dial tcp: refused' })
    const asSent = ['acc_123', 'req-refused', 'POST', '/send/message', '400', '3 ms', 'Shipping']
    asSent.push('key_1', 'D1', 'VALIDATION_ERROR', 'phone: cannot be blank.', 'dial tcp: refused')
    const translated = ['تحذير', 'طلب API', 'service key']

    for (const value of [...asSent, ...translated]) {
      expect(textOf(markup)).toContain(` ${value} `)
    }
    expect(markup).toContain(`dateTime="${REFUSED.created_at}"`)
    expect(textOf(markup)).not.toContain('—')
  })

  it('shows "—" for every field that is null', () => {
    const none = { ...REFUSED, ...NOTHING, account_id: null, device_id: null, error_code: null }
    expect(textOf(details({ ...none, message: null })).match(/—/g)).toHaveLength(12)
  })

  it.each([
    [WEBHOOK, 'Failed'],
    [DELIVERED, 'Delivered'],
    [{ ...SKIPPED, message: 'skipped' }, 'Skipped'],
  ])(
    'explains a webhook code in Arabic and keeps the original message (TC-6): %j',
    (log, outcome) => {
      const text = textOf(details(log))

      expect(text).toContain(webhookResult(log.error_code)!.text)
      expect(text).toContain(log.message!)
      expect(text).toContain(outcome)
    },
  )

  it('says what "delivered" does not prove, and only there (outcomes §5)', () => {
    const hint = 'تحقق من الـ logs عند الجهة المستقبلة'

    expect(details(DELIVERED)).toContain(hint)
    for (const log of [SKIPPED, WEBHOOK, REFUSED]) expect(details(log)).not.toContain(hint)
  })

  it('leads from an undelivered message to the webhook settings of its device (outcomes §8)', () => {
    const settings = 'إعدادات الـ webhook</button>'
    expect(details(SKIPPED)).not.toContain(settings)

    session.permissions = ['devices.webhook.read']
    for (const log of [SKIPPED, WEBHOOK]) expect(details(log)).toContain(settings)
    for (const log of [DELIVERED, REFUSED, { ...SKIPPED, device_id: null }]) {
      expect(details(log)).not.toContain(settings)
    }
  })

  it('shows only the message for a code it does not know', () => {
    const known = textOf(details(WEBHOOK))
    const unknown = textOf(details({ ...WEBHOOK, error_code: 'WEBHOOK_SOMETHING_NEW' }))

    expect(unknown).toContain(WEBHOOK.message!)
    expect(unknown.length).toBeLessThan(known.length)
  })

  it('shows `detail` as text, and no place for it when it was not sent', () => {
    expect(details({ ...WEBHOOK, detail: '<b>x</b>' })).toContain('&lt;b&gt;x&lt;/b&gt;')
    expect(details(WEBHOOK)).not.toContain('(detail)')
  })
})

describe('an error (AC-12, AC-13)', () => {
  const error = (status: number, code: string, requestId?: string) =>
    render(<LogError error={{ status, code, message: 'why', requestId }} onRetry={() => {}} />)

  it('a server error shows the request id with a copy button, and a retry button', () => {
    const markup = error(500, 'INTERNAL_SERVER_ERROR', 'req-500\u202E')

    expect(markup).toContain('>req-500<')
    expect(markup).toContain('aria-label="نسخ الـ request_id"')
    expect(markup).toContain('إعادة المحاولة')
  })

  it('names no request id when the answer had none', () => {
    expect(error(502, 'HTTP_ERROR')).not.toContain('request_id')
  })

  it('links to the accounts only for somebody who may open them', () => {
    expect(error(404, 'ACCOUNT_NOT_FOUND')).not.toContain('href="/accounts"')
    session.permissions = ['accounts.manage']
    expect(error(404, 'ACCOUNT_NOT_FOUND')).toContain('href="/accounts"')
  })
})
