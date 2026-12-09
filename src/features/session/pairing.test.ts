import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { QueryClient } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { DEVICE_NOT_FOUND_MESSAGE, loginNotFoundMessage } from './pairing'

function httpError(status: number): AxiosError {
  const config = { headers: {} } as InternalAxiosRequestConfig
  const response = {
    status,
    data: { code: 'NOT_FOUND', message: 'generic' },
    statusText: '',
    headers: {},
    config,
  } as AxiosResponse
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, undefined, response)
}

describe('loginNotFoundMessage', () => {
  it('turns a 404 from login into a clear message and refreshes the list', () => {
    const client = new QueryClient()
    client.setQueryData(['devices', null], [])
    expect(loginNotFoundMessage(httpError(404), client)).toBe(DEVICE_NOT_FOUND_MESSAGE)
    expect(client.getQueryState(['devices', null])?.isInvalidated).toBe(true)
  })

  it('reads the ApiError shape the http interceptor rejects with', () => {
    const client = new QueryClient()
    const rejected = { status: 404, code: 'NOT_FOUND', message: 'generic' }
    expect(loginNotFoundMessage(rejected, client)).toBe(DEVICE_NOT_FOUND_MESSAGE)
  })

  it('leaves every other error to the caller', () => {
    const client = new QueryClient()
    expect(loginNotFoundMessage(httpError(500), client)).toBeNull()
    expect(loginNotFoundMessage(httpError(403), client)).toBeNull()
  })
})
