import type { NextAuthOptions } from "next-auth"
import AzureADProvider from "next-auth/providers/azure-ad"

const NEXTAUTH_BASE_PATH = "/frontend/auth"
const rawNextAuthUrl = process.env.NEXTAUTH_URL ?? process.env.NEXT_AUTH_URL

if (rawNextAuthUrl) {
  const normalizedNextAuthUrl = rawNextAuthUrl
    .replace(/\/$/, "")
    .replace(/\/api\/auth$/, NEXTAUTH_BASE_PATH)

  const resolvedNextAuthUrl = normalizedNextAuthUrl.endsWith(NEXTAUTH_BASE_PATH)
    ? normalizedNextAuthUrl
    : `${normalizedNextAuthUrl}${NEXTAUTH_BASE_PATH}`

  process.env.NEXTAUTH_URL = resolvedNextAuthUrl
  process.env.NEXT_AUTH_URL = resolvedNextAuthUrl
}

if (!process.env.NEXTAUTH_SECRET && process.env.NEXT_AUTH_SECRET) {
  process.env.NEXTAUTH_SECRET = process.env.NEXT_AUTH_SECRET
}

const clientId =
  process.env.AZURE_AD_CLIENT_ID ?? process.env.AUTH_MICROSOFT_ENTRA_ID_ID
const clientSecret =
  process.env.AZURE_AD_CLIENT_SECRET ?? process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET
const authSecret =
  process.env.NEXTAUTH_SECRET ??
  process.env.NEXT_AUTH_SECRET ??
  process.env.AUTH_SECRET
const tenantId =
  process.env.AZURE_AD_TENANT_ID ??
  process.env.AUTH_MICROSOFT_ENTRA_ID_TENANT_ID ??
  "common"
const issuer = process.env.AUTH_MICROSOFT_ENTRA_ID_ISSUER
const EXCHANGE_SECRET =
  process.env.BACKEND_AUTH_EXCHANGE_SECRET ?? "local-dev-auth-exchange-secret"

const resolveBackendApiBaseUrl = (): string => {
  const configured = process.env.BACKEND_API_URL?.trim()
  if (!configured) {
    return "http://127.0.0.1:4001/v1"
  }

  const trimmed = configured.endsWith("/") ? configured.slice(0, -1) : configured
  return trimmed.endsWith("/v1") ? trimmed : `${trimmed}/v1`
}

async function resolveAccessRedirect(email?: string | null, name?: string | null) {
  const normalizedEmail = email?.trim().toLowerCase()
  const normalizedName = name?.trim()

  if (!normalizedEmail) {
    return "/login"
  }

  try {
    const backendResponse = await fetch(`${resolveBackendApiBaseUrl()}/auth/exchange`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-auth-exchange-secret": EXCHANGE_SECRET,
      },
      body: JSON.stringify({ email: normalizedEmail, name: normalizedName }),
      cache: "no-store",
    })

    const payload = (await backendResponse.json().catch(() => null)) as
      | { success?: boolean; error?: { message?: string } }
      | null

    if (backendResponse.ok && payload?.success) {
      return true
    }

    const message = payload?.error?.message?.toLowerCase() ?? ""
    if (message.includes("request created")) {
      return "/login?access=requested"
    }
    if (message.includes("rejected")) {
      return "/login?access=rejected"
    }
    if (message.includes("pending")) {
      return "/login?access=pending"
    }
    if (message.includes("approval")) {
      return "/login?access=pending"
    }

    return "/login"
  } catch {
    return "/login"
  }
}

export const isMicrosoftAuthConfigured = Boolean(
  clientId && clientSecret,
)

export const authOptions: NextAuthOptions = {
  secret: authSecret,
  providers: isMicrosoftAuthConfigured
    ? [
        AzureADProvider({
          clientId: clientId!,
          clientSecret: clientSecret!,
          tenantId,
          issuer,
        }),
      ]
    : [],
  pages: {
    signIn: "/login",
    error: "/login",
  },
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async signIn({ user }) {
      return resolveAccessRedirect(user.email, user.name)
    },
    async jwt({ token, account, profile }) {
      if (account?.access_token) {
        token.accessToken = account.access_token
      }
      if (profile?.email && !token.email) {
        token.email = profile.email
      }
      return token
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub
      }
      if (session.user?.email == null && typeof token.email === "string") {
        session.user.email = token.email
      }
      return session
    },
  },
}
