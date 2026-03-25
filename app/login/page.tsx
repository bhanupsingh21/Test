import Image from "next/image"
import { LoginAccessToast } from "@/components/auth/login-access-toast"
import { MicrosoftSignInButton } from "@/components/auth/microsoft-sign-in-button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { isMicrosoftAuthConfigured } from "@/lib/auth"

interface LoginPageProps {
  searchParams?: Promise<{ callbackUrl?: string; error?: string; access?: string }>
}

const loginLogoUrl =
  "https://image2url.com/images/1761827295533-ca3f7cb4-9a39-493b-bde2-1c3085713b21.png"

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined
  const callbackUrl = resolvedSearchParams?.callbackUrl || "/raydar"
  const authError = resolvedSearchParams?.error
  const accessState = resolvedSearchParams?.access

  return (
    <main className="min-h-screen bg-black px-6 py-10">
      <LoginAccessToast accessState={accessState} authError={authError} />
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-5xl items-center justify-center">
        <Card className="py-0 w-full max-w-[510px] overflow-hidden border-white/8 bg-[#070707] shadow-2xl shadow-black/50">
          <CardHeader className="items-center space-y-4 px-10 pb-3 pt-6 text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-white/[0.03]">
              <Image
                src={loginLogoUrl}
                alt="Hungama logo"
                width={72}
                height={72}
                className="h-14 w-14 object-contain"
                priority
                unoptimized
              />
            </div>
            <div className="space-y-1">
              <CardTitle className="text-[1.7rem] font-semibold tracking-tight text-white">
                Sign in to Hungama Raydar
              </CardTitle>
              <CardDescription className="text-[0.95rem] text-white/55">
                Welcome back! Please sign in to continue
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 px-10 pb-10 pt-2">
            <MicrosoftSignInButton
              callbackUrl={callbackUrl}
              disabled={!isMicrosoftAuthConfigured}
              label="Sign In With Microsoft"
              className="h-[52px] rounded-xl border border-white/10 bg-[#171717] text-[0.95rem] font-medium text-white shadow-none hover:bg-[#1d1d1d]"
            />
            {!isMicrosoftAuthConfigured && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
                Microsoft auth abhi configure nahi hai. `.env` me `NEXTAUTH_URL=http://localhost:3000/frontend/auth`,
                `NEXTAUTH_SECRET`, `AZURE_AD_CLIENT_ID`, `AZURE_AD_CLIENT_SECRET`, aur optional
                `AZURE_AD_TENANT_ID` set karo.
              </div>
            )}
          </CardContent>
          <div className="border-t border-white/6 bg-white/[0.04] px-10 py-4 text-center text-xs text-white/35">
            Powered by Hungama
          </div>
        </Card>
      </div>
    </main>
  )
}
