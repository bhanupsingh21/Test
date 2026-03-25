"use client"

import { Loader2 } from "lucide-react"
import { signIn } from "next-auth/react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface MicrosoftSignInButtonProps {
  callbackUrl: string
  disabled?: boolean
  className?: string
  label?: string
}

export function MicrosoftSignInButton({
  callbackUrl,
  disabled = false,
  className,
  label = "Sign In With Microsoft",
}: MicrosoftSignInButtonProps) {
  const [isLoading, setIsLoading] = useState(false)

  const handleSignIn = async () => {
    setIsLoading(true)
    await signIn("azure-ad", { callbackUrl })
  }

  return (
    <Button
      type="button"
      size="lg"
      className={cn("w-full gap-3", className)}
      onClick={() => void handleSignIn()}
      disabled={disabled || isLoading}
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <span className="grid h-4 w-4 grid-cols-2 gap-[2px]">
          <span className="rounded-[1px] bg-[#f25022]" />
          <span className="rounded-[1px] bg-[#7fba00]" />
          <span className="rounded-[1px] bg-[#00a4ef]" />
          <span className="rounded-[1px] bg-[#ffb900]" />
        </span>
      )}
      {label}
    </Button>
  )
}
