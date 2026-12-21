import { useQuery } from '@tanstack/react-query'
import { bookingsQuery } from '../lib/bookingQueries'

type BookingListProps = {
  roomId: string
  date: string
}

export function BookingList({ roomId, date }: BookingListProps) {
  const { data: bookings, isPending, isError, error, refetch } = useQuery(bookingsQuery(roomId, date))

  if (isPending) {
    return (
      <ul aria-label="Loading bookings" className="space-y-2">
        {[0, 1, 2].map((index) => (
          <li key={index} className="h-16 rounded-xl bg-stone-200 motion-safe:animate-pulse" />
        ))}
      </ul>
    )
  }

  if (isError) {
    return (
      <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">
        <p>Could not load bookings: {error.message}</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="mt-2 min-h-11 rounded-lg bg-white px-4 font-medium ring-1 ring-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
        >
          Try again
        </button>
      </div>
    )
  }

  if (bookings.length === 0) {
    return <p className="rounded-xl bg-white p-4 text-stone-600 ring-1 ring-stone-200">No bookings yet. The room is free from 09:00 to 18:00.</p>
  }

  return (
    <ul aria-label="Bookings" className="space-y-2">
      {bookings.map((booking) => (
        <li key={booking.id} className="flex items-center justify-between gap-3 rounded-xl bg-white p-3 shadow-sm ring-1 ring-stone-200">
          <div className="min-w-0">
            <p className="font-medium tabular-nums text-brand-800">
              {booking.start}–{booking.end}
            </p>
            <p className="truncate">{booking.title}</p>
            <p className="text-sm text-stone-600">
              {booking.attendees.length} {booking.attendees.length === 1 ? 'attendee' : 'attendees'}
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
}
