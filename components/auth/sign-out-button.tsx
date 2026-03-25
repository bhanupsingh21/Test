"use client"

import { LogOut } from "lucide-react"
import { signOut } from "next-auth/react"
import { clearBackendAuthTokens } from "@/lib/api/client"
import { Button } from "@/components/ui/button"

export function SignOutButton() {
  return (
    <Button
      variant="outline"
      size="sm"
      className="gap-1.5 text-xs"
      onClick={() => {
        clearBackendAuthTokens()
        void signOut({ callbackUrl: "/login" })
      }}
    >
      <LogOut className="h-3.5 w-3.5" />
      <span className="hidden sm:inline">Logout</span>
    </Button>
  )
}
