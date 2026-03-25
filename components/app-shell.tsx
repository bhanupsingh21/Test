"use client"

import { useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { signOut } from "next-auth/react"
import { LockKeyhole, Mail, ShieldAlert } from "lucide-react"
import { SidebarNav } from "@/components/sidebar-nav"
import { TopBar } from "@/components/top-bar"
import { AppFilterProvider, useAppFilter } from "@/lib/app-filter-context"
import type { Role } from "@/lib/types"
import { getAdminApps } from "@/lib/api/endpoints"
import { buildAppLogoMap, buildAppSourceMap, buildAppVisualMap } from "@/lib/api/adapters"
import { ApiClientError, apiGet, clearApiResponseCache, clearBackendAuthTokens, readBackendAccessState } from "@/lib/api/client"
import { Button } from "@/components/ui/button"
import { getModuleFromPath, getModulePrimaryPath, normalizeAllowedModules, type AccessModule } from "@/lib/access-modules"
import { setRuntimeSourceVisuals } from "@/lib/constants"

interface AppShellProps {
  children: React.ReactNode
  title?: string
}

let cachedUserRole: Role | null = null
let cachedAdminAccess: boolean | null = null
let cachedAllowedModules: AccessModule[] | null = null
let cachedAccessResolved = false
let cachedAccessResolvedAt = 0

const ACCESS_CACHE_TTL_MS = 60 * 1000
const ALLOWED_MODULES_CACHE_KEY = "creative_os.cached_allowed_modules"

function AppShellContent({
  children,
  title = "Content Raydar",
}: {
  children: React.ReactNode
  title?: string
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [collapsed, setCollapsed] = useState(false)
  const [role, setRole] = useState<Role>(() => cachedUserRole ?? "operator")
  const [canAccessAdmin, setCanAccessAdmin] = useState(() => cachedAdminAccess ?? false)
  const [allowedModules, setAllowedModules] = useState<AccessModule[]>(() => cachedAllowedModules ?? [])
  const [isAccessResolved, setIsAccessResolved] = useState(() => cachedAccessResolved)
  const {
    selectedSources,
    setSelectedSources,
    availableSources,
    setAvailableSources,
    setAppSourceMap,
    setAppLogoMap,
    setIsMappingLoaded,
    timeRange,
    setTimeRange,
    compareMode,
    setCompareMode,
  } = useAppFilter()

  const applyCachedAccessState = () => {
    if (!cachedAccessResolved) return false
    if (Date.now() - cachedAccessResolvedAt > ACCESS_CACHE_TTL_MS) return false

    setRole(cachedUserRole ?? "operator")
    setCanAccessAdmin(cachedAdminAccess ?? false)
    setAllowedModules(cachedAllowedModules ?? [])
    setIsAccessResolved(true)
    return true
  }

  useEffect(() => {
    let mounted = true

    if (applyCachedAccessState()) {
      return () => {
        mounted = false
      }
    }

    async function loadUserRole() {
      try {
        const response = await apiGet<{
          role?: string
          accessStatus?: string
          allowedModules?: string[]
        }>("/auth/me")
        if (!mounted) return

        if (response.data?.accessStatus && response.data.accessStatus !== "approved") {
          clearBackendAuthTokens()
          await signOut({ callbackUrl: `/login?access=${response.data.accessStatus ?? "pending"}` })
          return
        }

        const resolvedRole = response.data?.role?.trim().toLowerCase() === "admin" ? "admin" : "operator"
        const resolvedAllowedModules = normalizeAllowedModules(
          Array.isArray(response.data?.allowedModules) ? response.data.allowedModules : [],
        )

        cachedUserRole = resolvedRole
        cachedAdminAccess = resolvedRole === "admin"
        cachedAllowedModules = resolvedAllowedModules
        cachedAccessResolved = true
        cachedAccessResolvedAt = Date.now()
        if (typeof window !== "undefined") {
          window.localStorage.setItem(ALLOWED_MODULES_CACHE_KEY, JSON.stringify(resolvedAllowedModules))
        }
        setRole(resolvedRole)
        setCanAccessAdmin(cachedAdminAccess)
        setAllowedModules(resolvedAllowedModules)
        setIsAccessResolved(true)
      } catch (error) {
        if (!mounted) return

        const accessState =
          readBackendAccessState() ??
          (error instanceof ApiClientError && error.code === "FORBIDDEN" ? "pending" : null)

        if (accessState === "pending" || accessState === "rejected") {
          clearBackendAuthTokens({ keepAccessState: true })
          await signOut({ callbackUrl: `/login?access=${accessState}` })
          return
        }

        const isExplicitAuthFailure =
          error instanceof ApiClientError &&
          (error.status === 401 || error.code === "UNAUTHORIZED")

        if (isExplicitAuthFailure) {
          clearBackendAuthTokens()
          await signOut({ callbackUrl: "/login" })
          return
        }

        if (applyCachedAccessState()) {
          return
        }
      } finally {
        if (mounted) {
          setIsAccessResolved(true)
        }
      }
    }

    void loadUserRole()
    return () => {
      mounted = false
    }
  }, [])

  useEffect(() => {
    let mounted = true

    async function loadAppMapping() {
      try {
        clearApiResponseCache("/admin/apps")
        const apps = await getAdminApps()
        if (!mounted) return

        const sources = Array.from(new Set(apps.map((item) => item.app_name))).sort()
        setRuntimeSourceVisuals(buildAppVisualMap(apps))
        setAppSourceMap(buildAppSourceMap(apps))
        setAppLogoMap(buildAppLogoMap(apps))
        setAvailableSources(sources)
        setSelectedSources((current) => {
          if (current.length === 0) return sources
          return current.filter((source) => sources.includes(source))
        })
      } catch (error) {
        console.error("[api:admin/apps] failed", error)
      } finally {
        if (mounted) setIsMappingLoaded(true)
      }
    }

    void loadAppMapping()
    return () => {
      mounted = false
    }
  }, [setAppSourceMap, setAppLogoMap, setAvailableSources, setSelectedSources, setIsMappingLoaded])

  useEffect(() => {
    if (!isAccessResolved) return
    if (!pathname) return
    if (pathname === "/login") return

    if (allowedModules.length === 0) {
      if (pathname !== "/") {
        router.replace("/")
      }
      return
    }

    if (pathname === "/") {
      router.replace(getModulePrimaryPath(allowedModules[0]))
      return
    }

    const currentModule = getModuleFromPath(pathname)
    const isAllowed = currentModule ? allowedModules.includes(currentModule) : false
    if (isAllowed) return

    router.replace(getModulePrimaryPath(allowedModules[0]))
  }, [allowedModules, isAccessResolved, pathname, router])

  const hasNoAllowedModules = isAccessResolved && allowedModules.length === 0

  if (!isAccessResolved) {
    return <div className="h-screen w-screen bg-white" aria-hidden="true" />
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {!hasNoAllowedModules && (
        <SidebarNav
          collapsed={collapsed}
          onToggle={() => setCollapsed(!collapsed)}
          canAccessAdmin={canAccessAdmin}
          allowedModules={allowedModules}
        />
      )}
      <div className="flex flex-1 flex-col overflow-hidden">
        {!hasNoAllowedModules && (
          <TopBar
            title={title}
            timeRange={timeRange}
            compareMode={compareMode}
            role={role}
            selectedSources={selectedSources}
            availableSources={availableSources}
            onTimeRangeChange={setTimeRange}
            onCompareModeChange={setCompareMode}
            onRoleChange={setRole}
            onSelectedSourcesChange={setSelectedSources}
          />
        )}
        <main className="flex-1 overflow-y-auto">
          {hasNoAllowedModules ? (
            <div className="relative min-h-full overflow-hidden bg-[radial-gradient(circle_at_top_left,rgba(253,186,116,0.22),transparent_30%),radial-gradient(circle_at_top_right,rgba(56,189,248,0.14),transparent_28%),linear-gradient(180deg,#fffaf5_0%,#ffffff_38%,#f8fafc_100%)] px-6 py-10 md:px-10 md:py-12">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[linear-gradient(180deg,rgba(255,255,255,0.18),rgba(255,255,255,0))]" />
              <div className="relative mx-auto flex min-h-[calc(100vh-10rem)] w-full max-w-5xl items-center justify-center">
                <div className="grid w-full gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
                  <div className="space-y-6">
                    <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-amber-800 shadow-sm">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      Access Restricted
                    </div>

                    <div className="space-y-4">
                      <div className="max-w-2xl text-4xl font-semibold tracking-tight text-slate-950 md:text-5xl">
                        Your account is signed in, but no dashboard modules are assigned yet.
                      </div>
                      <p className="max-w-2xl text-base leading-7 text-slate-600 md:text-lg">
                        Ask an admin to approve your login and assign module access. Once your permissions are updated,
                        this workspace will unlock automatically on your next refresh.
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 shadow-[0_16px_50px_-30px_rgba(15,23,42,0.35)] backdrop-blur">
                        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Role</div>
                        <div className="mt-1 text-sm font-semibold text-slate-900">{role === "admin" ? "Admin" : "Operator"}</div>
                      </div>
                      <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 shadow-[0_16px_50px_-30px_rgba(15,23,42,0.35)] backdrop-blur">
                        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Modules Assigned</div>
                        <div className="mt-1 text-sm font-semibold text-slate-900">0 active modules</div>
                      </div>
                      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 shadow-[0_16px_50px_-30px_rgba(16,185,129,0.38)]">
                        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-600">Status</div>
                        <div className="mt-1 text-sm font-semibold text-emerald-900">Awaiting admin assignment</div>
                      </div>
                    </div>
                  </div>

                  <div className="relative">
                    <div className="absolute inset-0 rounded-[2rem] bg-[linear-gradient(145deg,rgba(251,146,60,0.18),rgba(14,165,233,0.1))] blur-3xl" />
                    <div className="relative overflow-hidden rounded-[2rem] border border-white/80 bg-white/88 p-6 shadow-[0_28px_90px_-38px_rgba(15,23,42,0.45)] backdrop-blur xl:p-7">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-400">What to do next</div>
                          <div className="mt-2 text-2xl font-semibold text-slate-950">Enable your access</div>
                        </div>
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-lg">
                          <LockKeyhole className="h-5 w-5" />
                        </div>
                      </div>

                      <div className="mt-6 space-y-4">
                        <div className="rounded-2xl border border-slate-200 bg-slate-50/90 p-4">
                          <div className="text-sm font-semibold text-slate-900">1. Contact the admin team</div>
                          <p className="mt-1 text-sm leading-6 text-slate-600">
                            Share your business requirement and the modules you need access to for daily work.
                          </p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-slate-50/90 p-4">
                          <div className="text-sm font-semibold text-slate-900">2. Wait for approval</div>
                          <p className="mt-1 text-sm leading-6 text-slate-600">
                            Admin can approve login and enable specific modules like Raydar, Content Library, Trends, or TV Mode.
                          </p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-slate-50/90 p-4">
                          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                            <Mail className="h-4 w-4 text-slate-500" />
                            Need to switch accounts?
                          </div>
                          <p className="mt-1 text-sm leading-6 text-slate-600">
                            Sign out and continue with an account that already has dashboard access.
                          </p>
                        </div>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        className="mt-6 h-11 w-full border-slate-300 bg-white text-sm font-semibold text-slate-900 hover:bg-slate-50"
                        onClick={() => {
                          clearBackendAuthTokens()
                          void signOut({ callbackUrl: "/login" })
                        }}
                      >
                        Sign Out
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  )
}

export function AppShell({ children, title = "Content Raydar" }: AppShellProps) {
  return (
    <AppFilterProvider>
      <AppShellContent title={title}>{children}</AppShellContent>
    </AppFilterProvider>
  )
}
