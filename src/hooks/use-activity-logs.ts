import {
  infiniteQueryOptions,
  queryOptions,
  useInfiniteQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  getActivityLog,
  listActivityLogs,
  type ActivityLog,
  type ActivityLogQuery,
} from '@/api/activity-logs'
import { logsQuery, type LogFilters } from '@/lib/activity-logs'
import { activityLogKey, activityLogsKey } from '@/lib/query-keys'

/**
 * A log request leaves only when the user asks for one. A search may keep the
 * server's database busy for ten seconds (contract §9), so a failed one must not be
 * sent again behind the user's back.
 *
 * Each line closes a different way that happens: the client's default of one retry
 * (`src/main.tsx`), the refetch of a failed query when the network returns, and the
 * refetch of a list that counts as stale. `gcTime` drops the records as soon as
 * nothing shows them, because `detail` holds internal error text.
 */
const ONLY_WHEN_ASKED = {
  retry: false,
  refetchOnReconnect: false,
  staleTime: Infinity,
  gcTime: 0,
} as const

/**
 * The list, page by page. `accountId` is `null` for every account's.
 *
 * The time window is worked out when the first page is fetched, and each next page
 * is that same request plus the server's cursor. `from`, `to` and the filters
 * therefore cannot change between two pages.
 */
export function activityLogsOptions(accountId: string | null, filters: LogFilters) {
  return infiniteQueryOptions({
    ...ONLY_WHEN_ASKED,
    queryKey: activityLogsKey(accountId, filters),
    queryFn: async ({ pageParam, signal }) => {
      const query = pageParam ?? logsQuery(filters, Date.now())
      const { items, next_cursor } = await listActivityLogs(accountId, query, signal)
      return { items, next: next_cursor === null ? null : { ...query, cursor: next_cursor } }
    },
    initialPageParam: null as ActivityLogQuery | null,
    getNextPageParam: (page) => page.next,
  })
}

/**
 * One record by id, or none for `null`. Only a direct link asks the server for it: the list
 * has every field, so a `listed` record is taken over as it is. An open record therefore
 * does not depend on the list any more, and starting that again does not ask for it.
 */
export function activityLogOptions(
  accountId: string | null,
  logId: string | null,
  listed?: ActivityLog,
) {
  return queryOptions({
    ...ONLY_WHEN_ASKED,
    queryKey: activityLogKey(accountId, logId),
    queryFn: ({ signal }) => getActivityLog(accountId, logId!, signal),
    enabled: logId !== null,
    initialData: listed,
  })
}

export function useActivityLogs(accountId: string | null, filters: LogFilters) {
  const queryClient = useQueryClient()
  const options = activityLogsOptions(accountId, filters)

  return {
    list: useInfiniteQuery(options),
    /**
     * Start again from the newest record. A reset rather than a refetch: a refetch
     * asks for every loaded page once more, within the old time window.
     */
    restart: () => void queryClient.resetQueries({ queryKey: options.queryKey, exact: true }),
  }
}
