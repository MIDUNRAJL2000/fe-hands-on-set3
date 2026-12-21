import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import { z } from 'zod'
import { createBooking } from '../api/client'
import { bookingsQuery } from '../lib/bookingQueries'
import { bookingFormSchema, type BookingFormValues } from '../lib/bookingSchema'
import { DAY_END, DAY_START, rangesOverlap, toMinutes, toTimeLabel } from '../lib/time'

type BookingFormProps = {
  roomId: string
  date: string
}

const timeOptions = Array.from({ length: (DAY_END - DAY_START) / 15 + 1 }, (_, index) => toTimeLabel(DAY_START + index * 15))

const emptyForm: BookingFormValues = { title: '', start: '09:00', end: '09:30', attendees: [] }

const fieldClass =
  'min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 aria-invalid:border-red-600'

const emailSchema = z.email()

export function BookingForm({ roomId, date }: BookingFormProps) {
  const queryClient = useQueryClient()
  const { data: bookings = [], isSuccess: bookingsLoaded } = useQuery(bookingsQuery(roomId, date))
  const [emailDraft, setEmailDraft] = useState('')
  const [emailError, setEmailError] = useState('')
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<BookingFormValues>({ resolver: zodResolver(bookingFormSchema), defaultValues: emptyForm })
  const attendees = useFieldArray({ control, name: 'attendees' })
  const create = useMutation({
    mutationFn: createBooking,
    onSuccess: () => reset(emptyForm),
    onSettled: () => queryClient.invalidateQueries({ queryKey: bookingsQuery(roomId, date).queryKey }),
  })

  function addAttendee() {
    const email = emailDraft.trim()
    if (!emailSchema.safeParse(email).success) {
      setEmailError('Enter a valid email address.')
      return
    }
    if (attendees.fields.some((field) => field.email.toLowerCase() === email.toLowerCase())) {
      setEmailError(`${email} is already added.`)
      return
    }
    attendees.append({ email })
    setEmailDraft('')
    setEmailError('')
  }

  function submit(values: BookingFormValues) {
    const start = toMinutes(values.start)
    const end = toMinutes(values.end)
    const clash = bookings.find((booking) => rangesOverlap(start, end, toMinutes(booking.start), toMinutes(booking.end)))
    if (clash) {
      setError('start', { message: `Overlaps with ${clash.title} ${clash.start}–${clash.end}.` })
      return
    }
    create.mutate({
      roomId,
      date,
      title: values.title.trim(),
      start: values.start,
      end: values.end,
      attendees: values.attendees.map((attendee) => attendee.email),
    })
  }

  const resultIsForThisView = create.variables?.roomId === roomId && create.variables.date === date

  const attendeesError = errors.attendees?.find?.((attendee) => attendee?.email)?.email?.message
  const attendeeMessage = emailError || attendeesError

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200 sm:p-6">
      <h2 className="text-lg font-semibold tracking-tight">Book this room</h2>
      <div>
        <label htmlFor="title" className="mb-1 block text-sm font-medium">
          Title
        </label>
        <input
          id="title"
          {...register('title')}
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={errors.title ? 'title-error' : undefined}
          className={fieldClass}
        />
        {errors.title && (
          <p id="title-error" role="alert" className="mt-1 text-sm text-red-700">
            {errors.title.message}
          </p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="start" className="mb-1 block text-sm font-medium">
            Start
          </label>
          <select
            id="start"
            {...register('start')}
            aria-invalid={errors.start ? true : undefined}
            aria-describedby={errors.start ? 'start-error' : undefined}
            className={fieldClass}
          >
            {timeOptions.map((time) => (
              <option key={time}>{time}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="end" className="mb-1 block text-sm font-medium">
            End
          </label>
          <select
            id="end"
            {...register('end')}
            aria-invalid={errors.end ? true : undefined}
            aria-describedby={errors.end ? 'end-error' : undefined}
            className={fieldClass}
          >
            {timeOptions.map((time) => (
              <option key={time}>{time}</option>
            ))}
          </select>
        </div>
      </div>
      {errors.start && (
        <p id="start-error" role="alert" className="text-sm text-red-700">
          {errors.start.message}
        </p>
      )}
      {errors.end && (
        <p id="end-error" role="alert" className="text-sm text-red-700">
          {errors.end.message}
        </p>
      )}
      <div>
        <label htmlFor="attendee-email" className="mb-1 block text-sm font-medium">
          Attendee email
        </label>
        <div className="flex gap-2">
          <input
            id="attendee-email"
            type="email"
            value={emailDraft}
            onChange={(event) => setEmailDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                addAttendee()
              }
            }}
            aria-invalid={attendeeMessage ? true : undefined}
            aria-describedby={attendeeMessage ? 'attendee-error' : undefined}
            className={fieldClass}
          />
          <button
            type="button"
            onClick={addAttendee}
            className="min-h-11 shrink-0 rounded-lg px-4 font-medium text-brand-700 ring-1 ring-brand-600 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
          >
            Add attendee
          </button>
        </div>
        {attendeeMessage && (
          <p id="attendee-error" role="alert" className="mt-1 text-sm text-red-700">
            {attendeeMessage}
          </p>
        )}
        {attendees.fields.length > 0 && (
          <ul aria-label="Attendees" className="mt-2 flex flex-wrap gap-2">
            {attendees.fields.map((field, index) => (
              <li key={field.id} className="flex max-w-full items-center gap-1 rounded-full bg-stone-100 pl-3 text-sm">
                <span className="truncate">{field.email}</span>
                <button
                  type="button"
                  onClick={() => attendees.remove(index)}
                  aria-label={`Remove ${field.email}`}
                  className="min-h-11 min-w-11 rounded-full text-stone-600 hover:text-stone-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <button
        type="submit"
        disabled={create.isPending || !bookingsLoaded}
        className="min-h-11 w-full rounded-lg bg-brand-700 px-4 font-medium text-white hover:bg-brand-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 disabled:opacity-60 sm:w-auto"
      >
        {create.isPending ? 'Booking…' : 'Book room'}
      </button>
      {create.isError && resultIsForThisView && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
          Could not book the room: {create.error.message}
        </p>
      )}
      <p role="status" className="text-sm text-green-800">
        {create.isSuccess && resultIsForThisView ? 'Booking saved.' : ''}
      </p>
    </form>
  )
}
