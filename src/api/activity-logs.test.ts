import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { afterEach, describe, expect, it } from 'vitest'
import { http } from '@/lib/http'
import { getActivityLog, listActivityLogs } from './activity-logs'

const originalAdapter = http.defaults.adapter

function respondWith(data: unknown): InternalAxiosRequestConfig[] {
  const sent: InternalAxiosRequestConfig[] = []
  const adapter: AxiosAdapter = async (config) => {
    sent.push(config)
    return { status: 200, data, statusText: '', headers: {}, config } as AxiosResponse
  }
  http.defaults.adapter = adapter
  return sent
}

const page = (results: unknown) => ({ code: 'SUCCESS', message: '', results })
const WINDOW = { from: '2026-01-31T08:00:00.000Z', to: '2026-01-31T09:00:00.000Z' }

afterEach(() => {
  http.defaults.adapter = originalAdapter
})

describe('where the records are read (AC-2)', () => {
  it('every account at /logs, and one account under its own path', async () => {
    const sent = respondWith(page({ items: [], next_cursor: null }))

    await listActivityLogs(null, WINDOW)
    await listActivityLogs('acc_1', WINDOW)
    await listActivityLogs('acc/../x', WINDOW)

    expect(sent.map((request) => request.url)).toEqual([
      '/logs',
      '/accounts/acc_1/logs',
      '/accounts/acc%2F..%2Fx/logs',
    ])
  })

  it('a single record below the same two paths (AC-8)', async () => {
    const sent = respondWith(page({ id: 'rec-1' }))

    await getActivityLog(null, 'rec-1')
    await expect(getActivityLog('acc_1', 'rec-1')).resolves.toEqual({ id: 'rec-1' })

    expect(sent.map((request) => request.url)).toEqual([
      '/logs/rec-1',
      '/accounts/acc_1/logs/rec-1',
    ])
  })
})

describe('what the list sends and accepts', () => {
  it('leaves an absent filter out of the request', async () => {
    const sent = respondWith(page({ items: [], next_cursor: null }))

    await listActivityLogs(null, { ...WINDOW, level: undefined, unassigned: true })

    const uri = new URL(http.getUri(sent[0]), 'https://dash.example')
    expect(Object.fromEntries(uri.searchParams)).toEqual({ ...WINDOW, unassigned: 'true' })
  })

  it('asks for one webhook result of one device (outcomes §7)', async () => {
    const sent = respondWith(page({ items: [], next_cursor: null }))
    const filters = { error_code: 'WEBHOOK_DELIVERED', device_id: 'D1' }

    await listActivityLogs('acc_1', { ...WINDOW, ...filters })

    const uri = new URL(http.getUri(sent[0]), 'https://dash.example')
    expect(Object.fromEntries(uri.searchParams)).toEqual({ ...WINDOW, ...filters })
  })

  it('never sends the correlation id from the browser', async () => {
    // The server's CORS preflight refuses the header (contract §10).
    const sent = respondWith(page({ items: [], next_cursor: null }))

    await listActivityLogs(null, WINDOW)

    expect(sent[0].headers['X-Request-Id']).toBeUndefined()
  })

  it('returns the page as the server sent it', async () => {
    const answer = { items: [{ id: 'rec-1' }], next_cursor: 'opaque' }
    respondWith(page(answer))

    await expect(listActivityLogs('acc_1', WINDOW)).resolves.toEqual(answer)
  })

  it.each(['<html>sign in</html>', page(null), page({}), page([]), ''])(
    'rejects an answer that is not a page of records instead of calling it empty (AC-12): %j',
    async (answer) => {
      respondWith(answer)

      await expect(listActivityLogs('acc_1', WINDOW)).rejects.toMatchObject({
        code: 'MALFORMED_LOG_PAGE',
      })
    },
  )
})
