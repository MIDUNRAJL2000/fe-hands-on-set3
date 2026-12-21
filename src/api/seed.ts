import { addDays, format } from 'date-fns'
import type { Booking, Room } from './types'

export const rooms: Room[] = [
  { id: 'huddle', name: 'Huddle Room', capacity: 4 },
  { id: 'board', name: 'Board Room', capacity: 8 },
  { id: 'hall', name: 'Town Hall', capacity: 20 },
]

const firstNames = [
  'asha', 'arjun', 'meera', 'rahul', 'divya', 'vikram', 'nisha', 'karthik', 'priya', 'rohan',
  'sneha', 'aditya', 'kavya', 'manoj', 'lakshmi', 'suresh', 'anjali', 'deepak', 'neha', 'gopal',
  'riya', 'sanjay', 'pooja', 'harish', 'swathi', 'ajay', 'leela', 'naveen', 'tara', 'vivek',
]

export const people = firstNames.map((name) => `${name}@example.com`)

type BookingTemplate = Omit<Booking, 'id' | 'date' | 'attendees'> & { dayOffset: number; attendeeIndexes: number[] }

const templates: BookingTemplate[] = [
  { dayOffset: 0, roomId: 'huddle', title: 'Design review', start: '10:00', end: '11:00', attendeeIndexes: [0, 1, 2] },
  { dayOffset: 0, roomId: 'hall', title: 'Vendor demo', start: '10:30', end: '11:30', attendeeIndexes: [0, 3] },
  { dayOffset: 0, roomId: 'huddle', title: 'Hiring sync', start: '14:00', end: '14:30', attendeeIndexes: [3, 4] },
  { dayOffset: 0, roomId: 'board', title: 'Standup', start: '10:00', end: '10:30', attendeeIndexes: [5, 6, 7, 8] },
  { dayOffset: 0, roomId: 'board', title: 'Quarterly planning', start: '13:00', end: '15:00', attendeeIndexes: [0, 9, 10, 11, 12] },
  { dayOffset: 0, roomId: 'hall', title: 'All hands', start: '16:00', end: '17:00', attendeeIndexes: [13, 14, 15, 16, 17, 18, 19, 20] },
  { dayOffset: 1, roomId: 'huddle', title: 'One to one', start: '09:30', end: '10:00', attendeeIndexes: [21, 22] },
  { dayOffset: 1, roomId: 'board', title: 'Customer call', start: '11:00', end: '12:00', attendeeIndexes: [23, 24, 25] },
  { dayOffset: 1, roomId: 'hall', title: 'Training', start: '09:00', end: '12:30', attendeeIndexes: [26, 27, 28, 29, 1, 2] },
]

export function seedBookings(): Booking[] {
  const today = new Date()
  return templates.map(({ dayOffset, attendeeIndexes, ...booking }, index) => ({
    ...booking,
    id: `booking-${index + 1}`,
    date: format(addDays(today, dayOffset), 'yyyy-MM-dd'),
    attendees: attendeeIndexes.map((personIndex) => people[personIndex] ?? people[0] ?? ''),
  }))
}
