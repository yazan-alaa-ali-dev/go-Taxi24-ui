import { describe, expect, it } from 'vitest'
import type { DeviceStatus, RegistryDevice } from '@/api/types'
import {
  DEVICE_ID_ERROR,
  deviceIdError,
  devicePath,
  pairingWarning,
  suggestedDeviceId,
  toDeviceSlug,
} from './device-id'

describe('deviceIdError (create forms only)', () => {
  it('rejects "USA Number (n8n)" with the Arabic message', () => {
    expect(deviceIdError('USA Number (n8n)')).toBe(DEVICE_ID_ERROR)
  })

  it('accepts letters, digits, - and _, after trimming', () => {
    expect(deviceIdError('usa-number-n8n')).toBeNull()
    expect(deviceIdError('  Acme_Prod-1  ')).toBeNull()
  })

  it('allows a blank id, which the server generates', () => {
    expect(deviceIdError('')).toBeNull()
    expect(deviceIdError('   ')).toBeNull()
  })

  it('rejects Arabic letters, symbols and ids over 64 characters', () => {
    expect(deviceIdError('جهاز')).toBe(DEVICE_ID_ERROR)
    expect(deviceIdError('a/b')).toBe(DEVICE_ID_ERROR)
    expect(deviceIdError('a%20b')).toBe(DEVICE_ID_ERROR)
    expect(deviceIdError('a'.repeat(64))).toBeNull()
    expect(deviceIdError('a'.repeat(65))).toBe(DEVICE_ID_ERROR)
  })
})

describe('toDeviceSlug / suggestedDeviceId', () => {
  it('suggests "usa-number-n8n" for "USA Number (n8n)"', () => {
    expect(toDeviceSlug('USA Number (n8n)')).toBe('usa-number-n8n')
    expect(suggestedDeviceId('USA Number (n8n)')).toBe('usa-number-n8n')
  })

  it('trims dashes at both ends and caps the length at 64', () => {
    expect(toDeviceSlug('  --Hello, World!--  ')).toBe('hello-world')
    const slug = toDeviceSlug(`${'a'.repeat(63)} b`)
    expect(slug.length).toBeLessThanOrEqual(64)
    expect(slug.endsWith('-')).toBe(false)
  })

  it('offers nothing for a valid id, or when nothing usable is left', () => {
    expect(suggestedDeviceId('usa-number-n8n')).toBeNull()
    expect(suggestedDeviceId('جهاز')).toBeNull()
  })

  it('always suggests an id the form accepts', () => {
    for (const name of ['USA Number (n8n)', 'Ünïcode Name', `${'x '.repeat(50)}`]) {
      const slug = suggestedDeviceId(name)
      if (slug !== null) expect(deviceIdError(slug)).toBeNull()
    }
  })
})

describe('devicePath', () => {
  it('encodes the id exactly once', () => {
    expect(devicePath('USA Number (n8n)', '/status')).toBe('/devices/USA%20Number%20(n8n)/status')
    expect(devicePath('usa-number-n8n')).toBe('/devices/usa-number-n8n')
  })
})

describe('pairingWarning', () => {
  const status = (over: Partial<DeviceStatus> = {}): DeviceStatus => ({
    device_id: 'usa-number-n8n',
    is_connected: true,
    is_logged_in: true,
    ...over,
  })
  const device = (state: RegistryDevice['state'], id = 'usa-number-n8n'): RegistryDevice => ({
    id,
    state,
    created_at: '2026-12-09T00:00:00Z',
  })

  it('is silent when /status and the list agree', () => {
    expect(pairingWarning('usa-number-n8n', status(), [[device('logged_in')]])).toBeNull()
  })

  it('warns when the list disagrees with /status, instead of showing both', () => {
    expect(pairingWarning('usa-number-n8n', status(), [[device('disconnected')]])).toMatch(
      /disconnected/,
    )
  })

  it('warns when /status answered for an encoded id', () => {
    const warning = pairingWarning(
      'USA Number (n8n)',
      status({ device_id: 'USA%20Number%20(n8n)' }),
      [[device('logged_in', 'USA Number (n8n)')]],
    )
    expect(warning).toMatch(/URL-encoded/)
  })

  it('warns when the device is missing from the list', () => {
    expect(pairingWarning('usa-number-n8n', status(), [[device('logged_in', 'other')]])).toMatch(
      /not in the device list/,
    )
  })

  it('is silent when no list is loaded to compare against', () => {
    expect(pairingWarning('usa-number-n8n', status(), [undefined])).toBeNull()
    expect(pairingWarning('usa-number-n8n', status(), [])).toBeNull()
  })
})
