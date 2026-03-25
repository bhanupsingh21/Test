import type { AccessModule } from "@/lib/access-modules"

export interface AdminAppDto {
  app_name: string
  mapped_app_id: string | null
  mapped_source_name?: string | null
  mapped_app_id_raw?: string | null
  source_info_id: number | null
  visual_name: string
  logo_url: string | null
}

export interface AdminUserDto {
  id: number
  name?: string | null
  email: string
  role: string
  access_status: "pending" | "approved" | "rejected"
  allowed_modules: AccessModule[]
  updated_at: string
  roles: Array<{
    id: number
    module_id: string
    role_name: string
    display_name: string | null
    description: string | null
  }>
  permission_keys: string[]
}

export interface AdminUserAccessUpdateDto {
  accessStatus: "pending" | "approved" | "rejected"
  allowedModules: AccessModule[]
  roleIds: number[]
}

export interface AdminRoleDto {
  id: number
  module_id: string
  role_name: string
  display_name: string | null
  description: string | null
  user_count: number
  permission_count: number
  permission_keys: string[]
}

export interface AdminPermissionDto {
  id: number
  module_id: string
  permission_key: string
  description: string | null
  role_count: number
}

export interface RadarPlacementDto {
  showId: string
  showName: string
  source: string
  thumbnailUrl?: string | null
  rank: number | null
  previousRank: number | null
  sectionType: string | null
  tab: string | null
  tags: string[]
  status: string
  positionDelta: number | null
  timestamp: string | null
  currentViews?: number
  previousViews?: number | null
  showsDetails: RadarShowsDetailsDto
}

export interface RadarTickerDto {
  showId: string
  showTitle: string
  app: string
  thumbnailUrl?: string | null
  status: string
  positionDelta: number | null
  viewershipDelta?: number
  genre?: string
  currentViews?: number
  previousViews?: number | null
  showsDetails: RadarShowsDetailsDto
}

export interface RadarShowsDetailsDto {
  id: number
  showId: string
  tags: string[]
  rank: number | null
  sectionType: string | null
  tab: string | null
  viewCount: number | null
  position: number | null
  popularity: number | null
  showType: string | null
  descriptor: string | null
  label: string | null
  episodeCount: number | null
  sourceShowId: string | null
}

export interface SignalSummaryDto {
  totalMoves: number
  totalMovesChange: number
  newEntries: number
  newEntriesChange: number
  exits: number
  exitsChange: number
  topGainer: {
    showTitle: string
    app: string
    delta: string
  }
  sparklines: {
    moves: number[]
    entries: number[]
    exits: number[]
  }
}

export interface RadarContentEventDto {
  id: string
  showId: string
  app: string
  timestamp: string | null
  eventType: string
  detail: string
  showsDetails?: RadarShowsDetailsDto | null
}

export interface RadarShowDetailDto {
  show: {
    id: string
    show_name: string
    source: string
    thumbnail_url?: string | null
  }
  heroPlacements: Array<{
    rank: number | null
    tab: string | null
    timestamp: string | null
    showsDetails: RadarShowsDetailsDto
  }>
  railPlacements: Array<{
    rank: number | null
    tab: string | null
    timestamp: string | null
    showsDetails: RadarShowsDetailsDto
  }>
  viewCounts: Array<{
    value: number | null
    timestamp: string | null
  }>
  notifications: Array<{
    id: number
    type: string
    source: string
    content: string | null
    timestamp: string | null
  }>
  recentEvents: Array<{
    id: number
    type: string
    detail: string | null
    timestamp: string | null
  }>
}

export interface TvGenrePulseDto {
  source: string
  genres: Record<string, number>
}

export interface ContentLibraryItemDto {
  id: string
  show_name: string
  source: string
  thumbnail_url?: string | null
  latest_views: number | null
}

export interface FastTvItemDto {
  id: number
  episode_id: string
  season_id: string
  show_id: string
  show_name: string
  show_thumbnail_url?: string | null
  source: string
  content_type: string | null
  title: string | null
  parent_content_name: string | null
  season: number | null
  episode_no: number | null
  genre: string | null
  release_date: string | null
  actor: string | null
  director: string | null
  mp4_url: string | null
  created_at: string | null
}

export interface TrendsApiData<T> {
  data: T[]
}

export interface TrendGenreDistributionItem {
  name: string
  value: number
  percentage: number
}

export interface TrendGenreMomentumItem {
  genre: string
  showCount: number
  totalViewership: number
  avgViewership: number
  change: number
  topShow: {
    id: string
    title: string
    app: string
  } | null
}

export type TrendGenreTimeseriesPoint = {
  date: string
} & Record<string, number | string>

export interface TrendHookAnalysisItem {
  hook: string
  count: number
  avgViewership: number
  totalViewership: number
  topShow: {
    id: string
    title: string
    app: string
  } | null
}

export type TrendAppGenreMatrixRow = Record<string, string | number>

export type TrendAppSpecializationRow = Record<string, string | number>

export interface TrendInsightItem {
  type: string
  title: string
  description: string
}
