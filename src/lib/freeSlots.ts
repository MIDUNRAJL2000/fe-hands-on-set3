import { DAY_END, DAY_START } from './time'

export interface Interval {
  start: number
  end: number
}

export function findFreeSlots(
  busy: Interval[],
  durationMinutes: number,
  dayStart = DAY_START,
  dayEnd = DAY_END,
): Interval[] {
  const clipped = busy
    .map((block) => ({ start: Math.max(block.start, dayStart), end: Math.min(block.end, dayEnd) }))
    .filter((block) => block.start < block.end)
    .sort((a, b) => a.start - b.start)

  const free: Interval[] = []
  let cursor = dayStart
  for (const block of clipped) {
    if (block.start - cursor >= durationMinutes && block.start > cursor) {
      free.push({ start: cursor, end: block.start })
    }
    cursor = Math.max(cursor, block.end)
  }
  if (dayEnd - cursor >= durationMinutes && dayEnd > cursor) {
    free.push({ start: cursor, end: dayEnd })
  }
  return free
}
