"use client"

import { ChevronDown, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { AppLogo } from "@/components/shared/app-logo"
import { ALL_APP_IDS, APP_CONFIGS } from "@/lib/constants"
import { cn } from "@/lib/utils"
import type { AppId } from "@/lib/types"

interface AppFilterProps {
  selectedApps: AppId[]
  onSelectedAppsChange: (apps: AppId[]) => void
}

export function AppFilter({ selectedApps, onSelectedAppsChange }: AppFilterProps) {
  const toggleApp = (appId: AppId) => {
    if (selectedApps.includes(appId)) {
      onSelectedAppsChange(selectedApps.filter((a) => a !== appId))
    } else {
      onSelectedAppsChange([...selectedApps, appId])
    }
  }

  const toggleAll = () => {
    if (selectedApps.length === ALL_APP_IDS.length) {
      onSelectedAppsChange([])
    } else {
      onSelectedAppsChange([...ALL_APP_IDS])
    }
  }

  const allSelected = selectedApps.length === ALL_APP_IDS.length
  const someSelected = selectedApps.length > 0 && selectedApps.length < ALL_APP_IDS.length

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5 text-xs">
          <span>
            {selectedApps.length === 0
              ? "All Apps"
              : selectedApps.length === 1
                ? "1 App"
                : `${selectedApps.length} Apps`}
          </span>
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
          {ALL_APP_IDS.map((appId) => {
            const isSelected = selectedApps.includes(appId)
            return (
              <div
                key={appId}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 py-2 transition-colors",
                  isSelected
                    ? "bg-muted/50 hover:bg-muted"
                    : "opacity-50 hover:opacity-70"
                )}
              >
                <Checkbox
                  id={appId}
                  checked={isSelected}
                  onCheckedChange={() => toggleApp(appId)}
                  className="transition-opacity"
                />
                <label
                  htmlFor={appId}
                  className={cn(
                    "flex flex-1 cursor-pointer items-center gap-2 text-sm leading-none transition-opacity",
                    isSelected ? "opacity-100" : "opacity-60"
                  )}
                >
                  <AppLogo appId={appId} size="sm" />
                  <span className="font-medium">{APP_CONFIGS[appId].name}</span>
                </label>
              </div>
            )
          })}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
