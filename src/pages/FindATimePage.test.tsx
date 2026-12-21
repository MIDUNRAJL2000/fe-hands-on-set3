import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { format } from 'date-fns'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as client from '../api/client'
import type { Booking } from '../api/types'
import { renderWithProviders } from '../test/renderWithProviders'
import { FindATimePage } from './FindATimePage'

const alice = 'asha@example.com'
const bob = 'arjun@example.com'

function busy(attendee: string, start: string, end: string): Booking {
  return { id: `${attendee}-${start}`, roomId: 'any', title: 'Busy', date: '2030-01-01', start, end, attendees: [attendee] }
}

function deferred<T>() {
  let resolve: (value: T) => void = () => {}
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

function renderPage() {
  return renderWithProviders(<FindATimePage />, ['/find-a-time'])
}

beforeEach(() => {
  client.apiConfig.minDelayMs = 0
  client.apiConfig.maxDelayMs = 0
  client.apiConfig.createFailureRate = 0
  client.apiConfig.conflictRate = 0
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('FindATimePage', () => {
  it('shows exactly the common free slots of the acceptance example', async () => {
    vi.spyOn(client, 'getBookingsForPeople').mockResolvedValue([
      busy(alice, '10:00', '11:00'),
      busy(alice, '09:30', '10:30'),
      busy(bob, '13:00', '14:00'),
      busy(bob, '13:15', '13:45'),
    ])
    renderPage()
    await userEvent.click(screen.getByLabelText(alice))
    await userEvent.click(screen.getByLabelText(bob))

    const slots = within(await screen.findByRole('toolbar', { name: 'Common free slots' })).getAllByRole('button')
    expect(slots.map((slot) => slot.getAttribute('aria-label'))).toEqual([
      'Free 09:00 to 09:30',
      'Free 11:00 to 13:00',
      'Free 14:00 to 18:00',
    ])
  })

  it('never shows the result of a previous selection when it arrives late', async () => {
    const first = deferred<Booking[]>()
    const second = deferred<Booking[]>()
    vi.spyOn(client, 'getBookingsForPeople')
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise)
    renderPage()

    await userEvent.click(screen.getByLabelText(alice))
    await userEvent.click(screen.getByLabelText(bob))
    first.resolve([busy(alice, '09:00', '17:00')])

    expect(await screen.findByText('Loading availability…')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Free 17:00 to 18:00' })).not.toBeInTheDocument()

    second.resolve([busy(bob, '12:00', '18:00')])
    expect(await screen.findByRole('button', { name: 'Free 09:00 to 12:00' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Free 17:00 to 18:00' })).not.toBeInTheDocument()
  })

  it('moves between free slots with arrow keys and books the selected one with Enter', async () => {
    vi.spyOn(client, 'getBookingsForPeople').mockResolvedValue([busy(alice, '10:00', '11:00')])
    const create = vi.spyOn(client, 'createBooking')
    renderPage()
    await userEvent.click(screen.getByLabelText(alice))

    const firstSlot = await screen.findByRole('button', { name: 'Free 09:00 to 10:00' })
    firstSlot.focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(screen.getByRole('button', { name: 'Free 11:00 to 18:00' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ start: '11:00', end: '11:30', attendees: [alice] }),
    )
    expect(await screen.findByText(/Booked .* from 11:00 to 11:30/)).toBeInTheDocument()
  })

  it('books the next bigger room when the smallest room that fits is busy at that time', async () => {
    vi.spyOn(client, 'getBookingsForPeople').mockResolvedValue([])
    vi.spyOn(client, 'getRooms').mockResolvedValue([
      { id: 'big', name: 'Big Room', capacity: 10 },
      { id: 'small', name: 'Small Room', capacity: 2 },
    ])
    vi.spyOn(client, 'getBookings').mockImplementation(async (roomId) =>
      roomId === 'small' ? [{ ...busy(bob, '09:00', '10:00'), roomId: 'small' }] : [],
    )
    const create = vi.spyOn(client, 'createBooking')
    renderPage()
    await userEvent.click(screen.getByLabelText(alice))
    await userEvent.click(await screen.findByRole('button', { name: 'Free 09:00 to 18:00' }))

    expect(await screen.findByText(/Booked Big Room from 09:00 to 09:30/)).toBeInTheDocument()
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ roomId: 'big' }))
  })

  it('says no room is free when every room that fits is busy at that time', async () => {
    vi.spyOn(client, 'getBookingsForPeople').mockResolvedValue([])
    vi.spyOn(client, 'getRooms').mockResolvedValue([{ id: 'small', name: 'Small Room', capacity: 2 }])
    vi.spyOn(client, 'getBookings').mockResolvedValue([{ ...busy(bob, '09:00', '10:00'), roomId: 'small' }])
    const create = vi.spyOn(client, 'createBooking')
    renderPage()
    await userEvent.click(screen.getByLabelText(alice))
    await userEvent.click(await screen.findByRole('button', { name: 'Free 09:00 to 18:00' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No room that fits this group is free at that time')
    expect(create).not.toHaveBeenCalled()
  })

  it('shows the conflict and loads availability again when the slot was taken meanwhile', async () => {
    client.apiConfig.conflictRate = 1
    const load = vi.spyOn(client, 'getBookingsForPeople').mockResolvedValue([])
    renderPage()
    await userEvent.click(screen.getByLabelText(alice))
    await userEvent.click(await screen.findByRole('button', { name: 'Free 09:00 to 18:00' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Someone booked that time meanwhile, availability was refreshed',
    )
    expect(load).toHaveBeenCalledTimes(2)
  })

  it('shows the conflict and loads availability again when the room is already booked at that time', async () => {
    await client
      .createBooking({
        roomId: 'huddle',
        title: 'Taken',
        date: format(new Date(), 'yyyy-MM-dd'),
        start: '09:00',
        end: '09:30',
        attendees: [bob],
      })
      .catch(() => undefined)
    vi.spyOn(client, 'getBookings').mockResolvedValue([])
    const load = vi.spyOn(client, 'getBookingsForPeople').mockResolvedValue([])
    renderPage()
    await userEvent.click(screen.getByLabelText(alice))
    await userEvent.click(await screen.findByRole('button', { name: 'Free 09:00 to 18:00' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Someone booked that time meanwhile, availability was refreshed',
    )
    expect(load).toHaveBeenCalledTimes(2)
  })
})
