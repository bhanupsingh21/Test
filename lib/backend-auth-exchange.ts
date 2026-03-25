import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"

type ExchangeResponsePayload = {
  success: boolean
  data?: {
    accessToken: string
    refreshToken: string
    user: {
      id: number
      name?: string | null
      email: string
      role: string
    }
  }
  error?: {
    code: string
    message: string
  }
}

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

export async function postBackendAuthExchange() {
  const session = await getServerSession(authOptions)
  const email = session?.user?.email?.trim().toLowerCase()
  const name = session?.user?.name?.trim()

  if (!email) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Login required for backend token exchange",
        },
      },
      { status: 401 },
    )
  }

  try {
    const backendResponse = await fetch(`${resolveBackendApiBaseUrl()}/auth/exchange`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-auth-exchange-secret": EXCHANGE_SECRET,
      },
      body: JSON.stringify({ email, name }),
      cache: "no-store",
    })

    const payload = (await backendResponse.json().catch(() => null)) as ExchangeResponsePayload | null

    if (!backendResponse.ok || !payload?.success || !payload.data?.accessToken) {
      const status = backendResponse.status || 500
      const code = payload?.error?.code ?? "TOKEN_EXCHANGE_FAILED"
      const message = payload?.error?.message ?? "Failed to exchange backend token"

      return NextResponse.json(
        {
          success: false,
          error: {
            code,
            message,
          },
        },
        { status },
      )
    }

    return NextResponse.json(payload)
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "NETWORK_ERROR",
          message: "Unable to reach backend auth exchange endpoint",
        },
      },
      { status: 502 },
    )
  }
}
