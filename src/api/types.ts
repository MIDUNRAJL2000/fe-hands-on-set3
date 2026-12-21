export type Room = {
  id: string
  name: string
  capacity: number
}

export type Booking = {
  id: string
  roomId: string
  title: string
  date: string
  start: string
  end: string
  attendees: string[]
}

export type NewBooking = Omit<Booking, 'id'>
