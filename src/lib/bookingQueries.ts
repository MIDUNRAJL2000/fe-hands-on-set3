import { queryOptions } from '@tanstack/react-query'
import { getBookings } from '../api/client'

export function bookingsQuery(roomId: string, date: string) {
  return queryOptions({
    queryKey: ['bookings', roomId, date],
    queryFn: () => getBookings(roomId, date),
  })
}
