declare global {
  namespace Express {
    interface Request {
      requestId?: string
      user?: {
        id: number
        email: string
        role: string
        roles?: string[]
        permissions?: string[]
      }
      auth?: {
        id: number
        email: string
        role: string
        tokenVersion: number
        roles: string[]
        permissions: string[]
      }
    }

    interface Locals {
      requestId?: string
    }
  }
}

export {}
