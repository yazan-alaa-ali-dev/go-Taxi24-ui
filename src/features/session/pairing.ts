import type { QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { DeviceStatus, RegistryDevice } from '@/api/types'
import { toApiError } from '@/lib/api-error'
import { pairingWarning } from '@/lib/device-id'

export const DEVICE_NOT_FOUND_MESSAGE = 'Device not found. Create it first.'

/**
 * The login message for an error from `/login` or `/login/code`, or `null` when
 * the caller should use its own. A `404` means no device has this id, because the
 * server no longer creates one on login. The list is refetched so a stale row
 * does not stay on screen.
 */
export function loginNotFoundMessage(error: unknown, queryClient: QueryClient): string | null {
  if (toApiError(error).status !== 404) return null
  void queryClient.invalidateQueries({ queryKey: ['devices'] })
  return DEVICE_NOT_FOUND_MESSAGE
}

/**
 * After a successful pairing, refetch `GET /devices` (the one status source
 * every screen reads) and compare it with what `/status` said. If they
 * disagree, show a warning in place of the success toast.
 */
export async function confirmPairing(
  queryClient: QueryClient,
  deviceId: string,
  status: DeviceStatus,
): Promise<void> {
  await queryClient.invalidateQueries({ queryKey: ['devices'] }).catch(() => undefined)
  const lists = queryClient
    .getQueriesData<RegistryDevice[]>({ queryKey: ['devices'], type: 'active' })
    .map(([, data]) => data)
  const warning = pairingWarning(deviceId, status, lists)
  if (warning) toast.warning(warning)
  else toast.success('Device paired successfully')
}
