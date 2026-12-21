import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { format } from 'date-fns'
import { ApiError, apiConfig } from '../api/client'
import { renderWithProviders } from '../test/renderWithProviders'
import { BookingList } from './BookingList'

const { cancelBookingMock } = vi.hoisted(() => ({ cancelBookingMock: vi.fn() }))

vi.mock('../api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/client')>()),
  cancelBooking: cancelBookingMock,
}))

const today = format(new Date(), 'yyyy-MM-dd')

beforeEach(() => {
  apiConfig.minDelayMs = 0
  apiConfig.maxDelayMs = 0
})

test('puts the booking back with an error when cancelling fails', async () => {
  let rejectCancel: (error: Error) => void = () => {}
  cancelBookingMock.mockImplementation(() => new Promise((_resolve, reject) => (rejectCancel = reject)))
  const user = userEvent.setup()
  renderWithProviders(<BookingList roomId="huddle" date={today} />)
  await user.click(await screen.findByRole('button', { name: 'Cancel Design review' }))
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel booking' }))
  await waitFor(() => expect(screen.queryByText('Design review')).not.toBeInTheDocument())
  rejectCancel(new ApiError('Network down.'))
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not cancel Design review: Network down.')
  expect(screen.getByText('Design review')).toBeInTheDocument()
})
