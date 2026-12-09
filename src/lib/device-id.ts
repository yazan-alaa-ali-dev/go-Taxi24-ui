import type { DeviceStatus, RegistryDevice } from '@/api/types'

/**
 * Device ids: the shape a new one may take, and the one way to put any id in a
 * path.
 *
 * **Why new ids are restricted.** A device created as `USA Number (n8n)` was
 * paired through `/devices/USA%20Number%20(n8n)/login`; a server that did not
 * decode the path read the id literally, found no such device and created a
 * ghost. The QR code paired the ghost, and the real device stayed
 * `disconnected`. The server now decodes the path and answers `404` for an
 * unknown device, but a plain id is still easier in logs and webhooks, so the
 * create forms accept only `DEVICE_ID_PATTERN`.
 *
 * **Why only new ids.** Existing devices whose id has a space must stay
 * viewable and manageable. Nothing outside the create forms validates an id.
 */
export const DEVICE_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/

export const DEVICE_ID_MAX = 64

export const DEVICE_ID_ERROR = 'استخدم أحرفاً إنجليزية وأرقاماً والشرطة (-) و _ فقط، بلا مسافات.'

/**
 * The create-form error for a typed id, or `null` when it may be sent. A blank
 * id is allowed: the server generates one when the field is omitted.
 */
export function deviceIdError(raw: string): string | null {
  const id = raw.trim()
  if (id === '') return null
  return DEVICE_ID_PATTERN.test(id) ? null : DEVICE_ID_ERROR
}

/** `"USA Number (n8n)"` → `"usa-number-n8n"`. Can be empty (e.g. an Arabic-only name). */
export function toDeviceSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, DEVICE_ID_MAX)
    .replace(/-+$/, '')
}

/**
 * A slug to offer for an invalid id, or `null` when there is nothing to offer —
 * the id is already valid, or nothing usable is left after slugging.
 */
export function suggestedDeviceId(raw: string): string | null {
  if (deviceIdError(raw) === null) return null
  const slug = toDeviceSlug(raw)
  return slug === '' ? null : slug
}

/**
 * `/devices/{id}` plus an optional suffix such as `/login`. The id is encoded
 * **here and only here**, exactly once: callers pass the raw id, never one they
 * have already encoded. `encodeURIComponent` leaves `(` and `)` alone, so
 * `USA Number (n8n)` becomes `USA%20Number%20(n8n)`.
 */
export function devicePath(deviceId: string, suffix = ''): string {
  return `/devices/${encodeURIComponent(deviceId)}${suffix}`
}

/**
 * After pairing, the status shown comes from `GET /devices`. This returns a
 * warning when `/status` and the list disagree, or when `/status` answered for
 * a different id than the one sent. `null` means the two agree.
 *
 * `lists` holds every cached `GET /devices` answer. When there is none, there is
 * nothing to compare against, and no warning is raised.
 */
export function pairingWarning(
  sentId: string,
  status: DeviceStatus,
  lists: (RegistryDevice[] | undefined)[],
): string | null {
  if (status.device_id && status.device_id !== sentId) {
    const encoded = status.device_id.includes('%') ? ' (it came back URL-encoded)' : ''
    return `The server reported status for “${status.device_id}” instead of “${sentId}”${encoded}. The pairing may belong to a different device. Check the device list.`
  }
  const known = lists.filter((list): list is RegistryDevice[] => Array.isArray(list))
  if (known.length === 0) return null
  const listed = known.flat().find((device) => device.id === sentId)
  if (!listed) {
    return `Device “${sentId}” is not in the device list after pairing. Check the device id before using it.`
  }
  if (status.is_logged_in && listed.state !== 'logged_in') {
    return `Device “${sentId}” reported a login, but the device list shows it as ${listed.state}. The list is shown. Refresh in a moment, and pair again if it stays that way.`
  }
  return null
}
