"use client"

import { AppShell } from "@/components/app-shell"
import { Sparkles } from "lucide-react"

export default function InsightsPage() {
  return (
    <AppShell title="AI Insights">
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-12">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
          <Sparkles className="h-8 w-8 text-muted-foreground" />
        </div>
        <h2 className="text-xl font-semibold text-foreground">AI Insights</h2>
        <p className="max-w-md text-center text-sm text-muted-foreground">
          AI-generated narrative summaries, pattern detection, and predictive signals
          based on competitor programming behavior.
        </p>
        <span className="rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
          Coming Soon
        </span>
      </div>
    </AppShell>
  )
}
