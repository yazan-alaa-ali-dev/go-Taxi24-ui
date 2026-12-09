import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { KeyRound, Loader2, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { listServiceKeys, revokeServiceKey, type ServiceKey } from '@/api/service-keys'
import { EmptyState } from '@/components/shared/empty-state'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { CreateServiceKeyDialog } from '@/features/service-keys/create-service-key-dialog'
import { IntegrationGuide } from '@/features/service-keys/integration-guide'
import { toApiError } from '@/lib/api-error'
import { serviceKeysKey } from '@/lib/query-keys'
import {
  BADGE_LABELS,
  formatKeyDate,
  keyBadge,
  liveKeyCount,
  MAX_ACTIVE_KEYS,
  ORIGIN_LABELS,
  relativeTime,
  serviceKeyErrorMessage,
  type KeyBadge,
} from '@/lib/service-keys'
import { displayText } from '@/lib/surfaces'

const BADGE_CLASSES: Record<KeyBadge, string> = {
  revoked: 'bg-muted text-muted-foreground',
  expired: 'bg-orange-500/15 text-orange-700 dark:text-orange-400',
  expiring: 'bg-yellow-500/15 text-yellow-700 dark:text-yellow-400',
  active: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
}

/**
 * The account's service keys (docs/service-keys-frontend-guide.md §1–§7).
 *
 * Rendered by `account-detail.tsx` only for a holder of `accounts.manage`, and
 * that route already confines an account administrator to their own account
 * (`mayEnterAccount`) while letting `accounts.manage.all` open any — so the
 * `accountId` here is always one the principal may manage. The server enforces
 * the same on every request; hiding is an affordance, not the control.
 *
 * Arabic and right-to-left, as the guide specifies; code and identifiers inside
 * it stay left-to-right.
 */
export function ServiceKeysPanel({ accountId }: { accountId: string }) {
  const queryClient = useQueryClient()
  // Set by a create that answered `503 SERVICE_KEYS_NOT_CONFIGURED`, and kept
  // for as long as this panel is mounted (§6): list and revoke still work.
  const [notConfigured, setNotConfigured] = useState(false)
  const [revoking, setRevoking] = useState<ServiceKey | null>(null)

  const keys = useQuery({
    queryKey: serviceKeysKey(accountId),
    queryFn: () => listServiceKeys(accountId),
  })

  const reload = () => void queryClient.invalidateQueries({ queryKey: serviceKeysKey(accountId) })

  const revoke = useMutation({
    mutationFn: (key: ServiceKey) => revokeServiceKey(accountId, key.id),
    onSuccess: (updated) => {
      // The row changes at once from the response, then the list is re-read.
      queryClient.setQueryData<ServiceKey[]>(serviceKeysKey(accountId), (current) =>
        current?.map((key) => (key.id === updated.id ? updated : key)),
      )
      toast.success('تم إلغاء المفتاح')
      reload()
    },
    onError: (error) => {
      toast.error(serviceKeyErrorMessage(error))
      if (toApiError(error).status === 404) reload()
    },
  })

  const now = Date.now()
  const rows = keys.data ?? []
  const live = liveKeyCount(rows, now)
  const atLimit = live >= MAX_ACTIVE_KEYS

  return (
    <div dir="rtl" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="font-heading flex items-center gap-2 text-base font-medium">
            <KeyRound className="size-4" />
            Service Keys
          </h2>
          <p className="text-muted-foreground text-sm">
            مفاتيح طويلة الأمد تتيح لنظام خارجي الإرسال باسم هذا الحساب بدون تسجيل دخول.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-muted-foreground text-sm">
            <span className="tabular-nums" dir="ltr">
              {live} / {MAX_ACTIVE_KEYS}
            </span>{' '}
            مفاتيح فعّالة
          </span>
          <CreateServiceKeyDialog
            accountId={accountId}
            disabled={atLimit || notConfigured || keys.isLoading}
            onCreated={reload}
            onNotConfigured={() => setNotConfigured(true)}
          />
        </div>
      </div>

      {notConfigured && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <span>
            ميزة Service Keys غير مفعّلة على الـ server، لذلك لا يمكن إنشاء مفاتيح جديدة — تواصل مع
            مسؤول النظام. عرض المفاتيح الحالية وإلغاؤها ما زالا متاحين.
          </span>
        </div>
      )}

      {atLimit && !notConfigured && (
        <p className="text-muted-foreground text-xs">
          وصلت للحد الأقصى ({MAX_ACTIVE_KEYS}) من المفاتيح الفعّالة — ألغِ مفتاحاً قديماً لإنشاء
          مفتاح جديد.
        </p>
      )}

      {keys.error && (
        <Card className="border-destructive/50">
          <CardContent className="text-destructive py-4 text-sm">
            تعذّر تحميل المفاتيح: {serviceKeyErrorMessage(keys.error)}
          </CardContent>
        </Card>
      )}

      {keys.isLoading ? (
        <Skeleton className="h-40" />
      ) : rows.length > 0 ? (
        <Card>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="text-muted-foreground border-b text-xs">
                <tr className="[&>th]:px-3 [&>th]:py-2 [&>th]:text-start [&>th]:font-medium [&>th]:whitespace-nowrap">
                  <th>الاسم</th>
                  <th>key_prefix</th>
                  <th>الـ scopes</th>
                  <th>المصدر</th>
                  <th>الحالة</th>
                  <th>الانتهاء</th>
                  <th>آخر استخدام</th>
                  <th>الإنشاء</th>
                  <th>
                    <span className="sr-only">الإجراءات</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((key) => {
                  const badge = keyBadge(key, now)
                  return (
                    <tr key={key.id} className="[&>td]:px-3 [&>td]:py-2.5 [&>td]:align-middle">
                      <td className="max-w-48 truncate font-medium" dir="auto">
                        {displayText(key.name, 64)}
                      </td>
                      <td>
                        <code dir="ltr" className="font-mono text-xs whitespace-nowrap">
                          {key.key_prefix}
                        </code>
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-1" dir="ltr">
                          {key.scopes.map((scope) => (
                            <Badge key={scope} variant="outline" className="font-mono">
                              {scope}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="whitespace-nowrap">
                        <code dir="ltr" className="font-mono text-xs">
                          {key.origin_kind}
                        </code>
                        <span className="sr-only">{ORIGIN_LABELS[key.origin_kind]?.title}</span>
                      </td>
                      <td>
                        <Badge className={BADGE_CLASSES[badge]}>{BADGE_LABELS[badge]}</Badge>
                      </td>
                      <td className="whitespace-nowrap">
                        {formatKeyDate(key.expires_at, 'لا ينتهي')}
                      </td>
                      <td
                        className="whitespace-nowrap"
                        title={key.last_used_at ? formatKeyDate(key.last_used_at, '') : undefined}
                      >
                        {relativeTime(key.last_used_at, now)}
                      </td>
                      <td className="whitespace-nowrap">{formatKeyDate(key.created_at, '—')}</td>
                      <td className="text-end">
                        {key.status !== 'revoked' && (
                          <Button
                            size="xs"
                            variant="destructive"
                            disabled={revoke.isPending}
                            onClick={() => setRevoking(key)}
                          >
                            {revoke.isPending && revoke.variables?.id === key.id && (
                              <Loader2 className="size-3 animate-spin" />
                            )}
                            إلغاء
                          </Button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      ) : (
        !keys.error && (
          <EmptyState
            icon={KeyRound}
            title="لا توجد مفاتيح بعد"
            hint="أنشئ مفتاحاً لربط نظام خارجي."
          />
        )
      )}

      <IntegrationGuide />

      <AlertDialog open={revoking !== null} onOpenChange={(open) => !open && setRevoking(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>
              إلغاء المفتاح «{revoking ? displayText(revoking.name, 64) : ''}»؟
            </AlertDialogTitle>
            <AlertDialogDescription>
              <code dir="ltr" className="font-mono text-xs">
                {revoking?.key_prefix}
              </code>
              <br />
              أي نظام يستخدم هذا المفتاح سيتوقف فوراً، ولا يمكن التراجع.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>تراجع</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90 text-white"
              onClick={() => revoking && revoke.mutate(revoking)}
            >
              إلغاء المفتاح
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
