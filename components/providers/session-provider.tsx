"use client"

import { SessionProvider } from "next-auth/react"

const NEXTAUTH_BASE_PATH = "/frontend/auth"

export function AuthSessionProvider({ children }: { children: React.ReactNode }) {
  return <SessionProvider basePath={NEXTAUTH_BASE_PATH}>{children}</SessionProvider>
}
