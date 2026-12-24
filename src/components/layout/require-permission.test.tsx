import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { SURFACE_PERMISSIONS } from '@/components/layout/navigation'
import { RequirePermission } from '@/components/layout/require-permission'
import { PERMISSION_DENIED } from '@/lib/auth-messages'

const session = { permissions: [] as string[] }

// Mocked for the reason `src/components/shared/can.test.tsx` gives.
vi.mock('@/stores/auth', () => ({
  useAuth: (selector: (state: unknown) => unknown) => selector({ user: session }),
}))

function visit(path: '/logs' | '/users', permissions: string[]) {
  session.permissions = permissions
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<RequirePermission permission={SURFACE_PERMISSIONS.logs} />}>
          <Route path="/logs" element="the logs" />
        </Route>
        <Route element={<RequirePermission permission={SURFACE_PERMISSIONS.users} />}>
          <Route path="/users" element="the users" />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('the activity log opens with either permission (AC-1, TC-4)', () => {
  it.each([['logs.read'], ['logs.read.all']])('%s is enough', (permission) => {
    expect(visit('/logs', [permission])).toBe('the logs')
  })

  it('without them the page is the no-permission screen, and nothing of the page', () => {
    const markup = visit('/logs', ['accounts.manage', 'users.manage'])

    expect(markup).not.toContain('the logs')
    expect(markup).toContain(PERMISSION_DENIED.description)
  })
})

it('a surface with one permission still needs exactly that one', () => {
  expect(visit('/users', ['users.manage'])).toBe('the users')
  expect(visit('/users', ['users.manage.all', 'logs.read'])).not.toContain('the users')
})
