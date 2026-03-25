import { describe, expect, it, vi } from 'vitest'
import { rbacMiddleware } from '../../src/common/middleware/rbac'

describe('rbacMiddleware', () => {
  it('allows valid role', () => {
    const next = vi.fn()
    const req = { auth: { role: 'admin' } } as never

    rbacMiddleware(['admin'])(req, {} as never, next)
    expect(next).toHaveBeenCalledWith()
  })

  it('rejects invalid role', () => {
    const next = vi.fn()
    const req = { auth: { role: 'viewer' } } as never

    rbacMiddleware(['admin'])(req, {} as never, next)
    expect(next).toHaveBeenCalled()
    const err = next.mock.calls[0][0]
    expect(err.status).toBe(403)
  })
})