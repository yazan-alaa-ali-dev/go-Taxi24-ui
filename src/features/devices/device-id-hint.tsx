import { Button } from '@/components/ui/button'
import { deviceIdError, suggestedDeviceId } from '@/lib/device-id'

/**
 * The create-form feedback for a typed device id: the format error, plus a slug
 * the user can put in the field and edit before sending. Renders nothing while
 * the id is blank or valid.
 *
 * Only the create forms use this. Existing ids, spaces included, are never
 * validated (see `@/lib/device-id`).
 */
export function DeviceIdHint({
  id,
  value,
  onUseSuggestion,
}: {
  id: string
  value: string
  onUseSuggestion: (slug: string) => void
}) {
  const error = deviceIdError(value)
  if (!error) return null
  const suggestion = suggestedDeviceId(value)
  return (
    <div id={id} className="flex flex-col gap-2 text-xs">
      <p role="alert" dir="rtl" lang="ar" className="text-destructive">
        {error}
      </p>
      {suggestion && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground">Suggested:</span>
          <code className="bg-muted rounded px-1.5 py-0.5 font-mono">{suggestion}</code>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onUseSuggestion(suggestion)}
          >
            Use this id
          </Button>
        </div>
      )}
    </div>
  )
}
