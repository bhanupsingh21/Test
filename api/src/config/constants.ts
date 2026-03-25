export const API_PREFIX = '/v1'

export const HERO_SECTION_TYPE = 'hero_section'
export const LEGACY_HERO_SECTION_TYPE = 'hero'
export const HERO_SECTION_TYPES = [HERO_SECTION_TYPE, LEGACY_HERO_SECTION_TYPE] as const
export const RAIL_SECTION_TYPE = 'bucket'

export const DEFAULT_PAGE = 1
export const DEFAULT_LIMIT = 20
export const MAX_LIMIT = 100

export function isHeroSectionType(sectionType: string | null | undefined): boolean {
  if (!sectionType) return false
  return HERO_SECTION_TYPES.includes(sectionType as (typeof HERO_SECTION_TYPES)[number])
}
