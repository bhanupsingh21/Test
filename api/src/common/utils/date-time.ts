export function combineDateTimeToISO(date?: Date | null, time?: Date | null): string | null {
  if (!date || !time) return null

  const d = new Date(date)
  d.setHours(time.getHours(), time.getMinutes(), time.getSeconds(), 0)
  return d.toISOString()
}