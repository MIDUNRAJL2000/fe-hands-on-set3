import { z } from 'zod'
import { DAY_END, DAY_START, toMinutes } from './time'

const MAX_BOOKING_MINUTES = 240

export const bookingFormSchema = z
  .object({
    title: z.string().trim().min(1, 'Enter a title.'),
    start: z.string().regex(/^\d{2}:\d{2}$/, 'Choose a start time.'),
    end: z.string().regex(/^\d{2}:\d{2}$/, 'Choose an end time.'),
    attendees: z.array(z.object({ email: z.email('Enter a valid email address.') })),
  })
  .superRefine((values, context) => {
    const start = toMinutes(values.start)
    const end = toMinutes(values.end)
    if (start < DAY_START || end > DAY_END) {
      context.addIssue({ code: 'custom', path: ['start'], message: 'Bookings must be between 09:00 and 18:00.' })
    } else if (start >= end) {
      context.addIssue({ code: 'custom', path: ['end'], message: 'End must be after start.' })
    } else if (end - start > MAX_BOOKING_MINUTES) {
      context.addIssue({ code: 'custom', path: ['end'], message: 'Bookings can be at most 4 hours long.' })
    }
    const seen = new Set<string>()
    values.attendees.forEach(({ email }, index) => {
      const key = email.toLowerCase()
      if (seen.has(key)) {
        context.addIssue({ code: 'custom', path: ['attendees', index, 'email'], message: `${email} is already added.` })
      }
      seen.add(key)
    })
  })

export type BookingFormValues = z.infer<typeof bookingFormSchema>
