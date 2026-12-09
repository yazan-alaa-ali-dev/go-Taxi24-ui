import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { DEVICE_ID_ERROR } from '@/lib/device-id'
import { DeviceIdHint } from './device-id-hint'

const render = (value: string) =>
  renderToStaticMarkup(<DeviceIdHint id="hint" value={value} onUseSuggestion={() => {}} />)

describe('DeviceIdHint', () => {
  it('rejects "USA Number (n8n)" and suggests "usa-number-n8n"', () => {
    const html = render('USA Number (n8n)')
    expect(html).toContain(DEVICE_ID_ERROR)
    expect(html).toContain('role="alert"')
    expect(html).toContain('usa-number-n8n')
    expect(html).toContain('Use this id')
  })

  it('renders nothing for a valid or blank id', () => {
    expect(render('usa-number-n8n')).toBe('')
    expect(render('')).toBe('')
  })
})
