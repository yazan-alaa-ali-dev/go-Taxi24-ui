import { useState, type FormEvent } from 'react'
import { Check, Copy, KeyRound, Loader2, Plus, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import {
  createServiceKey,
  SERVICE_KEY_SCOPES,
  type ServiceKeyOrigin,
  type ServiceKeyScope,
} from '@/api/service-keys'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useHasPermission } from '@/hooks/use-permissions'
import { PERMISSIONS } from '@/lib/permissions'
import {
  EXPIRY_LABELS,
  expiryToIso,
  isNotConfigured,
  NAME_MAX,
  nameError,
  nameLength,
  ORIGIN_LABELS,
  SCOPE_LABELS,
  serviceKeyErrorMessage,
  type ExpiryChoice,
} from '@/lib/service-keys'

const PRESETS: { label: string; scopes: ServiceKeyScope[] }[] = [
  { label: 'رسائل فقط', scopes: ['messages.send'] },
  { label: 'OTP كامل', scopes: ['otp.send', 'otp.verify'] },
]

const EXPIRY_CHOICES: ExpiryChoice[] = ['never', '30d', '90d', '365d', 'custom']
const ORIGINS: ServiceKeyOrigin[] = ['system', 'ai_agent']

/**
 * The create modal (guide §4.3) and, after a `201`, the one-time reveal (§4.4).
 *
 * **Why the create call is not a `useMutation`.** TanStack keeps a mutation's
 * `data` in its MutationCache after the component that ran it is gone, and that
 * `data` would be the raw key. A plain awaited call puts the key in exactly one
 * place — the `revealed` state below — which is cleared when the reveal dialog
 * closes, satisfying §5: no storage, no logging, nothing left in memory after
 * the modal. Do not "tidy" this into a mutation without solving that.
 */
export function CreateServiceKeyDialog({
  accountId,
  disabled,
  onCreated,
  onNotConfigured,
}: {
  accountId: string
  disabled: boolean
  /** Refresh the list. Called on success and again when the reveal closes. */
  onCreated: () => void
  onNotConfigured: () => void
}) {
  // The scope ceiling (§1): a principal may not grant what it does not hold.
  // Three fixed hooks rather than a loop, so the hook order never changes.
  const held: Record<ServiceKeyScope, boolean> = {
    'messages.send': useHasPermission(PERMISSIONS.MESSAGES_SEND),
    'otp.send': useHasPermission(PERMISSIONS.OTP_SEND),
    'otp.verify': useHasPermission(PERMISSIONS.OTP_VERIFY),
  }

  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [scopes, setScopes] = useState<ServiceKeyScope[]>([])
  const [origin, setOrigin] = useState<ServiceKeyOrigin>('system')
  const [expiry, setExpiry] = useState<ExpiryChoice>('never')
  const [customExpiry, setCustomExpiry] = useState('')
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  // The raw key. Lives here, in memory, only while the reveal dialog is open.
  const [revealed, setRevealed] = useState<{ key: string; name: string } | null>(null)

  const reset = () => {
    setName('')
    setScopes([])
    setOrigin('system')
    setExpiry('never')
    setCustomExpiry('')
    setFailure(null)
  }

  const nameProblem = name === '' ? null : nameError(name)
  const expiryResult = expiryToIso(expiry, customExpiry, Date.now())
  const expiryProblem =
    'error' in expiryResult && !(expiry === 'custom' && customExpiry === '')
      ? expiryResult.error
      : null
  const ready =
    nameError(name) === null &&
    scopes.length > 0 &&
    scopes.every((scope) => held[scope]) &&
    'value' in expiryResult &&
    !pending

  const toggleScope = (scope: ServiceKeyScope, checked: boolean) => {
    setScopes((current) =>
      checked
        ? SERVICE_KEY_SCOPES.filter((s) => s === scope || current.includes(s))
        : current.filter((s) => s !== scope),
    )
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    // Re-checked at submit time against a fresh clock: a custom date can slip
    // into the past while the dialog sits open.
    const expiresAt = expiryToIso(expiry, customExpiry, Date.now())
    if (!ready || !('value' in expiresAt)) return
    setPending(true)
    setFailure(null)
    try {
      const created = await createServiceKey(accountId, {
        name,
        scopes,
        origin_kind: origin,
        expires_at: expiresAt.value,
      })
      setRevealed({ key: created.key, name: created.name })
      setOpen(false)
      reset()
      onCreated()
    } catch (error) {
      if (isNotConfigured(error)) onNotConfigured()
      setFailure(serviceKeyErrorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <Button size="sm" disabled={disabled} onClick={() => setOpen(true)}>
        <Plus className="size-4" />
        إنشاء مفتاح
      </Button>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (pending) return
          setOpen(next)
          if (!next) reset()
        }}
      >
        <DialogContent dir="rtl" showCloseButton={false} className="sm:max-w-lg">
          <form onSubmit={submit} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>إنشاء service key</DialogTitle>
              <DialogDescription>
                امنح المفتاح أقل scopes ممكنة. سيظهر المفتاح مرة واحدة فقط بعد الإنشاء.
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="service-key-name">الاسم</Label>
                <span
                  className={`text-xs tabular-nums ${nameLength(name) > NAME_MAX ? 'text-destructive' : 'text-muted-foreground'}`}
                  dir="ltr"
                >
                  {nameLength(name)}/{NAME_MAX}
                </span>
              </div>
              <Input
                id="service-key-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="crm-integration"
                aria-invalid={nameProblem !== null}
                autoComplete="off"
                dir="auto"
              />
              {nameProblem && <p className="text-destructive text-xs">{nameProblem}</p>}
            </div>

            <fieldset className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <legend className="text-sm font-medium">الصلاحيات (scopes)</legend>
                <div className="flex gap-1.5">
                  {PRESETS.map((preset) => (
                    <Button
                      key={preset.label}
                      type="button"
                      size="xs"
                      variant="outline"
                      disabled={!preset.scopes.every((scope) => held[scope])}
                      onClick={() => setScopes(preset.scopes)}
                    >
                      {preset.label}
                    </Button>
                  ))}
                </div>
              </div>
              {SERVICE_KEY_SCOPES.map((scope) => {
                const row = (
                  <label
                    className={`flex items-start gap-2 rounded-lg border p-2.5 ${held[scope] ? 'cursor-pointer' : 'opacity-60'}`}
                  >
                    <Checkbox
                      checked={scopes.includes(scope)}
                      disabled={!held[scope]}
                      onCheckedChange={(checked) => toggleScope(scope, checked === true)}
                      className="mt-0.5"
                    />
                    <span className="flex flex-col gap-0.5">
                      <code dir="ltr" className="font-mono text-xs">
                        {scope}
                      </code>
                      <span className="text-muted-foreground text-xs">{SCOPE_LABELS[scope]}</span>
                    </span>
                  </label>
                )
                if (held[scope]) return <div key={scope}>{row}</div>
                // A disabled control fires no pointer events, so the tooltip is
                // anchored on a wrapper rather than on the checkbox itself.
                return (
                  <Tooltip key={scope}>
                    <TooltipTrigger asChild>
                      <div tabIndex={0}>{row}</div>
                    </TooltipTrigger>
                    <TooltipContent>لا تملك هذه الصلاحية لتمنحها</TooltipContent>
                  </Tooltip>
                )
              })}
            </fieldset>

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-medium">مصدر الرسائل (origin_kind)</legend>
              {ORIGINS.map((value) => (
                <label key={value} className="flex cursor-pointer items-start gap-2">
                  <input
                    type="radio"
                    name="service-key-origin"
                    value={value}
                    checked={origin === value}
                    onChange={() => setOrigin(value)}
                    className="accent-primary mt-1"
                  />
                  <span className="flex flex-col gap-0.5">
                    <span className="text-sm">{ORIGIN_LABELS[value].title}</span>
                    <span className="text-muted-foreground text-xs">
                      {ORIGIN_LABELS[value].hint}
                    </span>
                  </span>
                </label>
              ))}
            </fieldset>

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-medium">الانتهاء</legend>
              <div className="flex flex-wrap gap-1.5">
                {EXPIRY_CHOICES.map((choice) => (
                  <Button
                    key={choice}
                    type="button"
                    size="sm"
                    variant={expiry === choice ? 'default' : 'outline'}
                    aria-pressed={expiry === choice}
                    onClick={() => setExpiry(choice)}
                  >
                    {EXPIRY_LABELS[choice]}
                  </Button>
                ))}
              </div>
              {expiry === 'custom' && (
                <Input
                  type="datetime-local"
                  value={customExpiry}
                  onChange={(event) => setCustomExpiry(event.target.value)}
                  aria-invalid={expiryProblem !== null}
                  aria-label="تاريخ الانتهاء المخصص"
                  dir="ltr"
                  className="w-fit"
                />
              )}
              {expiryProblem && <p className="text-destructive text-xs">{expiryProblem}</p>}
            </fieldset>

            {failure && (
              <div className="border-destructive/50 text-destructive rounded-lg border p-3 text-xs">
                {failure}
              </div>
            )}

            <DialogFooter className="gap-2 sm:justify-start">
              <Button type="submit" disabled={!ready}>
                {pending && <Loader2 className="size-4 animate-spin" />}
                إنشاء
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() => {
                  setOpen(false)
                  reset()
                }}
              >
                إلغاء
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <RevealServiceKeyDialog
        revealed={revealed}
        onClose={() => {
          // §4.4 / §5: the raw key leaves memory the moment the modal closes.
          setRevealed(null)
          onCreated()
        }}
      />
    </>
  )
}

/**
 * The one and only display of a raw key (§4.4). It cannot be dismissed by a
 * click outside or by Escape, and its close button stays disabled until the
 * operator confirms the key is saved.
 */
function RevealServiceKeyDialog({
  revealed,
  onClose,
}: {
  revealed: { key: string; name: string } | null
  onClose: () => void
}) {
  const [saved, setSaved] = useState(false)
  const [copied, setCopied] = useState(false)

  const close = () => {
    setSaved(false)
    setCopied(false)
    onClose()
  }

  const copy = async () => {
    if (!revealed) return
    try {
      await navigator.clipboard.writeText(revealed.key)
      setCopied(true)
      toast.success('تم نسخ المفتاح')
    } catch {
      toast.error('تعذّر النسخ — حدّد المفتاح وانسخه يدوياً.')
    }
  }

  return (
    <Dialog open={revealed !== null}>
      <DialogContent
        dir="rtl"
        showCloseButton={false}
        className="sm:max-w-xl"
        onInteractOutside={(event) => event.preventDefault()}
        onEscapeKeyDown={(event) => event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="size-4" />
            تم إنشاء المفتاح{revealed ? `: ${revealed.name}` : ''}
          </DialogTitle>
          <DialogDescription className="sr-only">المفتاح يظهر هنا مرة واحدة فقط.</DialogDescription>
        </DialogHeader>

        <div className="flex items-start gap-2 rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <span>انسخ المفتاح الآن، لن يظهر مرة أخرى أبداً.</span>
        </div>

        <div className="flex gap-2" dir="ltr">
          <Input
            readOnly
            value={revealed?.key ?? ''}
            onFocus={(event) => event.target.select()}
            className="font-mono text-xs"
            aria-label="المفتاح"
            spellCheck={false}
            autoComplete="off"
          />
          <Button type="button" variant="outline" onClick={copy}>
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            {copied ? 'تم النسخ' : 'نسخ'}
          </Button>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <Checkbox checked={saved} onCheckedChange={(checked) => setSaved(checked === true)} />
          نسختُ المفتاح وحفظته في مكان آمن
        </label>

        <DialogFooter className="sm:justify-start">
          <Button type="button" disabled={!saved} onClick={close}>
            إغلاق
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
