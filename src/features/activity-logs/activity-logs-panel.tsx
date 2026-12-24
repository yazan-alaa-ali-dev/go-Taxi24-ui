import { useMemo, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Loader2, RefreshCw, ScrollText } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { EmptyState } from '@/components/shared/empty-state'
import { PermissionDenied } from '@/components/shared/permission-denied'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { LogDetailsSheet } from '@/features/activity-logs/log-details-sheet'
import { LogError } from '@/features/activity-logs/log-error'
import { LogFiltersForm } from '@/features/activity-logs/log-filters'
import { LogTable } from '@/features/activity-logs/log-table'
import { WebhookGuide } from '@/features/activity-logs/webhook-guide'
import { useAccounts } from '@/hooks/use-accounts'
import { activityLogOptions, useActivityLogs } from '@/hooks/use-activity-logs'
import { useHasPermission } from '@/hooks/use-permissions'
import {
  deviceResults,
  emptyNotice,
  LEVELS,
  logsSource,
  readFilters,
  readLogId,
  withoutContradiction,
  writeFilters,
  type LogFilters,
} from '@/lib/activity-logs'
import { toApiError } from '@/lib/api-error'
import { PERMISSIONS } from '@/lib/permissions'
import { displayText, MAX_ACCOUNT_NAME } from '@/lib/surfaces'
import { cn } from '@/lib/utils'
import { useAuth } from '@/stores/auth'

/**
 * The activity log (`docs/activity-logs-frontend-contract.md`): every API request, the
 * server errors no response ever showed, and what became of each message that was meant
 * for a webhook (`docs/activity-logs-webhook-outcomes-contract.md`).
 *
 * A holder of `logs.read.all` reads every account's records, and anybody else their
 * own account's alone. The account an operator has entered (`stores/account`) plays no
 * part here: a request is recorded under the account of whoever sent it.
 *
 * Arabic and right-to-left, as the contract words it. Codes and routes stay
 * left-to-right inside it.
 */
export function ActivityLogsPanel() {
  const mayReadAll = useHasPermission(PERMISSIONS.LOGS_READ_ALL)
  const ownAccountId = useAuth((state) => state.user?.account_id)
  const accountId = logsSource(mayReadAll, ownAccountId)

  return (
    <div dir="rtl">
      {accountId === undefined ? (
        <EmptyState
          icon={ScrollText}
          title="لا يوجد حساب لعرض سجلاته"
          hint="المستخدم الحالي غير مرتبط بأي حساب. تواصل مع مسؤول النظام لربطه بحساب."
        />
      ) : (
        <LogList accountId={accountId} />
      )}
    </div>
  )
}

function LogList({ accountId }: { accountId: string | null }) {
  const everyAccount = accountId === null
  const [params, setParams] = useSearchParams()
  const filters = readFilters(params, everyAccount)
  const logId = readLogId(params)
  const refreshButton = useRef<HTMLButtonElement>(null)

  const { list, restart } = useActivityLogs(accountId, filters)
  const logs = list.data?.pages.flatMap((page) => page.items)
  const listed = logs?.find((log) => log.id === logId)
  const record = useQuery(activityLogOptions(accountId, logId, listed))
  const log = record.data

  const { data: accounts } = useAccounts()
  const accountNames = useMemo(
    () =>
      new Map(
        accounts?.map((account): [string, string] => [
          account.account_id,
          displayText(account.name, MAX_ACCOUNT_NAME),
        ]),
      ),
    [accounts],
  )

  const refused = [list.error, record.error].some(
    (error) => toApiError(error).code === 'PERMISSION_DENIED',
  )
  if (refused) return <PermissionDenied />

  const apply = (next: LogFilters) => {
    const address = writeFilters(withoutContradiction(filters, next))
    if (address.toString() !== writeFilters(filters).toString()) {
      setParams(address)
      return
    }
    // The same filters again are a wish for newer records, not a new address. The drawer
    // can ask for them too, and must not stay open over them.
    restart()
    if (logId) open(null)
  }

  // Replaces the address, so Back leads to the previous filters and not through every
  // record that was opened.
  const open = (id: string | null) => {
    const address = writeFilters(filters)
    if (id) address.set('log', id)
    setParams(address, { replace: true })
  }

  const empty = logs?.length === 0 ? emptyNotice(filters, Date.now()) : null
  const offer = empty?.offer
  const level = filters.level ?? 'all'

  return (
    <>
      <Tabs
        dir="rtl"
        // Arrow keys only move the focus. Every tab they passed would send a search.
        activationMode="manual"
        value={level}
        onValueChange={(value) =>
          apply({ ...filters, level: LEVELS.find((known) => known === value) })
        }
        className="gap-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="all">الكل</TabsTrigger>
            <TabsTrigger value="error">الأخطاء فقط</TabsTrigger>
            <TabsTrigger value="warn">التحذيرات</TabsTrigger>
            <TabsTrigger value="info">المعلومات</TabsTrigger>
          </TabsList>
          <Button ref={refreshButton} variant="outline" onClick={restart}>
            <RefreshCw className={cn(list.isFetching && 'animate-spin')} />
            تحديث
          </Button>
        </div>

        <LogFiltersForm
          filters={filters}
          accountNames={everyAccount ? accountNames : undefined}
          onApply={apply}
        />
        <WebhookGuide />

        <TabsContent value={level} className="flex flex-col gap-4">
          {empty ? (
            <EmptyState
              icon={ScrollText}
              title={empty.title}
              hint={empty.hint}
              action={
                offer && (
                  <Button variant="outline" onClick={() => apply(offer.filters)}>
                    {offer.label}
                  </Button>
                )
              }
            />
          ) : (
            (logs || list.isPending) && (
              <LogTable
                logs={logs}
                accountNames={everyAccount ? accountNames : undefined}
                onOpen={open}
              />
            )
          )}

          {list.error && !list.isFetching ? (
            <LogError
              error={list.error}
              nextPage={list.isFetchNextPageError}
              onRetry={() => (logs ? void list.fetchNextPage() : restart())}
              onRestart={restart}
            />
          ) : (
            list.hasNextPage && (
              <Button
                variant="outline"
                className="self-center"
                disabled={list.isFetchingNextPage}
                onClick={() => void list.fetchNextPage()}
              >
                {list.isFetchingNextPage && <Loader2 className="animate-spin" />}
                تحميل المزيد
              </Button>
            )
          )}
        </TabsContent>
      </Tabs>

      <LogDetailsSheet
        logId={logId}
        log={log}
        accountName={everyAccount ? accountNames.get(log?.account_id ?? '') : undefined}
        error={record.error}
        focusFallback={refreshButton}
        onRetry={() => void record.refetch()}
        onShowResults={(deviceId) => apply(deviceResults(deviceId))}
        onClose={() => open(null)}
      />
    </>
  )
}
