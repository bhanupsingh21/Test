import { apiDelete, apiGet, apiPatch } from "./client"
import type {
  AdminAppDto,
  AdminUserAccessUpdateDto,
  AdminPermissionDto,
  AdminRoleDto,
  AdminUserDto,
  ContentLibraryItemDto,
  FastTvItemDto,
  RadarContentEventDto,
  RadarPlacementDto,
  RadarShowDetailDto,
  RadarTickerDto,
  SignalSummaryDto,
  TrendAppGenreMatrixRow,
  TrendAppSpecializationRow,
  TrendGenreDistributionItem,
  TrendGenreMomentumItem,
  TrendGenreTimeseriesPoint,
  TrendHookAnalysisItem,
  TrendInsightItem,
  TrendsApiData,
  TvGenrePulseDto,
} from "./contracts"
import type { QueryParams } from "./query"

export async function getAdminApps() {
  const response = await apiGet<AdminAppDto[]>("/admin/apps")
  return response.data
}

export async function getAdminUsers() {
  const response = await apiGet<AdminUserDto[]>("/admin/users")
  return response.data
}

export async function updateAdminUserAccess(userId: number, payload: AdminUserAccessUpdateDto) {
  const response = await apiPatch<AdminUserDto>(`/admin/users/${userId}`, payload)
  return response.data
}

export async function deleteAdminUser(userId: number) {
  const response = await apiDelete<{ id: number; deleted: true }>(`/admin/users/${userId}`)
  return response.data
}

export async function getAdminRoles() {
  const response = await apiGet<AdminRoleDto[]>("/admin/roles")
  return response.data
}

export async function getAdminPermissions() {
  const response = await apiGet<AdminPermissionDto[]>("/admin/permissions")
  return response.data
}

export async function getRadarTicker(query?: QueryParams) {
  const response = await apiGet<RadarTickerDto[]>("/raydar/ticker", query)
  return response.data
}

export async function getRadarSignalSummary(query?: QueryParams) {
  const response = await apiGet<SignalSummaryDto>("/raydar/signal-summary", query)
  return response.data
}

export async function getRadarHeroPlacements(query?: QueryParams) {
  const response = await apiGet<RadarPlacementDto[]>("/raydar/hero-placements", query)
  return response.data
}

export async function getRadarRailPlacements(query?: QueryParams) {
  const response = await apiGet<RadarPlacementDto[]>("/raydar/rail-placements", query)
  return response.data
}

export async function getRadarContentEvents(query?: QueryParams) {
  const response = await apiGet<RadarContentEventDto[]>("/raydar/content-events", query)
  return response.data
}

export async function getRadarShowDetail(showId: string) {
  const response = await apiGet<RadarShowDetailDto>(`/raydar/shows/${showId}/detail`)
  return response.data
}

export async function getTvHeroMovers(query?: QueryParams) {
  const response = await apiGet<RadarPlacementDto[]>("/tv/slides/hero-movers", query)
  return response.data
}

export async function getTvTopGainers(query?: QueryParams) {
  const response = await apiGet<RadarPlacementDto[]>("/tv/slides/top-gainers", query)
  return response.data
}

export async function getTvNewEntries(query?: QueryParams) {
  const response = await apiGet<RadarPlacementDto[]>("/tv/slides/new-entries", query)
  return response.data
}

export async function getTvGenrePulse(query?: QueryParams) {
  const response = await apiGet<TvGenrePulseDto[]>("/tv/slides/genre-pulse", query)
  return response.data
}

export async function getContentLibrary(query?: QueryParams) {
  const response = await apiGet<ContentLibraryItemDto[]>("/content/library", query)
  return response.data
}

export async function searchContentLibrary(query?: QueryParams) {
  const response = await apiGet<ContentLibraryItemDto[]>("/content/search", query)
  return response.data
}

export async function getFastTvList(query?: QueryParams) {
  const response = await apiGet<FastTvItemDto[]>("/fasttv", query)
  return response.data
}

export async function getTrendsGenreDistribution(query?: QueryParams) {
  const response = await apiGet<TrendsApiData<TrendGenreDistributionItem>>("/trends/genre-distribution", query)
  return response.data.data
}

export async function getTrendsGenreMomentum(query?: QueryParams) {
  const response = await apiGet<TrendsApiData<TrendGenreMomentumItem>>("/trends/genre-momentum", query)
  return response.data.data
}

export async function getTrendsGenreTimeseries(query?: QueryParams) {
  const response = await apiGet<TrendsApiData<TrendGenreTimeseriesPoint>>("/trends/genre-timeseries", query)
  return response.data.data
}

export async function getTrendsHookAnalysis(query?: QueryParams) {
  const response = await apiGet<TrendsApiData<TrendHookAnalysisItem>>("/trends/hook-analysis", query)
  return response.data.data
}

export async function getTrendsAppGenreMatrix(query?: QueryParams) {
  const response = await apiGet<TrendsApiData<TrendAppGenreMatrixRow>>("/trends/app-genre-matrix", query)
  return response.data.data
}

export async function getTrendsAppSpecialization(query?: QueryParams) {
  const response = await apiGet<TrendsApiData<TrendAppSpecializationRow>>("/trends/app-specialization", query)
  return response.data.data
}

export async function getTrendsInsights(query?: QueryParams) {
  const response = await apiGet<TrendsApiData<TrendInsightItem>>("/trends/insights", query)
  return response.data.data
}
