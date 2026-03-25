export type QueryPrimitive = string | number | boolean | null | undefined

export type QueryValue = QueryPrimitive | QueryPrimitive[]

export type QueryParams = Record<string, QueryValue>

export function buildQueryString(query: QueryParams = {}): string {
  const params = new URLSearchParams()

  for (const [key, value] of Object.entries(query)) {
    if (value === null || value === undefined || value === "") continue

    if (Array.isArray(value)) {
      for (const item of value) {
        if (item === null || item === undefined || item === "") continue
        params.append(key, String(item))
      }
      continue
    }

    params.set(key, String(value))
  }

  const serialized = params.toString()
  return serialized ? `?${serialized}` : ""
}