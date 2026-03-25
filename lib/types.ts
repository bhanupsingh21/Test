// ── Core Domain Types ──

export type AppId = string

export type Genre =
  | "Romance"
  | "Revenge"
  | "Thriller"
  | "Comedy"
  | "Fantasy"
  | "Drama"
  | "Horror"
  | "Action"
  | "Mystery"
  | "Family"

export type Hook =
  | "love-triangle"
  | "secret-identity"
  | "power-struggle"
  | "betrayal"
  | "rags-to-riches"
  | "forbidden-love"
  | "amnesia"
  | "fake-relationship"
  | "second-chance"
  | "revenge-plot"
  | "contract-marriage"
  | "hidden-heir"
  | "time-loop"
  | "forced-proximity"
  | "enemies-to-lovers"

export type Tone = "Dark" | "Light" | "Dramatic" | "Comedic" | "Suspenseful" | "Romantic"

export type CliffhangerStyle =
  | "Reveal"
  | "Betrayal"
  | "Time-skip"
  | "Death-fake"
  | "Identity-twist"
  | "Disappearance"
  | "Confession"

export type Category = "Original" | "Licensed" | "Exclusive"

export type PlacementStatus = "entered" | "exited" | "moved-up" | "moved-down" | "holding"

export type ContentEventType =
  | "hero-entered"
  | "hero-exited"
  | "hero-moved-up"
  | "hero-moved-down"
  | "rail-entered"
  | "rail-exited"
  | "rail-moved-up"
  | "rail-moved-down"
  | "rail-added"
  | "rail-removed"
  | "rail-reordered"
  | "viewership-spike"
  | "viewership-drop"

export type Role = "operator" | "analyst" | "viewer" | "admin"

// ── Entities ──

export type AdvertisingIntensity = "Aggressive" | "Mid" | "Low" | "None"

export interface Show {
  id: string
  title: string
  app: AppId
  genre: Genre
  category: Category
  hooks: Hook[]
  tone: Tone
  cliffhangerStyle: CliffhangerStyle
  language: string
  episodeCount: number
  thumbnailUrl?: string | null
  thumbnailColor: string // hex color for placeholder thumbnail
  advertisingIntensity: AdvertisingIntensity
  viewership?: {
    current: number
    previousDay: number
    trend: number[] // last 7 days
  }
}

export interface HeroPlacement {
  showId: string
  app: AppId
  position: number
  enteredAt: string
  daysInHero: number
  previousPosition?: number
  status: PlacementStatus
}

export interface RailPlacement {
  showId: string
  app: AppId
  railName: string
  position: number
  previousPosition?: number
  status: PlacementStatus
  daysAtPosition: number
}

export interface ContentEvent {
  id: string
  showId: string
  app: AppId
  timestamp: string
  eventType: ContentEventType
  detail: string
  railName?: string
  positionFrom?: number
  positionTo?: number
  viewershipDelta?: number
}

// ── App Config ──

export interface AppConfig {
  id: AppId
  name: string
  shortName: string
  color: string
  bgColor: string
  description: string
  logoUrl?: string | null
  sourceInfoId?: number | null
}

// ── Aggregated View Models ──

export interface SignalSummary {
  totalMoves: number
  totalMovesChange: number
  newEntries: number
  newEntriesChange: number
  exits: number
  exitsChange: number
  topGainer: {
    showTitle: string
    app: AppId
    delta: string
  }
  sparklines: {
    moves: number[]
    entries: number[]
    exits: number[]
  }
}

export interface TickerItem {
  showId: string
  showTitle: string
  app: AppId
  status: PlacementStatus
  positionDelta?: number
  viewershipDelta?: number
  genre: Genre
}

export type TimeRange = "today" | "yesterday" | "7d" | "30d"
export type CompareMode = "yesterday" | "lastWeek"
