"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Radar,
  Library,
  TrendingUp,
  ShieldCheck,
  Monitor,
  PanelLeftClose,
  PanelLeft,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import hungamaLogo from "@/assests/hungama_logo.png"
import { getModulePrimaryPath, type AccessModule } from "@/lib/access-modules"

const NAV_ITEMS: ReadonlyArray<{
  module: AccessModule
  href: string
  label: string
  icon: typeof Radar
}> = [
  { module: "raydar.home", href: "/raydar", label: "Content Raydar", icon: Radar },
  { module: "raydar.library", href: "/content", label: "Content Library", icon: Library },
  { module: "raydar.trends", href: "/trends", label: "Genre Trends", icon: TrendingUp },
  // { href: "/insights", label: "AI Insights", icon: Sparkles },
  { module: "raydar.admin", href: "/admin", label: "Admin", icon: ShieldCheck },
]

interface SidebarNavProps {
  collapsed: boolean
  onToggle: () => void
  canAccessAdmin?: boolean
  allowedModules?: AccessModule[]
}

export function SidebarNav({ collapsed, onToggle, canAccessAdmin = false, allowedModules = [] }: SidebarNavProps) {
  const pathname = usePathname()
  const navItems = NAV_ITEMS.filter((item) => {
    if (item.href === "/admin" && !canAccessAdmin) return false
    return allowedModules.includes(item.module)
  })

  return (
    <TooltipProvider delayDuration={0}>
      <aside
        className={cn(
          "flex h-screen flex-col border-r border-sidebar-border bg-sidebar transition-all duration-200",
          collapsed ? "w-16" : "w-56"
        )}
      >
        {/* Logo / Brand */}
        <div
          className={cn(
            "border-b border-sidebar-border px-4",
            collapsed
              ? "flex h-16 items-center justify-center"
              : "flex h-24 items-center justify-center"
          )}
        >
          <Image
            src={hungamaLogo}
            alt="Hungama logo"
            className="max-h-12 w-auto object-contain"
            priority
          />
        </div>

        {/* Nav items */}
        <nav className="flex flex-1 flex-col gap-1 px-2 py-3">
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + "/")
            const Icon = item.icon

            const link = (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm transition-colors",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground font-bold"
                    : "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground font-medium"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            )

            if (collapsed) {
              return (
                <Tooltip key={item.href}>
                  <TooltipTrigger asChild>{link}</TooltipTrigger>
                  <TooltipContent side="right" sideOffset={8}>
                    {item.label}
                  </TooltipContent>
                </Tooltip>
              )
            }

            return link
          })}

          <Separator className="my-2" />

          {/* TV Mode */}
          {(() => {
            if (!allowedModules.includes("raydar.tv")) {
              return null
            }

            const tvLink = (
              <Link
                href={getModulePrimaryPath("raydar.tv")}
                className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              >
                <Monitor className="h-4 w-4 shrink-0" />
                {!collapsed && <span>TV Mode</span>}
              </Link>
            )

            if (collapsed) {
              return (
                <Tooltip>
                  <TooltipTrigger asChild>{tvLink}</TooltipTrigger>
                  <TooltipContent side="right" sideOffset={8}>
                    TV Mode
                  </TooltipContent>
                </Tooltip>
              )
            }

            return tvLink
          })()}
        </nav>

        {/* Collapse toggle */}
        <div className="border-t border-sidebar-border p-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                onClick={onToggle}
                className="w-full justify-center text-muted-foreground"
              >
                {collapsed ? (
                  <PanelLeft className="h-4 w-4" />
                ) : (
                  <>
                    <PanelLeftClose className="h-4 w-4" />
                    <span className="ml-2">Collapse</span>
                  </>
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right" sideOffset={8}>
              {collapsed ? "Expand sidebar" : "Collapse sidebar"}
            </TooltipContent>
          </Tooltip>
        </div>
      </aside>
    </TooltipProvider>
  )
}
