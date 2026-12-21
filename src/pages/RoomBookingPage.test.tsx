import { screen, within } from '@testing-library/react'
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
