import { rangesOverlap, toMinutes } from '../lib/time'
import { rooms, seedBookings } from './seed'
import type { Booking, NewBooking, Room } from './types'

export const apiConfig = {
  minDelayMs: 300,
  maxDelayMs: 800,
  createFailureRate: 0.1,
  conflictRate: 0.2,
}

export class ApiError extends Error {
  readonly kind: 'failure' | 'conflict'

  constructor(message: string, kind: 'failure' | 'conflict' = 'failure') {
    super(message)
    this.name = 'ApiError'
    this.kind = kind
  }
}

let bookings: Booking[] = seedBookings()
let nextId = bookings.length + 1

function wait(): Promise<void> {
  const delay = apiConfig.minDelayMs + Math.random() * (apiConfig.maxDelayMs - apiConfig.minDelayMs)
  return new Promise((resolve) => setTimeout(resolve, delay))
}

function copyBooking(booking: Booking): Booking {
  return { ...booking, attendees: [...booking.attendees] }
}

export async function getRooms(): Promise<Room[]> {
  await wait()
  return rooms.map((room) => ({ ...room }))
}

export async function getBookings(roomId: string, date: string): Promise<Booking[]> {
  await wait()
  return bookings
    .filter((booking) => booking.roomId === roomId && booking.date === date)
    .sort((a, b) => toMinutes(a.start) - toMinutes(b.start))
    .map(copyBooking)
}

export async function getBookingsForPeople(emails: string[], date: string): Promise<Booking[]> {
  await wait()
  const wanted = new Set(emails)
  return bookings
    .filter((booking) => booking.date === date && booking.attendees.some((email) => wanted.has(email)))
    .sort((a, b) => toMinutes(a.start) - toMinutes(b.start))
    .map(copyBooking)
}

export async function createBooking(input: NewBooking): Promise<Booking> {
  await wait()
  if (Math.random() < apiConfig.createFailureRate) {
    throw new ApiError('The server could not save the booking. Please try again.')
  }
  if (Math.random() < apiConfig.conflictRate) {
    throw new ApiError('Someone else booked this time meanwhile.', 'conflict')
  }
  const clash = bookings.find(
    (booking) =>
      booking.roomId === input.roomId &&
      booking.date === input.date &&
      rangesOverlap(toMinutes(input.start), toMinutes(input.end), toMinutes(booking.start), toMinutes(booking.end)),
  )
  if (clash) {
    throw new ApiError(`The room was just booked from ${clash.start} to ${clash.end} (${clash.title}).`, 'conflict')
  }
  const booking: Booking = { ...input, attendees: [...input.attendees], id: `booking-${nextId}` }
  nextId += 1
  bookings = [...bookings, booking]
  return copyBooking(booking)
}

export async function cancelBooking(id: string): Promise<void> {
  await wait()
  if (!bookings.some((booking) => booking.id === id)) {
    throw new ApiError('This booking no longer exists.')
  }
  bookings = bookings.filter((booking) => booking.id !== id)
}
