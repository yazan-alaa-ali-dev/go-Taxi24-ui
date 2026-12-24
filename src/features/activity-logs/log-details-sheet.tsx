import { useRef, type ReactNode } from 'react'
import type { ActivityLog } from '@/api/activity-logs'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { LogError, RequestId } from '@/features/activity-logs/log-error'
import { Code, LevelBadge } from '@/features/activity-logs/log-table'
import {
  ACTOR_LABELS,
  durationText,
  KIND_LABELS,
  recordText,
  webhookExplanation,
} from '@/lib/activity-logs'
import { formatDateTime } from '@/lib/format'

function Text({ label, children }: { label: string; children: string }) {
  return (
    <section className="flex flex-col gap-1.5">
      <h3 className="text-muted-foreground text-xs">{label}</h3>
      <p dir="auto" className="bg-muted/50 rounded-lg border p-3 text-sm break-words">
        {children}
      </p>
    </section>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7rem_minmax(0,1fr)] items-baseline gap-3 py-2">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

/** Every field of a record (§4). `detail` is there only for a holder of `logs.read.all`. */
export function LogDetails({ log, accountName }: { log: ActivityLog; accountName?: string }) {
  const explanation = webhookExplanation(log.error_code)

  return (
    <div className="flex flex-col gap-4">
      {explanation && (
        <p className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400">
          {explanation}
        </p>
      )}
      <Text label="الرسالة (message)">{recordText(log.message, 500)}</Text>
      {log.detail && <Text label="الخطأ الداخلي (detail)">{recordText(log.detail, 2000)}</Text>}

      <dl className="divide-y text-sm">
        <Field label="الوقت">
          <time dir="ltr" dateTime={log.created_at}>
            {formatDateTime(log.created_at)}
          </time>
        </Field>
        <Field label="المستوى">
          <LevelBadge level={log.level} />
        </Field>
        <Field label="النوع">{KIND_LABELS[log.kind] ?? log.kind}</Field>
        <Field label="error_code">
          <Code>{recordText(log.error_code)}</Code>
        </Field>
        <Field label="request_id">
          {log.request_id ? <RequestId value={recordText(log.request_id)} /> : '—'}
        </Field>
        <Field label="method">
          <Code>{recordText(log.method)}</Code>
        </Field>
        <Field label="route">
          <Code>{recordText(log.route)}</Code>
        </Field>
        <Field label="status">
          <Code>{recordText(log.status)}</Code>
        </Field>
        <Field label="المدة">
          <Code>{durationText(log.duration_ms)}</Code>
        </Field>
        <Field label="نوع المرسل">
          {recordText(log.actor_type && (ACTOR_LABELS[log.actor_type] ?? log.actor_type))}
        </Field>
        <Field label="اسم المرسل">
          <bdi>{recordText(log.actor_name)}</bdi>
        </Field>
        <Field label="actor_id">
          <Code>{recordText(log.actor_id)}</Code>
        </Field>
        <Field label="device_id">
          <Code>{recordText(log.device_id)}</Code>
        </Field>
        <Field label="الحساب">
          {accountName && (
            <>
              <bdi>{accountName}</bdi>{' '}
            </>
          )}
          <Code>{recordText(log.account_id)}</Code>
        </Field>
      </dl>
    </div>
  )
}

/**
 * The open record. The list usually holds it already; `log` is missing while a direct
 * link is still loading it, or when `error` says why it could not.
 */
export function LogDetailsSheet({
  logId,
  log,
  accountName,
  error,
  onRetry,
  onClose,
}: {
  logId: string | null
  log: ActivityLog | undefined
  accountName?: string
  error: unknown
  onRetry: () => void
  onClose: () => void
}) {
  // The dialog gives the focus back to its trigger only, and a row of the table is not
  // one. Without this a keyboard user would start again from the top of the page.
  const opener = useRef<Element | null>(null)

  return (
    <Sheet open={logId !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        dir="rtl"
        className="w-full overflow-y-auto sm:max-w-xl"
        onOpenAutoFocus={() => {
          opener.current = document.activeElement
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          if (opener.current instanceof HTMLElement) opener.current.focus()
        }}
      >
        <SheetHeader>
          {/* The close button sits on the right in both directions. */}
          <SheetTitle className="pr-8">تفاصيل السجل</SheetTitle>
          <SheetDescription>
            <Code>{logId}</Code>
          </SheetDescription>
        </SheetHeader>
        <div className="px-4 pb-6">
          {log ? (
            <LogDetails log={log} accountName={accountName} />
          ) : error ? (
            <LogError error={error} onRetry={onRetry} />
          ) : (
            logId && <Skeleton className="h-64" />
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
