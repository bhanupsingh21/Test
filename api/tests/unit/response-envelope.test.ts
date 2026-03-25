import { describe, expect, it, vi } from 'vitest'
import type { Response } from 'express'
import { sendSuccess, sendError } from '../../src/common/utils/response'

function createRes(): Response {
  const json = vi.fn()
  const status = vi.fn().mockReturnThis()

  return {
    locals: { requestId: 'req-1' },
    json,
    status,
  } as unknown as Response
}

describe('response envelope', () => {
  it('returns success envelope', () => {
    const res = createRes()
    sendSuccess(res, { ok: true })

    expect((res.json as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0]).toMatchObject({
      success: true,
      data: { ok: true },
      error: null,
      meta: { requestId: 'req-1' },
    })
  })

  it('returns error envelope', () => {
    const res = createRes()
    sendError(res, 401, { code: 'UNAUTHORIZED', message: 'Nope' })

    expect((res.status as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0]).toBe(401)
    expect((res.json as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0]).toMatchObject({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Nope', requestId: 'req-1' },
    })
  })
})