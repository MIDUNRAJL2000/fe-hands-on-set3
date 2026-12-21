import { useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { ApiError, createBooking, getBookings, getBookingsForPeople, getRooms } from '../api/client'
import { people } from '../api/seed'
import { findFreeSlots, type Interval } from '../lib/freeSlots'
import { DAY_END, DAY_START, rangesOverlap, toMinutes, toTimeLabel } from '../lib/time'

const DURATIONS = [15, 30, 45, 60, 90, 120]
const DAY_LENGTH = DAY_END - DAY_START
const HOUR_MARKS = Array.from({ length: DAY_LENGTH / 60 + 1 }, (_, index) => DAY_START + index * 60)

function position(interval: Interval) {
  return {
    left: `${((interval.start - DAY_START) / DAY_LENGTH) * 100}%`,
    width: `${((interval.end - interval.start) / DAY_LENGTH) * 100}%`,
  }
}

export function FindATimePage() {
  const queryClient = useQueryClient()
  const [date, setDate] = useState(() => format(new Date(), 'yyyy-MM-dd'))
  const [duration, setDuration] = useState(30)
  const [selected, setSelected] = useState<string[]>([])
  const [activeSlot, setActiveSlot] = useState(0)
  const [status, setStatus] = useState('')
  const [bookingError, setBookingError] = useState('')
  const slotRefs = useRef<(HTMLButtonElement | null)[]>([])

  const attendees = useMemo(() => [...selected].sort(), [selected])

  const availability = useQuery({
    queryKey: ['availability', date, attendees],
    queryFn: () => getBookingsForPeople(attendees, date),
    enabled: attendees.length > 0,
    refetchInterval: 10000,
    refetchIntervalInBackground: false,
  })

  const rooms = useQuery({ queryKey: ['rooms'], queryFn: getRooms })

  const busyByPerson = useMemo(() => {
    const bookings = availability.data ?? []
    return attendees.map((email) => ({
      email,
      busy: bookings
        .filter((booking) => booking.attendees.includes(email))
        .map((booking) => ({ start: toMinutes(booking.start), end: toMinutes(booking.end) })),
    }))
  }, [availability.data, attendees])

  const freeSlots = useMemo(
    () => findFreeSlots(busyByPerson.flatMap((person) => person.busy), duration),
    [busyByPerson, duration],
  )

  const fittingRooms = useMemo(
    () =>
      [...(rooms.data ?? [])]
        .sort((a, b) => a.capacity - b.capacity)
        .filter((candidate) => candidate.capacity >= attendees.length),
    [rooms.data, attendees.length],
  )

  const book = useMutation({
    mutationFn: async (slot: Interval) => {
      const end = slot.start + duration
      for (const candidate of fittingRooms) {
        const roomBookings = await getBookings(candidate.id, date)
        const isFree = !roomBookings.some((booking) =>
          rangesOverlap(slot.start, end, toMinutes(booking.start), toMinutes(booking.end)),
        )
        if (isFree) {
          const booking = await createBooking({
            roomId: candidate.id,
            title: 'Meeting',
            date,
            start: toTimeLabel(slot.start),
            end: toTimeLabel(end),
            attendees,
          })
          return { booking, roomName: candidate.name }
        }
      }
      throw new Error('No room that fits this group is free at that time. Pick another slot.')
    },
    onMutate: () => {
      setStatus('')
      setBookingError('')
    },
    onSuccess: ({ booking, roomName }) => {
      setStatus(`Booked ${roomName} from ${booking.start} to ${booking.end}`)
      void queryClient.invalidateQueries({ queryKey: ['availability'] })
    },
    onError: (error) => {
      if (error instanceof ApiError && error.kind === 'conflict') {
        setBookingError('Someone booked that time meanwhile, availability was refreshed')
        void availability.refetch()
      } else {
        setBookingError(error.message)
      }
    },
  })

  const currentSlot = Math.min(activeSlot, Math.max(freeSlots.length - 1, 0))

  function toggle(email: string) {
    setSelected((previous) =>
      previous.includes(email) ? previous.filter((item) => item !== email) : [...previous, email],
    )
  }

  function moveTo(index: number) {
    const next = (index + freeSlots.length) % freeSlots.length
    setActiveSlot(next)
    slotRefs.current[next]?.focus()
  }

  function onSlotKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault()
      moveTo(currentSlot + 1)
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault()
      moveTo(currentSlot - 1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      moveTo(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      moveTo(freeSlots.length - 1)
    }
  }

  const noRoom = attendees.length > 0 && rooms.isSuccess && fittingRooms.length === 0

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Find a Time</h1>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Date
          <input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="min-h-11 rounded-lg border border-stone-300 bg-white px-3 focus-visible:ring-2 focus-visible:ring-offset-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Meeting length
          <select
            value={duration}
            onChange={(event) => setDuration(Number(event.target.value))}
            className="min-h-11 rounded-lg border border-stone-300 bg-white px-3 focus-visible:ring-2 focus-visible:ring-offset-2"
          >
            {DURATIONS.map((minutes) => (
              <option key={minutes} value={minutes}>
                {minutes} minutes
              </option>
            ))}
          </select>
        </label>
      </div>

      <fieldset className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
        <legend className="px-1 text-sm font-medium">Attendees ({attendees.length} selected)</legend>
        <div className="grid max-h-56 gap-1 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
          {people.map((email) => (
            <label key={email} className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm hover:bg-stone-50">
              <input
                type="checkbox"
                checked={selected.includes(email)}
                onChange={() => toggle(email)}
                className="size-4"
              />
              <span className="truncate">{email}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div aria-live="polite" className="text-sm">
        {status && <p className="rounded-lg bg-emerald-50 p-3 text-emerald-900">{status}</p>}
      </div>
      {bookingError && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-900">
          {bookingError}
        </p>
      )}
      {noRoom && (
        <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          No room fits {attendees.length} people. Remove some attendees to book.
        </p>
      )}

      {attendees.length === 0 ? (
        <p className="text-stone-600">Pick attendees to see when they are all free.</p>
      ) : availability.isPending ? (
        <p role="status">Loading availability…</p>
      ) : availability.isError ? (
        <div role="alert" className="flex items-center gap-3 text-sm">
          Could not load availability.
          <button
            type="button"
            onClick={() => void availability.refetch()}
            className="min-h-11 rounded-lg px-3 ring-1 ring-stone-300 focus-visible:ring-2 focus-visible:ring-offset-2"
          >
            Try again
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
          <div className="min-w-[36rem] space-y-2">
            <div className="relative ml-40 h-5 text-xs text-stone-600" aria-hidden="true">
              {HOUR_MARKS.map((minute) => (
                <span
                  key={minute}
                  className="absolute -translate-x-1/2"
                  style={{ left: `${((minute - DAY_START) / DAY_LENGTH) * 100}%` }}
                >
                  {toTimeLabel(minute)}
                </span>
              ))}
            </div>
            {busyByPerson.map((person) => (
              <div key={person.email} className="flex items-center gap-2">
                <span className="w-38 truncate text-sm">{person.email}</span>
                <ul aria-label={`${person.email} busy times`} className="relative h-8 flex-1 rounded bg-stone-100">
                  {person.busy.map((block, index) => (
                    <li
                      key={index}
                      className="absolute inset-y-1 rounded bg-stone-500/70"
                      style={position(block)}
                    >
                      <span className="sr-only">
                        Busy {toTimeLabel(block.start)} to {toTimeLabel(block.end)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div className="flex items-center gap-2">
              <span className="w-38 text-sm font-semibold">Common free slots</span>
              <div
                role="toolbar"
                aria-label="Common free slots"
                className="relative h-11 flex-1 rounded bg-emerald-50 ring-1 ring-emerald-200"
              >
                {freeSlots.map((slot, index) => (
                  <button
                    key={`${slot.start}-${slot.end}`}
                    ref={(element) => {
                      slotRefs.current[index] = element
                    }}
                    type="button"
                    tabIndex={index === currentSlot ? 0 : -1}
                    aria-label={`Free ${toTimeLabel(slot.start)} to ${toTimeLabel(slot.end)}`}
                    onFocus={() => setActiveSlot(index)}
                    onKeyDown={onSlotKeyDown}
                    onClick={() => {
                      if (!book.isPending) book.mutate(slot)
                    }}
                    className="absolute inset-y-0 min-h-11 min-w-11 rounded bg-emerald-600 text-xs font-medium text-white hover:bg-emerald-700 focus-visible:ring-2 focus-visible:ring-emerald-900 focus-visible:ring-offset-2"
                    style={position(slot)}
                  >
                    <span aria-hidden="true" className="truncate px-1">
                      {toTimeLabel(slot.start)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <p aria-live="polite" className="text-sm text-stone-600">
              {freeSlots.length === 0
                ? `No common slot of ${duration} minutes on this day`
                : `${freeSlots.length} common free slots of at least ${duration} minutes`}
            </p>
          </div>
        </div>
      )}
    </section>
  )
}
