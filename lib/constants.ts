import type { AppConfig, AppId } from "./types"

export const APP_CONFIGS: Record<string, AppConfig> = {
  fasttv: {
    id: "fasttv",
    name: "FastTV",
    shortName: "FA",
    color: "#E11D48",
    bgColor: "#FFF1F2",
    description: "FAST feed and episodic drops",
  },
  kukutv: {
    id: "kukutv",
    name: "KukuTV",
    shortName: "KU",
    color: "#7C3AED",
    bgColor: "#F5F3FF",
    description: "Indian micro-drama originals",
  },
  storytv: {
    id: "storytv",
    name: "StoryTV",
    shortName: "ST",
    color: "#0EA5E9",
    bgColor: "#F0F9FF",
    description: "Story-led short video content",
  },
  reelshort: {
    id: "reelshort",
    name: "ReelShort",
    shortName: "RS",
    color: "#E11D48",
    bgColor: "#FFF1F2",
    description: "US-dominant, romance/revenge heavy",
  },
  dramabox: {
    id: "dramabox",
    name: "DramaBox",
    shortName: "DB",
    color: "#7C3AED",
    bgColor: "#F5F3FF",
    description: "Global, broad genres",
  },
  pocketfm: {
    id: "pocketfm",
    name: "Pocket FM",
    shortName: "PF",
    color: "#F59E0B",
    bgColor: "#FFFBEB",
    description: "India, audio-first micro dramas",
  },
  shortmax: {
    id: "shortmax",
    name: "ShortMax",
    shortName: "SM",
    color: "#0EA5E9",
    bgColor: "#F0F9FF",
    description: "Rising challenger, thriller/suspense focus",
  },
  flextv: {
    id: "flextv",
    name: "FlexTV",
    shortName: "FT",
    color: "#10B981",
    bgColor: "#ECFDF5",
    description: "Diverse catalog, comedy + romance",
  },
  mxshorts: {
    id: "mxshorts",
    name: "MX Shorts",
    shortName: "MX",
    color: "#F97316",
    bgColor: "#FFF7ED",
    description: "India market, regional language strength",
  },
}

export const ALL_APP_IDS: AppId[] = [
  "reelshort",
  "dramabox",
  "pocketfm",
  "shortmax",
  "flextv",
  "mxshorts",
]

type RuntimeSourceVisual = Partial<AppConfig>

const runtimeSourceVisuals = new Map<string, RuntimeSourceVisual>()

function hashString(input: string): number {
  let hash = 0
  for (let idx = 0; idx < input.length; idx += 1) {
    hash = (hash * 31 + input.charCodeAt(idx)) >>> 0
  }
  return hash
}

function initialsFromSource(source: string): string {
  const words = source
    .trim()
    .split(/[\s_-]+/)
    .filter(Boolean)
  if (words.length === 0) return "NA"
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return `${words[0][0]}${words[1][0]}`.toUpperCase()
}

function fallbackColorFromHash(normalizedSource: string): { color: string; bgColor: string } {
  const hash = hashString(normalizedSource)
  const hue = hash % 360
  const saturation = 62 + ((hash >> 8) % 14)
  const lightness = 42 + ((hash >> 16) % 14)

  return {
    color: `hsl(${hue} ${saturation}% ${lightness}%)`,
    bgColor: `hsl(${hue} 85% 95%)`,
  }
}

function normalizeLogoUrl(logoUrl?: string | null): string | null {
  if (!logoUrl) return null
  const trimmed = logoUrl.trim()
  if (!trimmed) return null

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null
    }
    return parsed.toString()
  } catch {
    return null
  }
}

export function normalizeSourceKey(source: string): string {
  return source.trim().toLowerCase().replace(/[\s_-]+/g, "")
}

export function buildSourceVisualBase(source: string): AppConfig {
  const normalized = normalizeSourceKey(source)
  if (APP_CONFIGS[normalized]) {
    return APP_CONFIGS[normalized]
  }

  const { color, bgColor } = fallbackColorFromHash(normalized)
  return {
    id: source,
    name: source,
    shortName: initialsFromSource(source),
    color,
    bgColor,
    description: "Dynamic source from backend",
  }
}

export function setRuntimeSourceVisuals(visuals: Record<string, RuntimeSourceVisual>) {
  runtimeSourceVisuals.clear()

  for (const [source, visual] of Object.entries(visuals)) {
    if (!source.trim()) continue

    runtimeSourceVisuals.set(normalizeSourceKey(source), {
      ...visual,
      logoUrl: normalizeLogoUrl(visual.logoUrl),
    })
  }
}

export function clearRuntimeSourceVisuals() {
  runtimeSourceVisuals.clear()
}

export function getSourceVisual(source: string, logoMap?: Record<string, string>): AppConfig {
  const normalizedSource = normalizeSourceKey(source)
  let logoUrlFromMap: string | null = null

  if (logoMap) {
    logoUrlFromMap = normalizeLogoUrl(logoMap[source])
    if (!logoUrlFromMap) {
      const matchedEntry = Object.entries(logoMap).find(
        ([key]) => normalizeSourceKey(key) === normalizedSource,
      )
      if (matchedEntry) {
        logoUrlFromMap = normalizeLogoUrl(matchedEntry[1])
      }
    }
  }

  const base = buildSourceVisualBase(source)
  const runtime = runtimeSourceVisuals.get(normalizedSource)
  if (!runtime) {
    return {
      ...base,
      logoUrl: normalizeLogoUrl(logoUrlFromMap ?? base.logoUrl),
      sourceInfoId: base.sourceInfoId ?? null,
    }
  }

  const mergedName = runtime.name?.trim() || base.name

  return {
    ...base,
    ...runtime,
    id: runtime.id ?? base.id,
    name: mergedName,
    shortName: runtime.shortName?.trim() || base.shortName || initialsFromSource(mergedName),
    logoUrl: normalizeLogoUrl(logoUrlFromMap ?? runtime.logoUrl ?? base.logoUrl),
    sourceInfoId: runtime.sourceInfoId ?? base.sourceInfoId ?? null,
  }
}

export const RAIL_NAMES = [
  "Trending Now",
  "New Releases",
  "Top Romance",
  "Binge-Worthy",
  "Editor's Pick",
  "Most Watched",
  "Hot This Week",
  "Revenge & Drama",
  "Thriller Zone",
  "Feel Good",
  "Regional Hits",
  "Short & Sweet",
  "Must Watch",
  "Rising Stars",
  "Fan Favorites",
] as const

export const STATUS_CONFIG = {
  entered: { label: "NEW", color: "text-amber-600", bg: "bg-amber-50", border: "border-amber-200", icon: "plus" },
  exited: { label: "EXIT", color: "text-muted-foreground", bg: "bg-muted", border: "border-muted", icon: "x" },
  "moved-up": { label: "UP", color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-200", icon: "up" },
  "moved-down": { label: "DOWN", color: "text-red-600", bg: "bg-red-50", border: "border-red-200", icon: "down" },
  holding: { label: "HOLD", color: "text-blue-600", bg: "bg-blue-50", border: "border-blue-200", icon: "minus" },
} as const

export const GENRE_COLORS: Record<string, string> = {
  Romance: "bg-pink-100 text-pink-700 border-pink-200",
  Revenge: "bg-red-100 text-red-700 border-red-200",
  Thriller: "bg-slate-100 text-slate-700 border-slate-200",
  Comedy: "bg-yellow-100 text-yellow-700 border-yellow-200",
  Fantasy: "bg-purple-100 text-purple-700 border-purple-200",
  Drama: "bg-blue-100 text-blue-700 border-blue-200",
  Horror: "bg-gray-100 text-gray-700 border-gray-200",
  Action: "bg-orange-100 text-orange-700 border-orange-200",
  Mystery: "bg-indigo-100 text-indigo-700 border-indigo-200",
  Family: "bg-green-100 text-green-700 border-green-200",
}

export const HOOK_COLORS = "bg-sky-50 text-sky-700 border-sky-200"
export const TONE_COLORS = "bg-amber-50 text-amber-700 border-amber-200"
export const CLIFFHANGER_COLORS = "bg-rose-50 text-rose-700 border-rose-200"
