import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { format } from 'date-fns'
import { apiConfig } from '../api/client'
import { renderWithProviders } from '../test/renderWithProviders'
import { RoomBookingPage } from './RoomBookingPage'

const today = format(new Date(), 'yyyy-MM-dd')

beforeEach(() => {
  apiConfig.minDelayMs = 0
  apiConfig.maxDelayMs = 0
  apiConfig.createFailureRate = 0
})

test('shows the room and date from the URL with bookings in time order', async () => {
  renderWithProviders(<RoomBookingPage />, [`/?room=board&date=${today}`])
  const list = await screen.findByRole('list', { name: 'Bookings' })
  const titles = within(list).getAllByRole('listitem').map((item) => item.textContent)
  expect(titles[0]).toContain('Standup')
  expect(titles[1]).toContain('Quarterly planning')
  expect(screen.getByLabelText('Room')).toHaveValue('board')
  expect(screen.getByLabelText('Date')).toHaveValue(today)
})

async function fillTimes(user: ReturnType<typeof userEvent.setup>, title: string, start: string, end: string) {
  await user.type(screen.getByLabelText('Title'), title)
  await user.selectOptions(screen.getByLabelText('Start'), start)
  await user.selectOptions(screen.getByLabelText('End'), end)
  await user.click(screen.getByRole('button', { name: 'Book room' }))
}

test('blocks 10:30–11:30 when 10:00–11:00 is booked', async () => {
  const user = userEvent.setup()
  renderWithProviders(<RoomBookingPage />, [`/?room=huddle&date=${today}`])
  await screen.findByRole('list', { name: 'Bookings' })
  await fillTimes(user, 'Retro', '10:30', '11:30')
  expect(await screen.findByText('Overlaps with Design review 10:00–11:00.')).toBeInTheDocument()
  expect(screen.getByLabelText('Start')).toHaveAttribute('aria-invalid', 'true')
})

test('allows the back to back booking 11:00–12:00', async () => {
  const user = userEvent.setup()
  renderWithProviders(<RoomBookingPage />, [`/?room=huddle&date=${today}`])
  await screen.findByRole('list', { name: 'Bookings' })
  await fillTimes(user, 'Retro', '11:00', '12:00')
  expect(await screen.findByText('Booking saved.')).toBeInTheDocument()
  expect(await screen.findByText('Retro')).toBeInTheDocument()
})

test('blocks a booking that fully covers an existing one', async () => {
  const user = userEvent.setup()
  renderWithProviders(<RoomBookingPage />, [`/?room=board&date=${today}`])
  await screen.findByRole('list', { name: 'Bookings' })
  await fillTimes(user, 'Offsite prep', '09:00', '12:00')
  expect(await screen.findByText('Overlaps with Standup 10:00–10:30.')).toBeInTheDocument()
})
