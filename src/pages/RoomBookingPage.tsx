import { useQuery } from '@tanstack/react-query'
import { format, isValid, parseISO } from 'date-fns'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { getRooms } from '../api/client'
import { BookingForm } from '../components/BookingForm'
import { BookingList } from '../components/BookingList'

const fieldClass =
  'min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2'

export function RoomBookingPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const roomsQuery = useQuery({ queryKey: ['rooms'], queryFn: getRooms })
  const rooms = roomsQuery.data ?? []
  const room = rooms.find((candidate) => candidate.id === searchParams.get('room')) ?? rooms[0]
  const roomId = room?.id ?? ''
  const [today] = useState(() => format(new Date(), 'yyyy-MM-dd'))
  const requestedDate = searchParams.get('date')
  const date = requestedDate && isValid(parseISO(requestedDate)) ? requestedDate : today

  function updateView(next: { room?: string; date?: string }) {
    setSearchParams({ room: next.room ?? roomId, date: next.date ?? date }, { replace: true })
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Room Booking</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="room" className="mb-1 block text-sm font-medium">
            Room
          </label>
          <select id="room" value={roomId} disabled={rooms.length === 0} onChange={(event) => updateView({ room: event.target.value })} className={fieldClass}>
            {rooms.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name} (seats {option.capacity})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="date" className="mb-1 block text-sm font-medium">
            Date
          </label>
          <input
            id="date"
            type="date"
            value={date}
            onChange={(event) => event.target.value && updateView({ date: event.target.value })}
            className={fieldClass}
          />
        </div>
      </div>
      {roomsQuery.isError && (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">
          <p>Could not load rooms.</p>
          <button type="button" onClick={() => void roomsQuery.refetch()} className="mt-2 min-h-11 rounded-lg bg-white px-4 font-medium ring-1 ring-red-300">
            Try again
          </button>
        </div>
      )}
      {room && (
        <section aria-labelledby="schedule-heading" className="space-y-3">
          <h2 id="schedule-heading" className="text-lg font-semibold tracking-tight">
            {room.name} on {format(parseISO(date), 'EEE d MMM yyyy')}
          </h2>
          <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
            <BookingList key={`${room.id}:${date}`} roomId={room.id} date={date} />
            <BookingForm roomId={room.id} date={date} />
          </div>
        </section>
      )}
    </div>
  )
}
