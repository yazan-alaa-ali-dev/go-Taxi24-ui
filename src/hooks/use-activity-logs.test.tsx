import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  InfiniteQueryObserver,
  onlineManager,
  QueryClient,
  QueryClientProvider,
  QueryObserver,
} from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ActivityLog } from '@/api/activity-logs'
import type { LogFilters } from '@/lib/activity-logs'
import { http } from '@/lib/http'
import { activityLogOptions, activityLogsOptions, useActivityLogs } from './use-activity-logs'

/**
 * Which requests leave, asserted against the real query client and the real axios
 * instance. Only the server is a stand-in. There is no DOM here, so the observers
 * below do what the two hooks do when they are mounted.
 */

interface Answer {
  status?: number
  results?: unknown
}

const NOW = Date.parse('2026-12-24T12:00:00Z')
const FILTERS: LogFilters = { period: '24h', level: 'error' }
const originalAdapter = http.defaults.adapter

let client: QueryClient
let sent: InternalAxiosRequestConfig[]
/** What the server says to the request that was just added to `sent`. */
let answer: () => Answer
/** While set, the server does not answer. */
let silent: boolean

/** Three pages: the cursor counts them, as if it could be read. */
function threePages(): Answer {
  const page = Number(sent.at(-1)!.params.cursor ?? 0)
  return {
    results: { items: [{ id: `rec-${page}` }], next_cursor: page < 2 ? `${page + 1}` : null },
  }
}

const settled = () => new Promise((resolve) => setTimeout(resolve, 20))

function openList(accountId: string | null = 'acc_1', filters = FILTERS) {
  const list = new InfiniteQueryObserver(client, activityLogsOptions(accountId, filters))
  const close = list.subscribe(() => {})
  return { list, close }
}

beforeEach(() => {
  // Only the clock. The query client needs real timers.
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  sent = []
  answer = threePages
  silent = false
  http.defaults.adapter = async (config) => {
    sent.push(config)
    if (silent) return new Promise<AxiosResponse>(() => {})
    const { status = 200, results } = answer()
    const response = {
      status,
      data: status < 400 ? { results } : { code: 'LOG_QUERY_TIMEOUT', message: 'too long' },
      statusText: '',
      headers: {},
      config,
    } as AxiosResponse
    if (status >= 400) throw new AxiosError('failed', 'ERR', config, undefined, response)
    return response
  }
  // The defaults of src/main.tsx, without the wait before the retry.
  client = new QueryClient({
    defaultOptions: { queries: { retry: 1, retryDelay: 0, refetchOnWindowFocus: false } },
  })
  client.mount()
})

afterEach(() => {
  client.unmount()
  onlineManager.setOnline(true)
  http.defaults.adapter = originalAdapter
  vi.useRealTimers()
})

describe('load more (AC-5, TC-1)', () => {
  it('repeats the first request and adds only the cursor', async () => {
    const { list, close } = openList()
    await settled()
    vi.setSystemTime(NOW + 10 * 60_000)
    await list.fetchNextPage()
    await list.fetchNextPage()

    const [first, ...next] = sent.map((request) => request.params)
    expect(first).toEqual({ level: 'error', from: expect.any(String), to: expect.any(String) })
    expect(next).toEqual([
      { ...first, cursor: '1' },
      { ...first, cursor: '2' },
    ])
    expect(list.getCurrentResult().data?.pages.flatMap((page) => page.items)).toHaveLength(3)
    close()
  })

  it('has nothing more to load once the cursor is null', async () => {
    const { list, close } = openList()
    await settled()
    expect(list.getCurrentResult().hasNextPage).toBe(true)
    await list.fetchNextPage()
    await list.fetchNextPage()

    expect(list.getCurrentResult().hasNextPage).toBe(false)
    close()
  })

  it('keeps the loaded pages when the next one fails, and sends it once (AC-12, AC-13, TC-15)', async () => {
    const { list, close } = openList()
    await settled()
    answer = () => ({ status: 503 })
    await list.fetchNextPage()

    const result = list.getCurrentResult()
    expect(sent).toHaveLength(2)
    expect(result.isFetchNextPageError).toBe(true)
    expect(result.data?.pages).toHaveLength(1)

    // The user presses the button again, and the same page is asked for.
    answer = threePages
    await list.fetchNextPage()
    expect(sent[2].params).toEqual(sent[1].params)
    expect(list.getCurrentResult().data?.pages).toHaveLength(2)
    close()
  })
})

describe('starting again (AC-4)', () => {
  /** The function the panel gets, taken out of a real render. */
  function restartOf(accountId: string | null, filters: LogFilters) {
    let restart = () => {}
    function Probe() {
      restart = useActivityLogs(accountId, filters).restart
      return null
    }
    renderToStaticMarkup(
      <QueryClientProvider client={client}>
        <Probe />
      </QueryClientProvider>,
    )
    return restart
  }

  it('a refresh asks for the first page only, up to the present', async () => {
    const { list, close } = openList()
    await settled()
    await list.fetchNextPage()
    vi.setSystemTime(NOW + 10 * 60_000)

    restartOf('acc_1', FILTERS)()
    // Nothing of the old list is shown as if it were the new one.
    expect(list.getCurrentResult().isPending).toBe(true)
    await settled()

    expect(sent).toHaveLength(3)
    expect(sent[2].params.cursor).toBeUndefined()
    expect(Date.parse(sent[2].params.to) - Date.parse(sent[0].params.to)).toBe(10 * 60_000)
    expect(list.getCurrentResult().data?.pages).toHaveLength(1)
    close()
  })

  it('a changed filter starts without a cursor and without the old rows (TC-2)', async () => {
    const { list, close } = openList(null)
    await settled()
    await list.fetchNextPage()

    list.setOptions(activityLogsOptions(null, { ...FILTERS, unassigned: true }))
    expect(list.getCurrentResult().data).toBeUndefined()
    await settled()

    expect(sent[2].params).toMatchObject({ level: 'error', unassigned: true })
    expect(sent[2].params.cursor).toBeUndefined()
    expect(sent[2].params.account_id).toBeUndefined()
    close()
  })

  it('a changed filter cancels the search it replaces', async () => {
    silent = true
    const { list, close } = openList()
    await settled()
    list.setOptions(activityLogsOptions('acc_1', { period: '1h' }))
    await settled()

    expect(sent.map((request) => request.signal?.aborted)).toEqual([true, false])
    close()
  })
})

describe('a failed request is not repeated (AC-13, TC-5)', () => {
  it('neither at once nor when the network returns', async () => {
    answer = () => ({ status: 503 })
    const { list, close } = openList()
    await settled()
    onlineManager.setOnline(false)
    onlineManager.setOnline(true)
    await settled()

    expect(list.getCurrentResult().isError).toBe(true)
    expect(sent).toHaveLength(1)
    close()
  })

  it('and the same holds for a single record', async () => {
    answer = () => ({ status: 500 })
    const record = new QueryObserver(client, activityLogOptions('acc_1', 'rec-1'))
    const close = record.subscribe(() => {})
    await settled()
    onlineManager.setOnline(false)
    onlineManager.setOnline(true)
    await settled()

    expect(sent.map((request) => request.url)).toEqual(['/accounts/acc_1/logs/rec-1'])
    close()
  })
})

describe('a single record (AC-8, TC-6)', () => {
  it('is not asked for when none is open', async () => {
    const record = new QueryObserver(client, activityLogOptions('acc_1', null))
    const close = record.subscribe(() => {})
    await settled()

    expect(sent).toHaveLength(0)
    close()
  })

  it('is not asked for when the list holds it, nor when that list starts again', async () => {
    const listed = { id: 'rec-1' } as ActivityLog
    const record = new QueryObserver(client, activityLogOptions('acc_1', 'rec-1', listed))
    const close = record.subscribe(() => {})
    await settled()
    // The list is empty for a moment. The drawer still shows the record then.
    record.setOptions(activityLogOptions('acc_1', 'rec-1', undefined))
    await settled()

    expect(record.getCurrentResult().data).toEqual(listed)
    expect(sent).toHaveLength(0)
    close()
  })

  it('is read by id for a direct link', async () => {
    answer = () => ({ results: { id: 'rec-9' } })
    const record = new QueryObserver(client, activityLogOptions(null, 'rec-9'))
    const close = record.subscribe(() => {})
    await settled()

    expect(sent.map((request) => request.url)).toEqual(['/logs/rec-9'])
    expect(record.getCurrentResult().data).toEqual({ id: 'rec-9' })
    close()
  })
})

it('no record stays in memory once the page is left', async () => {
  const { close } = openList()
  const record = new QueryObserver(client, activityLogOptions('acc_1', 'rec-1'))
  const closeRecord = record.subscribe(() => {})
  await settled()
  expect(client.getQueryCache().getAll()).toHaveLength(2)

  close()
  closeRecord()
  await settled()
  expect(client.getQueryCache().getAll()).toHaveLength(0)
})
