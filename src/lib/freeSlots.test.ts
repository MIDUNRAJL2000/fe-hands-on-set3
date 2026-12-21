import { describe, expect, it } from 'vitest'
import { findFreeSlots } from './freeSlots'
import { toMinutes } from './time'

const block = (start: string, end: string) => ({ start: toMinutes(start), end: toMinutes(end) })

describe('findFreeSlots', () => {
  it('returns the common free slots for the overlapping bookings of two attendees', () => {
    const busy = [
      block('10:00', '11:00'),
      block('09:30', '10:30'),
      block('13:00', '14:00'),
      block('13:15', '13:45'),
    ]
    expect(findFreeSlots(busy, 30)).toEqual([
      block('09:00', '09:30'),
      block('11:00', '13:00'),
      block('14:00', '18:00'),
    ])
  })

  it('returns the whole day when nobody is busy', () => {
    expect(findFreeSlots([], 30)).toEqual([block('09:00', '18:00')])
  })

  it('returns nothing when the day is fully booked', () => {
    expect(findFreeSlots([block('08:00', '12:00'), block('12:00', '19:00')], 15)).toEqual([])
  })

  it('treats a booking inside another as one busy block', () => {
    expect(findFreeSlots([block('10:00', '12:00'), block('10:30', '11:00')], 30)).toEqual([
      block('09:00', '10:00'),
      block('12:00', '18:00'),
    ])
  })

  it('handles bookings in any order', () => {
    expect(
      findFreeSlots([block('15:00', '16:00'), block('09:00', '10:00'), block('12:00', '13:00')], 60),
    ).toEqual([block('10:00', '12:00'), block('13:00', '15:00'), block('16:00', '18:00')])
  })

  it('includes a gap exactly equal to the meeting length and drops a shorter one', () => {
    expect(
      findFreeSlots(
        [block('09:00', '10:00'), block('10:30', '11:00'), block('11:20', '18:00')],
        30,
      ),
    ).toEqual([block('10:00', '10:30')])
  })
})
