import { memo, type MouseEvent, type ReactNode } from 'react'
import type { ActivityLog, LogLevel } from '@/api/activity-logs'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  actorText,
  durationText,
  LEVEL_LABELS,
  logOutcome,
  OUTCOME_LABELS,
  recordText,
  type LogOutcome,
} from '@/lib/activity-logs'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'

const LEVEL_CLASSES: Record<LogLevel, string> = {
  error: 'bg-destructive/15 text-destructive',
  warn: 'bg-yellow-500/15 text-yellow-700 dark:text-yellow-400',
  info: 'bg-muted text-muted-foreground',
}

export function LevelBadge({ level }: { level: LogLevel }) {
  return <Badge className={LEVEL_CLASSES[level]}>{LEVEL_LABELS[level] ?? level}</Badge>
}

const OUTCOME_CLASSES: Record<LogOutcome, string> = {
  delivered: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  skipped: LEVEL_CLASSES.info,
  failed: LEVEL_CLASSES.error,
}

export function OutcomeBadge({ outcome }: { outcome: LogOutcome }) {
  return <Badge className={OUTCOME_CLASSES[outcome]}>{OUTCOME_LABELS[outcome]}</Badge>
}

/** A route, id or code: left-to-right inside this right-to-left surface. */
export function Code({ children }: { children: ReactNode }) {
  return (
    <code dir="ltr" className="font-mono text-xs break-all">
      {children}
    </code>
  )
}

/**
 * One line of a cell. A text decides its own direction, so a long one is cut at its end
 * and not at its beginning.
 */
function Line({ muted = false, children }: { muted?: boolean; children: ReactNode }) {
  return (
    <p dir="auto" className={cn('truncate text-right', muted && 'text-muted-foreground text-xs')}>
      {children}
    </p>
  )
}

/**
 * One record. Memoised and without a handler or a hook, so opening the drawer or
 * loading more leaves the rows already on screen alone.
 */
export const LogRow = memo(function LogRow({
  log,
  showAccount,
  accountName,
}: {
  log: ActivityLog
  showAccount: boolean
  accountName?: string
}) {
  const outcome = logOutcome(log)

  return (
    <tr
      data-log={log.id}
      className="hover:bg-muted/50 cursor-pointer [&>td]:px-3 [&>td]:py-2.5 [&>td]:align-top"
    >
      <td className="min-w-32">
        {/* The row answers a mouse anywhere; this is what a keyboard reaches. */}
        <button
          type="button"
          aria-haspopup="dialog"
          className="focus-visible:ring-ring/50 rounded text-start outline-none hover:underline focus-visible:ring-3"
        >
          <span className="sr-only">تفاصيل السجل </span>
          <time dir="ltr" dateTime={log.created_at}>
            {formatDateTime(log.created_at)}
          </time>
        </button>
      </td>
      <td>
        <LevelBadge level={log.level} />
      </td>
      <td className="w-full max-w-0 min-w-64">
        {log.kind === 'system' ? (
          // As wide as its text: a short one sits under the column's heading, and a long one
          // fills the cell and leaves room for the dots that say it was cut.
          <p dir="auto" className="line-clamp-2 w-fit">
            {recordText(log.message, 500)}
          </p>
        ) : (
          <>
            <Code>
              {recordText(log.method)} {recordText(log.route)}
            </Code>
            {log.message && <Line muted>{recordText(log.message, 500)}</Line>}
          </>
        )}
      </td>
      <td className="whitespace-nowrap">
        <div className="flex items-center gap-1.5">
          {/* A webhook delivery has no status, and its outcome takes that place. */}
          {(log.status !== null || !outcome) && <Code>{recordText(log.status)}</Code>}
          {outcome && <OutcomeBadge outcome={outcome} />}
        </div>
        <Line muted>
          <Code>{durationText(log.duration_ms)}</Code>
        </Line>
      </td>
      <td className="max-w-48">
        <Line>{actorText(log)}</Line>
        <Line muted>
          <Code>{recordText(log.device_id)}</Code>
        </Line>
      </td>
      {showAccount && (
        <td className="max-w-48">
          {accountName && <Line>{accountName}</Line>}
          <Line muted>
            <Code>{recordText(log.account_id)}</Code>
          </Line>
        </td>
      )}
    </tr>
  )
})

const SKELETON_ROWS = Array.from({ length: 8 }, (_, index) => (
  <tr key={index}>
    <td colSpan={6} className="px-3 py-2.5">
      <Skeleton className="h-8" />
    </td>
  </tr>
))

/**
 * The list. `logs` is missing while the first page loads, and `accountNames` is given
 * only on the list of every account, where a record has to say whose it is.
 */
export function LogTable({
  logs,
  accountNames,
  onOpen,
}: {
  logs: ActivityLog[] | undefined
  accountNames?: ReadonlyMap<string, string>
  onOpen: (logId: string) => void
}) {
  // One handler for the whole table: a handler per row would be a new prop on every
  // row each time the address changes, and all of them would render again.
  const open = (event: MouseEvent<HTMLTableSectionElement>) => {
    const logId = (event.target as Element).closest('tr')?.dataset.log
    if (logId) onOpen(logId)
  }

  return (
    <Card className="py-0">
      <CardContent className="overflow-x-auto p-0">
        <table className="w-full text-sm" aria-busy={logs === undefined}>
          <caption className="sr-only">السجلات، الأحدث أولاً</caption>
          <thead className="text-muted-foreground border-b text-xs">
            <tr className="[&>th]:px-3 [&>th]:py-2 [&>th]:text-start [&>th]:font-medium [&>th]:whitespace-nowrap">
              <th>الوقت</th>
              <th>المستوى</th>
              <th>الطلب أو الحدث</th>
              <th>النتيجة</th>
              <th>المرسل والجهاز</th>
              {accountNames && <th>الحساب</th>}
            </tr>
          </thead>
          <tbody className="divide-y" onClick={open}>
            {logs?.map((log) => (
              <LogRow
                key={log.id}
                log={log}
                showAccount={accountNames !== undefined}
                accountName={accountNames?.get(log.account_id ?? '')}
              />
            )) ?? SKELETON_ROWS}
          </tbody>
        </table>
      </CardContent>
    </Card>
  )
}
