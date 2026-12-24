import { useId, useState } from 'react'
import { RefreshCw, Webhook } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DeviceWebhookDialog } from '@/features/devices/webhook-dialog'
import { useHasPermission } from '@/hooks/use-permissions'
import { DELIVERED_HINT, type LogOutcome } from '@/lib/activity-logs'
import { PERMISSIONS } from '@/lib/permissions'
import { cn } from '@/lib/utils'

const OUTCOME_CLASSES: Record<LogOutcome, string> = {
  delivered: 'border-emerald-500/50 bg-emerald-500/10',
  skipped: 'bg-muted/50',
  failed: 'border-destructive/50 bg-destructive/10',
}

/**
 * What a webhook code means, and what to do about it
 * (`docs/activity-logs-webhook-outcomes-contract.md` §5 and §8).
 *
 * An event that was not delivered leads to the webhook settings of its device, and from
 * there to the result of the next message. That second step is offered whenever the
 * settings close and not only after a save: the switch that turns delivery back on saves
 * by itself.
 *
 * The settings are mounted only while they are open. They read the device's webhook, and
 * opening a record must not send a request.
 */
export function WebhookNotice({
  outcome,
  text,
  deviceId,
  onShowResults,
}: {
  outcome: LogOutcome
  text: string
  deviceId: string | null
  onShowResults: (deviceId: string) => void
}) {
  const mayReadSettings = useHasPermission(PERMISSIONS.DEVICES_WEBHOOK_READ)
  const [settings, setSettings] = useState<'unopened' | 'open' | 'closed'>('unopened')
  const nextStep = useId()

  return (
    <section
      className={cn(
        'flex flex-col items-start gap-3 rounded-lg border p-3 text-sm',
        OUTCOME_CLASSES[outcome],
      )}
    >
      <p>{text}</p>
      {outcome === 'delivered' && <p className="text-muted-foreground text-xs">{DELIVERED_HINT}</p>}

      {outcome !== 'delivered' && deviceId && mayReadSettings && (
        <>
          <Button size="sm" variant="outline" onClick={() => setSettings('open')}>
            <Webhook />
            إعدادات الـ webhook
          </Button>
          {settings === 'open' && (
            <DeviceWebhookDialog
              deviceId={deviceId}
              deviceName={deviceId}
              open
              onOpenChange={(open) => !open && setSettings('closed')}
            />
          )}
          {settings === 'closed' && (
            <>
              <p id={nextStep}>
                إذا غيّرت الإعدادات، أرسل رسالة جديدة إلى هذا الجهاز ثم اعرض أحدث نتائجه. قد يتأخر
                سجل الفشل حتى 45 ثانية تقريباً.
              </p>
              {/* The dialog gives the focus back to nothing, so the next step takes it. */}
              <Button
                size="sm"
                variant="outline"
                autoFocus
                aria-describedby={nextStep}
                onClick={() => onShowResults(deviceId)}
              >
                <RefreshCw />
                أحدث نتائج هذا الجهاز
              </Button>
            </>
          )}
        </>
      )}
    </section>
  )
}
