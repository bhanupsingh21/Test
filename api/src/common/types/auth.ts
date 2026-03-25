export interface JwtClaims {
  sub: string
  email: string
  role: string
  tokenVersion: number
  type: 'access' | 'refresh'
  iat?: number
  exp?: number
}

export interface AuthUser {
  id: number
  email: string
  role: string
}
