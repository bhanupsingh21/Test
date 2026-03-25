"use client"

import { useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { Search, ChevronDown, LogOut, Bell } from "lucide-react"
import { signOut, useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { AppLogo } from "@/components/shared/app-logo"
import { clearBackendAuthTokens } from "@/lib/api/client"
import { getAdminUsers } from "@/lib/api/endpoints"
import { getSourceVisual } from "@/lib/constants"
import { cn } from "@/lib/utils"
import type { TimeRange, CompareMode, Role } from "@/lib/types"

interface TopBarProps {
  title: string
  timeRange: TimeRange
  compareMode: CompareMode
  role: Role
  profileOnly?: boolean
  selectedSources?: string[]
  availableSources?: string[]
  onTimeRangeChange: (range: TimeRange) => void
  onCompareModeChange: (mode: CompareMode) => void
  onRoleChange: (role: Role) => void
  onSelectedSourcesChange?: (sources: string[]) => void
}

const TIME_LABELS: Record<TimeRange, string> = {
  today: "Today",
  yesterday: "Yesterday",
  "7d": "Last 7 Days",
  "30d": "Last 30 Days",
}

const COMPARE_LABELS: Record<CompareMode, string> = {
  yesterday: "vs Yesterday",
  lastWeek: "vs Last Week",
}

const ROLE_LABELS: Record<Role, string> = {
  operator: "Operator",
  analyst: "Analyst",
  viewer: "Viewer",
  admin: "Admin",
}

const ROLE_COLORS: Record<Role, string> = {
  operator: "bg-emerald-100 text-emerald-700 border-emerald-200",
  analyst: "bg-sky-100 text-sky-700 border-sky-200",
  viewer: "bg-gray-100 text-gray-700 border-gray-200",
  admin: "bg-amber-100 text-amber-700 border-amber-200",
}

const DISMISSED_LOGIN_REQUESTS_STORAGE_KEY = "creative_os.dismissed_login_requests"

export function TopBar({
  title,
  timeRange,
  compareMode,
  role,
  profileOnly = false,
  selectedSources = [],
  availableSources = [],
  onTimeRangeChange,
  onCompareModeChange,
  onRoleChange,
  onSelectedSourcesChange,
}: TopBarProps) {
  const router = useRouter()
  const pathname = usePathname()
  const { data: session } = useSession()
  const sourceCount = availableSources.length
  const [pendingUsers, setPendingUsers] = useState<Array<{ id: number; name?: string | null; email: string }>>([])
  const [searchOpen, setSearchOpen] = useState(false)

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "/" && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    document.addEventListener("keydown", handleKey)
    return () => document.removeEventListener("keydown", handleKey)
  }, [])

  const readDismissedIds = (): number[] => {
    if (typeof window === "undefined") return []
    try {
      const raw = window.localStorage.getItem(DISMISSED_LOGIN_REQUESTS_STORAGE_KEY)
      if (!raw) return []
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? parsed.filter((value): value is number => typeof value === "number") : []
    } catch {
      return []
    }
  }

  const writeDismissedIds = (ids: number[]) => {
    if (typeof window === "undefined") return
    window.localStorage.setItem(DISMISSED_LOGIN_REQUESTS_STORAGE_KEY, JSON.stringify(ids))
  }

  useEffect(() => {
    let mounted = true

    async function loadPendingUsers() {
      if (role !== "admin") {
        setPendingUsers([])
        return
      }

      try {
        const users = await getAdminUsers()
        if (!mounted) return
        const dismissedIds = new Set(readDismissedIds())
        setPendingUsers(
          users
            .filter((user) => user.access_status === "pending")
            .filter((user) => !dismissedIds.has(user.id))
            .map((user) => ({ id: user.id, name: user.name, email: user.email })),
        )
      } catch {
        if (!mounted) return
        setPendingUsers([])
      }
    }

    void loadPendingUsers()
    return () => {
      mounted = false
    }
  }, [role])

  const toggleSource = (source: string) => {
    if (!onSelectedSourcesChange) return
    if (selectedSources.includes(source)) {
      onSelectedSourcesChange(selectedSources.filter((item) => item !== source))
    } else {
      onSelectedSourcesChange([...selectedSources, source])
    }
  }

  const toggleAll = () => {
    if (!onSelectedSourcesChange) return
    if (selectedSources.length >= availableSources.length) {
      onSelectedSourcesChange([])
    } else {
      onSelectedSourcesChange([...availableSources])
    }
  }

  const allSelected = selectedSources.length >= availableSources.length && availableSources.length > 0
  const someSelected = selectedSources.length > 0 && selectedSources.length < availableSources.length
  const clearNotifications = () => {
    const ids = pendingUsers.map((user) => user.id)
    writeDismissedIds(Array.from(new Set([...readDismissedIds(), ...ids])))
    setPendingUsers([])
  }

  const openPendingUser = (userId: number) => {
    const target = `/admin?openUserId=${userId}`
    if (pathname === "/admin") {
      router.replace(target, { scroll: false })
      return
    }
    router.push(target)
  }

  return (
    <>
    <CommandDialog open={searchOpen} onOpenChange={setSearchOpen} title="Search shows" description="Search across tracked shows">
      <CommandInput placeholder="Search shows..." />
      <CommandList>
        <CommandEmpty>No shows found.</CommandEmpty>
        <CommandGroup heading="Sources">
          {availableSources.map((source) => (
            <CommandItem key={source} onSelect={() => setSearchOpen(false)}>
              <AppLogo appId={source} size="sm" />
              <span>{getSourceVisual(source).name}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
    <header
      className={cn(
        "flex h-14 shrink-0 items-center border-b border-border bg-card px-4",
        profileOnly ? "justify-end" : "justify-between"
      )}
    >
      {/* Left: Page title */}
      {!profileOnly && <h1 className="text-lg font-semibold tracking-tight text-foreground">{title}</h1>}

      {/* Right: Controls */}
      <div className="flex items-center gap-2">
        {!profileOnly && (
          <>
        {/* App Filter */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className={cn(
                "gap-1.5 text-xs font-medium transition-all",
                selectedSources.length < sourceCount
                  ? "border-amber-200/70 bg-amber-50/60 text-amber-900 hover:bg-amber-100/60"
                  : ""
              )}
            >
              {selectedSources.length === 1 ? (
                <>
                  <AppLogo appId={selectedSources[0]} size="sm" />
                  <span>{getSourceVisual(selectedSources[0]).name}</span>
                </>
              ) : (
                <span>
                  {selectedSources.length === 0
                    ? "0 Apps"
                    : selectedSources.length === sourceCount
                      ? "All Apps"
                      : `${selectedSources.length} Apps`}
                </span>
              )}
              <ChevronDown className="h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            {/* Select All / Deselect All */}
            <div className="flex items-center gap-2 border-b border-border px-2 py-2">
              <Checkbox
                id="select-all"
                checked={someSelected ? "indeterminate" : allSelected}
                onCheckedChange={toggleAll}
              />
              <label
                htmlFor="select-all"
                className="flex-1 cursor-pointer text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                {allSelected ? "Deselect All" : "Select All"}
              </label>
            </div>

            {/* Individual app checkboxes */}
            <div className="space-y-0.5 p-2">
              {availableSources.map((source) => {
                const isSelected = selectedSources.includes(source)
                const sourceVisual = getSourceVisual(source)
                return (
                  <div
                    key={source}
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-3 py-2 transition-all duration-150",
                      isSelected
                        ? "bg-muted/60 hover:bg-muted/80"
                        : "opacity-40 hover:opacity-60"
                    )}
                  >
                    <Checkbox
                      id={source}
                      checked={isSelected}
                      onCheckedChange={() => toggleSource(source)}
                      className="transition-opacity"
                    />
                    <label
                      htmlFor={source}
                      className={cn(
                        "flex flex-1 cursor-pointer items-center gap-2 text-sm leading-none transition-opacity duration-150",
                        isSelected ? "opacity-100" : "opacity-60"
                      )}
                    >
                      <AppLogo appId={source} size="sm" />
                      <span className="font-medium">{sourceVisual.name}</span>
                    </label>
                  </div>
                )
              })}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Time range */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="gap-1.5 text-xs">
              {TIME_LABELS[timeRange]}
              <ChevronDown className="h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {(Object.keys(TIME_LABELS) as TimeRange[]).map((r) => (
              <DropdownMenuItem key={r} onClick={() => onTimeRangeChange(r)}>
                {TIME_LABELS[r]}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Compare mode */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="gap-1.5 text-xs">
              {COMPARE_LABELS[compareMode]}
              <ChevronDown className="h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {(Object.keys(COMPARE_LABELS) as CompareMode[]).map((m) => (
              <DropdownMenuItem key={m} onClick={() => onCompareModeChange(m)}>
                {COMPARE_LABELS[m]}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Search */}
        <Button
          variant="outline"
          size="sm"
          className="h-9 gap-2 border-2 border-border/70 bg-background px-3 text-xs text-muted-foreground shadow-sm hover:border-border hover:shadow-md"
          onClick={() => setSearchOpen(true)}
        >
          <Search className="h-4 w-4" />
          <span className="hidden sm:inline">Search shows...</span>
          <kbd className="pointer-events-none ml-1 hidden rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline">
            /
          </kbd>
        </Button>

        {role === "admin" && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:bg-accent">
                <Bell className="h-4 w-4" />
                {pendingUsers.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold text-white">
                    {pendingUsers.length}
                  </span>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <div className="border-b border-border px-3 py-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-foreground">Login Requests</div>
                    <div className="text-xs text-muted-foreground">
                      {pendingUsers.length > 0
                        ? `${pendingUsers.length} users waiting for admin approval`
                        : "No pending login requests"}
                    </div>
                  </div>
                  {pendingUsers.length > 0 ? (
                    <button
                      type="button"
                      onClick={clearNotifications}
                      className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                    >
                      Clear all
                    </button>
                  ) : null}
                </div>
              </div>
              <div className="max-h-72 overflow-y-auto p-2">
                {pendingUsers.length > 0 ? (
                  pendingUsers.map((user) => (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => openPendingUser(user.id)}
                      className="block w-full rounded-lg border border-border px-3 py-2 text-left transition-colors hover:border-border hover:bg-accent"
                    >
                      {user.name?.trim() ? (
                        <div className="text-sm font-medium text-foreground">{user.name.trim()}</div>
                      ) : null}
                      <div className="text-xs text-muted-foreground">{user.email}</div>
                    </button>
                  ))
                ) : (
                  <div className="px-3 py-6 text-center text-sm text-muted-foreground">
                    All login requests have been reviewed.
                  </div>
                )}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
          </>
        )}

        {/* Role switcher (demo) */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 rounded-lg px-2 py-1 transition-colors hover:bg-accent">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-foreground text-xs font-bold text-background">
                {(session?.user?.name?.[0] || session?.user?.email?.[0] || ROLE_LABELS[role][0]).toUpperCase()}
              </div>
              <Badge
                variant="outline"
                className={`text-[10px] font-medium uppercase ${ROLE_COLORS[role]}`}
              >
                {ROLE_LABELS[role]}
              </Badge>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {session?.user?.email && (
              <div className="border-b border-border px-2 py-2 text-xs text-muted-foreground">
                {session.user.email}
              </div>
            )}
            {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
              <DropdownMenuItem key={r} onClick={() => onRoleChange(r)}>
                <Badge
                  variant="outline"
                  className={`mr-2 text-[10px] font-medium uppercase ${ROLE_COLORS[r]}`}
                >
                  {ROLE_LABELS[r]}
                </Badge>
                {ROLE_LABELS[r]}
              </DropdownMenuItem>
            ))}
            <DropdownMenuItem
              className="mt-1 flex justify-center gap-2 border-t border-border text-sm"
              onClick={() => {
                clearBackendAuthTokens()
                void signOut({ callbackUrl: "/login" })
              }}
            >
              <LogOut className="h-4 w-4" />
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
    </>
  )
}
