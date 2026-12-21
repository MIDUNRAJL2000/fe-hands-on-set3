import type { RefObject } from 'react'
import type { Booking } from '../api/types'

type CancelBookingDialogProps = {
  dialogRef: RefObject<HTMLDialogElement | null>
  booking: Booking | null
  onConfirm: (booking: Booking) => void
}

export function CancelBookingDialog({ dialogRef, booking, onConfirm }: CancelBookingDialogProps) {
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cancel-dialog-title"
      className="m-auto w-[min(24rem,calc(100%-2rem))] rounded-2xl p-6 shadow-lg backdrop:bg-stone-900/40"
    >
      <h2 id="cancel-dialog-title" className="text-lg font-semibold tracking-tight">
        Cancel this booking?
      </h2>
      {booking && (
        <p className="mt-2 text-stone-600">
          {booking.title}, {booking.start}–{booking.end}
        </p>
      )}
      <form method="dialog" className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          type="submit"
          className="min-h-11 rounded-lg px-4 font-medium ring-1 ring-stone-300 hover:bg-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
        >
          Keep booking
        </button>
        <button
          type="button"
          onClick={() => {
            dialogRef.current?.close()
            if (booking) onConfirm(booking)
          }}
          className="min-h-11 rounded-lg bg-red-700 px-4 font-medium text-white hover:bg-red-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
        >
          Cancel booking
        </button>
      </form>
    </dialog>
  )
}
