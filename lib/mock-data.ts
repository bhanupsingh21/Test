import { SHOWS } from "./mock-shows"
import { ALL_APP_IDS, RAIL_NAMES } from "./constants"
import type {
  HeroPlacement,
  RailPlacement,
  ContentEvent,
  SignalSummary,
  TickerItem,
  AppId,
  PlacementStatus,
  Show,
} from "./types"

let runtimeShows: Show[] | null = null

export function setRuntimeShows(shows: Show[]) {
  runtimeShows = shows
}

export function clearRuntimeShows() {
  runtimeShows = null
}

// ── Deterministic seed helper ──
function createSeededRandom(seed: number) {
  let _seed = seed
  return function seededRandom(): number {
    _seed = (_seed * 16807) % 2147483647
    return (_seed - 1) / 2147483646
  }
}

function pickFromSeeded<T>(arr: T[], random: () => number): T {
  return arr[Math.floor(random() * arr.length)]
}

// ── Hero Placements ──
export function generateHeroPlacements(): HeroPlacement[] {
  const seededRandom = createSeededRandom(42)
  const placements: HeroPlacement[] = []
  const statuses: PlacementStatus[] = ["entered", "moved-up", "moved-down", "holding", "holding"]

  for (const appId of ALL_APP_IDS) {
    const appShows = SHOWS.filter((s) => s.app === appId)
    const heroShows = appShows.slice(0, 3) // top 3 in hero

    heroShows.forEach((show, idx) => {
      const status = idx === 0 ? pickFromSeeded(["entered", "moved-up", "holding"], seededRandom) : pickFromSeeded(statuses, seededRandom)
      const daysInHero = Math.floor(seededRandom() * 6) + 1
      const prev =
        status === "moved-up"
          ? idx + 1 + Math.floor(seededRandom() * 2)
          : status === "moved-down"
            ? Math.max(1, idx)
            : undefined

      placements.push({
        showId: show.id,
        app: appId,
        position: idx + 1,
        enteredAt: new Date(Date.now() - daysInHero * 86400000).toISOString(),
        daysInHero,
        previousPosition: prev,
        status: status as PlacementStatus,
      })
    })
  }
  return placements
}

// ── Rail Placements ──
export function generateRailPlacements(): RailPlacement[] {
  const seededRandom = createSeededRandom(42)
  const placements: RailPlacement[] = []
  const statuses: PlacementStatus[] = [
    "entered",
    "moved-up",
    "moved-down",
    "holding",
    "holding",
    "holding",
    "exited",
  ]

  for (const appId of ALL_APP_IDS) {
    const appShows = SHOWS.filter((s) => s.app === appId)
    // Each app has 3-4 rails
    const railCount = 3 + Math.floor(seededRandom() * 2)
    const appRails = RAIL_NAMES.slice(0, railCount + Math.floor(seededRandom() * 4)).slice(0, railCount)

    for (const railName of appRails) {
      const showsInRail = appShows
        .sort(() => seededRandom() - 0.5)
        .slice(0, 3 + Math.floor(seededRandom() * 4))

      showsInRail.forEach((show, idx) => {
        const status = pickFromSeeded(statuses, seededRandom)
        const daysAt = Math.floor(seededRandom() * 5) + 1
        const prev =
          status === "moved-up"
            ? idx + 1 + Math.floor(seededRandom() * 3) + 1
            : status === "moved-down"
              ? Math.max(1, idx)
              : undefined

        placements.push({
          showId: show.id,
          app: appId,
          railName,
          position: idx + 1,
          previousPosition: prev,
          status: status as PlacementStatus,
          daysAtPosition: daysAt,
        })
      })
    }
  }

  return placements
}

// ── Content Events ──
export function generateContentEvents(): ContentEvent[] {
  const seededRandom = createSeededRandom(42)
  const events: ContentEvent[] = []
  const now = Date.now()

  const heroPlacements = generateHeroPlacements()
  const railPlacements = generateRailPlacements()

  // Generate hero events
  for (const hp of heroPlacements) {
    const show = SHOWS.find((s) => s.id === hp.showId)
    if (!show) continue

    const eventTypeMap: Record<PlacementStatus, ContentEvent["eventType"]> = {
      entered: "hero-entered",
      exited: "hero-exited",
      "moved-up": "hero-moved-up",
      "moved-down": "hero-moved-down",
      holding: "hero-entered",
    }

    const detailMap: Record<PlacementStatus, string> = {
      entered: `"${show.title}" entered Hero #${hp.position} on ${show.app}`,
      exited: `"${show.title}" exited hero on ${show.app} after ${hp.daysInHero} days`,
      "moved-up": `"${show.title}" moved up to Hero #${hp.position} from #${hp.previousPosition} on ${show.app}`,
      "moved-down": `"${show.title}" moved down to Hero #${hp.position} from #${hp.previousPosition} on ${show.app}`,
      holding: `"${show.title}" holding at Hero #${hp.position} on ${show.app} (${hp.daysInHero} days)`,
    }

    events.push({
      id: `evt-hero-${hp.showId}-${hp.app}`,
      showId: hp.showId,
      app: hp.app,
      timestamp: new Date(now - Math.floor(seededRandom() * 48) * 3600000).toISOString(),
      eventType: eventTypeMap[hp.status],
      detail: detailMap[hp.status],
      positionFrom: hp.previousPosition,
      positionTo: hp.position,
    })
  }

  // Generate rail events (sample ~40%)
  for (const rp of railPlacements) {
    if (seededRandom() > 0.4) continue
    const show = SHOWS.find((s) => s.id === rp.showId)
    if (!show) continue

    const eventTypeMap: Record<PlacementStatus, ContentEvent["eventType"]> = {
      entered: "rail-entered",
      exited: "rail-exited",
      "moved-up": "rail-moved-up",
      "moved-down": "rail-moved-down",
      holding: "rail-entered",
    }

    events.push({
      id: `evt-rail-${rp.showId}-${rp.railName}-${rp.app}`,
      showId: rp.showId,
      app: rp.app,
      timestamp: new Date(now - Math.floor(seededRandom() * 72) * 3600000).toISOString(),
      eventType: eventTypeMap[rp.status],
      detail: `"${show.title}" ${rp.status.replace("-", " ")} in "${rp.railName}" rail (#${rp.position}) on ${show.app}`,
      railName: rp.railName,
      positionFrom: rp.previousPosition,
      positionTo: rp.position,
    })
  }

  // Generate viewership events
  for (const show of SHOWS) {
    if (!show.viewership || seededRandom() > 0.3) continue
    const delta = show.viewership.current - show.viewership.previousDay
    const pct = ((delta / show.viewership.previousDay) * 100).toFixed(1)

    events.push({
      id: `evt-view-${show.id}`,
      showId: show.id,
      app: show.app,
      timestamp: new Date(now - Math.floor(seededRandom() * 24) * 3600000).toISOString(),
      eventType: delta > 0 ? "viewership-spike" : "viewership-drop",
      detail: `"${show.title}" viewership ${delta > 0 ? "up" : "down"} ${pct}% to ${formatNumber(show.viewership.current)} on ${show.app}`,
      viewershipDelta: delta,
    })
  }

  // Sort by timestamp desc
  return events.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
}

// ── Signal Summary ──
export function generateSignalSummary(): SignalSummary {
  const seededRandom = createSeededRandom(42)
  const heroPlacements = generateHeroPlacements()
  const railPlacements = generateRailPlacements()

  const totalMoves =
    heroPlacements.filter((h) => h.status !== "holding").length +
    railPlacements.filter((r) => r.status !== "holding").length

  const newEntries =
    heroPlacements.filter((h) => h.status === "entered").length +
    railPlacements.filter((r) => r.status === "entered").length

  const exits =
    heroPlacements.filter((h) => h.status === "exited").length +
    railPlacements.filter((r) => r.status === "exited").length

  // Find top gainer: show with biggest upward position move
  let topGainer = { showTitle: "N/A", app: "reelshort" as AppId, delta: "+0" }
  for (const hp of heroPlacements) {
    if (hp.status === "moved-up" && hp.previousPosition) {
      const delta = hp.previousPosition - hp.position
      const show = SHOWS.find((s) => s.id === hp.showId)
      if (show && delta > parseInt(topGainer.delta.replace("+", "") || "0")) {
        topGainer = { showTitle: show.title, app: hp.app, delta: `+${delta}` }
      }
    }
  }

  return {
    totalMoves,
    totalMovesChange: Math.floor(seededRandom() * 10) - 3,
    newEntries,
    newEntriesChange: Math.floor(seededRandom() * 6) - 2,
    exits,
    exitsChange: Math.floor(seededRandom() * 4) - 1,
    topGainer,
    sparklines: {
      moves: (() => {
        const r = createSeededRandom(101)
        return Array.from({ length: 7 }, (_, i) => Math.round(totalMoves * (0.6 + i * 0.07 + (r() - 0.5) * 0.25)))
      })(),
      entries: (() => {
        const r = createSeededRandom(202)
        return Array.from({ length: 7 }, (_, i) => Math.round(newEntries * (0.5 + i * 0.09 + (r() - 0.4) * 0.3)))
      })(),
      exits: exits === 0
        ? []
        : (() => {
            const r = createSeededRandom(303)
            return Array.from({ length: 7 }, (_, i) => Math.max(0, Math.round(exits * (1.4 - i * 0.07 + (r() - 0.5) * 0.3))))
          })(),
    },
  }
}

// ── Ticker Items ──
export function generateTickerItems(): TickerItem[] {
  const seededRandom = createSeededRandom(42)
  const heroPlacements = generateHeroPlacements()
  const items: TickerItem[] = []

  for (const hp of heroPlacements) {
    if (hp.status === "holding") continue
    const show = SHOWS.find((s) => s.id === hp.showId)
    if (!show) continue

    items.push({
      showId: show.id,
      showTitle: show.title,
      app: hp.app,
      status: hp.status,
      positionDelta: hp.previousPosition ? hp.previousPosition - hp.position : undefined,
      viewershipDelta: show.viewership
        ? Math.round(((show.viewership.current - show.viewership.previousDay) / show.viewership.previousDay) * 100)
        : undefined,
      genre: show.genre,
    })
  }

  // add some rail movers
  const railPlacements = generateRailPlacements()
  for (const rp of railPlacements) {
    if (rp.status === "holding" || seededRandom() > 0.25) continue
    const show = SHOWS.find((s) => s.id === rp.showId)
    if (!show || items.find((i) => i.showId === show.id)) continue

    items.push({
      showId: show.id,
      showTitle: show.title,
      app: rp.app,
      status: rp.status,
      positionDelta: rp.previousPosition ? rp.previousPosition - rp.position : undefined,
      viewershipDelta: show.viewership
        ? Math.round(((show.viewership.current - show.viewership.previousDay) / show.viewership.previousDay) * 100)
        : undefined,
      genre: show.genre,
    })
  }

  return items.sort(() => seededRandom() - 0.5)
}

// ── Helpers ──
export function formatNumber(n: number): string {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`
  return n.toString()
}

export function getShowById(id: string) {
  if (runtimeShows) {
    return runtimeShows.find((s) => s.id === id)
  }
  return SHOWS.find((s) => s.id === id)
}

export function getShowsByApp(appId: AppId) {
  if (runtimeShows) {
    return runtimeShows.filter((s) => s.app === appId)
  }
  return SHOWS.filter((s) => s.app === appId)
}
