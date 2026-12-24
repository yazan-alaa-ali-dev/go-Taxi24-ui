import { PageHeader } from '@/components/shared/page-header'
import { ActivityLogsPanel } from '@/features/activity-logs/activity-logs-panel'

/**
 * `/logs` — what happened on this server, and why something failed.
 *
 * The route guard asks for `logs.read` or `logs.read.all`. Which of them is held
 * decides whose records the panel reads.
 */
export default function LogsPage() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Activity Logs"
        description="Every API request, webhook result and server error, newest first. Old records are deleted automatically."
      />
      <ActivityLogsPanel />
    </div>
  )
}
