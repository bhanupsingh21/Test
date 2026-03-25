"use client"

import { useEffect, useRef } from "react"
import { useSearchParams } from "next/navigation"
import { toast } from "react-toastify"

interface LoginAccessToastProps {
  accessState?: string
  authError?: string
}

export function LoginAccessToast({ accessState, authError }: LoginAccessToastProps) {
  const searchParams = useSearchParams()
  const hasShownRef = useRef<string | null>(null)
  const resolvedAccessState =
    searchParams.get("access") ??
    accessState ??
    (searchParams.get("error") || authError ? "pending" : undefined)

  useEffect(() => {
    if (!resolvedAccessState || hasShownRef.current === resolvedAccessState) {
      return
    }

    hasShownRef.current = resolvedAccessState

    if (resolvedAccessState === "requested") {
      toast.info("You don’t have login access. Request sent to admin.", {
        toastId: "login-access-requested",
      })
    }

    if (resolvedAccessState === "pending") {
      toast.info("Your login request is pending admin approval.", {
        toastId: "login-access-pending",
      })
    }

    if (resolvedAccessState === "rejected") {
      toast.error("Your login request was rejected by the admin. Please contact the admin team for access.", {
        toastId: "login-access-rejected",
      })
    }
  }, [resolvedAccessState])

  return null
}
