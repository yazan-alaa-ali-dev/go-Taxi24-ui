import { Copy, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useHasPermission } from '@/hooks/use-permissions'
import { logErrorNotice, recordText } from '@/lib/activity-logs'
import { toApiError } from '@/lib/api-error'
import { PERMISSIONS } from '@/lib/permissions'

/** A request id with a copy button: it is what finds the request in this same list. */
export function RequestId({ value }: { value: string }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      toast.success('تم النسخ')
    } catch {
      toast.error('تعذّر النسخ — حدّد النص وانسخه يدوياً.')
    }
  }

  return (
    <span className="inline-flex max-w-full items-center gap-1">
      <code dir="ltr" className="font-mono text-xs break-all">
        {value}
      </code>
      <Button size="icon-xs" variant="ghost" aria-label="نسخ الـ request_id" onClick={copy}>
        <Copy />
      </Button>
    </span>
  )
}

/** A failed request of the list, of "load more" or of a single record, and what to do about it. */
export function LogError({
  error,
  nextPage = false,
  onRetry,
  onRestart,
}: {
  error: unknown
  nextPage?: boolean
  onRetry: () => void
  onRestart?: () => void
}) {
  const mayOpenAccounts = useHasPermission(PERMISSIONS.ACCOUNTS_MANAGE)
  const { text, action } = logErrorNotice(error, nextPage)
  const { requestId } = toApiError(error)

  return (
    <Card role="alert" className="border-destructive/50">
      <CardContent className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-destructive flex items-start gap-2">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
            <span>{text}</span>
          </p>
          {requestId && (
            <p className="text-muted-foreground flex flex-wrap items-center gap-1 text-xs">
              request_id: <RequestId value={recordText(requestId, 128)} />
            </p>
          )}
        </div>
        {action === 'retry' && (
          <Button size="sm" variant="outline" onClick={onRetry}>
            إعادة المحاولة
          </Button>
        )}
        {action === 'restart' && (
          <Button size="sm" variant="outline" onClick={onRestart}>
            ابدأ من أحدث السجلات
          </Button>
        )}
        {action === 'accounts' && mayOpenAccounts && (
          <Button asChild size="sm" variant="outline">
            <Link to="/accounts">قائمة الحسابات</Link>
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
