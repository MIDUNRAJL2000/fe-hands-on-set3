import { screen } from '@testing-library/react'
import App from './App'
import { renderWithProviders } from './test/renderWithProviders'

test('renders the navigation links', () => {
  renderWithProviders(<App />)
  expect(screen.getByRole('link', { name: 'Room Booking' })).toHaveAttribute('href', '/')
  expect(screen.getByRole('link', { name: 'Find a Time' })).toHaveAttribute('href', '/find-a-time')
})

test('renders the find a time page from its route', () => {
  renderWithProviders(<App />, ['/find-a-time'])
  expect(screen.getByRole('heading', { level: 1, name: 'Find a Time' })).toBeInTheDocument()
})
