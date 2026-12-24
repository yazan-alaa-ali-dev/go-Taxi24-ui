import { useState, type FormEvent, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Code } from '@/features/activity-logs/log-table'
import { useDevices } from '@/hooks/use-devices'
import {
  accountChoice,
  chooseAccount,
  customPeriod,
  KIND_LABELS,
  KINDS,
  OUTCOME_LABELS,
  OUTCOMES,
  PRESET_LABELS,
  PRESETS,
  recordText,
  toLocalInput,
  WEBHOOK_RESULTS,
  webhookResult,
  type LogFilters,
  type Preset,
} from '@/lib/activity-logs'

/**
 * A field's value before it is applied. It follows the applied value whenever that
 * changes, so going back in history puts the old filter into the form as well. The
 * input is not remounted for it, which would take the keyboard focus away.
 */
function useDraft<T>(applied: T) {
  const [state, setState] = useState({ applied, draft: applied })
  if (state.applied !== applied) setState({ applied, draft: applied })
  return [state.draft, (draft: T) => setState({ applied, draft })] as const
}

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  )
}

/**
 * The filters of the list. A choice applies at once. A typed value applies with the
 * button or Enter, so typing an id does not send one search per letter.
 *
 * `accountNames` is given only on the list of every account.
 */
export function LogFiltersForm({
  filters,
  accountNames,
  onApply,
}: {
  filters: LogFilters
  accountNames?: ReadonlyMap<string, string>
  onApply: (filters: LogFilters) => void
}) {
  const applied = typeof filters.period === 'object' ? filters.period : undefined
  const [period, setPeriod] = useDraft<Preset | 'custom'>(
    typeof filters.period === 'object' ? 'custom' : filters.period,
  )
  const [from, setFrom] = useDraft(applied ? toLocalInput(applied.from) : '')
  const [to, setTo] = useDraft(applied ? toLocalInput(applied.to) : '')
  const [deviceId, setDeviceId] = useDraft(filters.device_id ?? '')
  const [requestId, setRequestId] = useDraft(filters.request_id ?? '')
  const { data: devices } = useDevices()

  const typed = period === 'custom' ? customPeriod(from, to) : filters.period
  const problem = typeof typed === 'object' && 'error' in typed ? typed.error : null

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (typeof typed === 'object' && 'error' in typed) return
    onApply({
      ...filters,
      period: typed,
      device_id: deviceId.trim() || undefined,
      request_id: requestId.trim() || undefined,
    })
  }

  // An account the list does not name — deleted, or not loaded yet — still has to
  // be shown as the filter that is applied.
  const accountIds = new Set(accountNames?.keys())
  if (filters.account_id) accountIds.add(filters.account_id)
  // So does a code of a link that is not a webhook code.
  const otherCode = webhookResult(filters.error_code) ? undefined : filters.error_code

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <Field id="log-period" label="الفترة">
          <Select
            dir="rtl"
            value={period}
            onValueChange={(value) => {
              const preset = PRESETS.find((known) => known === value)
              setPeriod(preset ?? 'custom')
              if (preset) onApply({ ...filters, period: preset })
            }}
          >
            <SelectTrigger id="log-period" className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRESETS.map((preset) => (
                <SelectItem key={preset} value={preset}>
                  {PRESET_LABELS[preset]}
                </SelectItem>
              ))}
              <SelectItem value="custom">فترة مخصصة</SelectItem>
            </SelectContent>
          </Select>
        </Field>

        <Field id="log-kind" label="النوع">
          <Select
            dir="rtl"
            value={filters.kind ?? 'all'}
            onValueChange={(value) =>
              onApply({ ...filters, kind: KINDS.find((known) => known === value) })
            }
          >
            <SelectTrigger id="log-kind" className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الأنواع</SelectItem>
              {KINDS.map((kind) => (
                <SelectItem key={kind} value={kind}>
                  {KIND_LABELS[kind]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field id="log-webhook" label="نتيجة الـ webhook">
          <Select
            dir="rtl"
            value={filters.error_code ?? 'all'}
            onValueChange={(value) =>
              onApply({ ...filters, error_code: value === 'all' ? undefined : value })
            }
          >
            <SelectTrigger id="log-webhook" className="w-64">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل النتائج</SelectItem>
              {otherCode && (
                <SelectItem value={otherCode}>
                  <Code>{recordText(otherCode)}</Code>
                </SelectItem>
              )}
              {OUTCOMES.map((outcome) => (
                <SelectGroup key={outcome}>
                  <SelectLabel>{OUTCOME_LABELS[outcome]}</SelectLabel>
                  {WEBHOOK_RESULTS.filter((result) => result.outcome === outcome).map(
                    ({ code }) => (
                      <SelectItem key={code} value={code}>
                        <Code>{code}</Code>
                      </SelectItem>
                    ),
                  )}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </Field>

        {accountNames && (
          <Field id="log-account" label="الحساب">
            <Select
              dir="rtl"
              value={accountChoice(filters)}
              onValueChange={(choice) => onApply(chooseAccount(filters, choice))}
            >
              <SelectTrigger id="log-account" className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل الحسابات</SelectItem>
                <SelectItem value="none">بدون حساب</SelectItem>
                {[...accountIds].map((id) => (
                  <SelectItem key={id} value={`id:${id}`}>
                    <bdi>{accountNames.get(id) || id}</bdi>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}

        <Field id="log-device" label="device_id">
          <Input
            id="log-device"
            list="log-devices"
            value={deviceId}
            onChange={(event) => setDeviceId(event.target.value)}
            autoComplete="off"
            dir="ltr"
            className="w-40"
          />
          <datalist id="log-devices">
            {devices?.map((device) => (
              <option key={device.id} value={device.id}>
                {device.display_name}
              </option>
            ))}
          </datalist>
        </Field>

        <Field id="log-request" label="request_id">
          <Input
            id="log-request"
            value={requestId}
            onChange={(event) => setRequestId(event.target.value)}
            autoComplete="off"
            dir="ltr"
            className="w-52"
          />
        </Field>

        {period === 'custom' && (
          <>
            <Field id="log-from" label="من">
              <Input
                id="log-from"
                type="datetime-local"
                value={from}
                onChange={(event) => setFrom(event.target.value)}
                aria-invalid={problem !== null}
                aria-describedby="log-period-problem"
                dir="ltr"
                className="w-fit"
              />
            </Field>
            <Field id="log-to" label="إلى">
              <Input
                id="log-to"
                type="datetime-local"
                value={to}
                onChange={(event) => setTo(event.target.value)}
                aria-invalid={problem !== null}
                aria-describedby="log-period-problem"
                dir="ltr"
                className="w-fit"
              />
            </Field>
          </>
        )}

        <Button type="submit" disabled={problem !== null}>
          تطبيق
        </Button>
      </div>

      {problem && (
        <p id="log-period-problem" className="text-destructive text-xs">
          {problem}
        </p>
      )}
      {filters.request_id && (
        <p className="text-muted-foreground text-xs">
          البحث بالـ request_id يشمل كل السجلات المحفوظة، ولا يتقيد بالفترة المختارة.
        </p>
      )}
    </form>
  )
}
