import { NavLink } from 'react-router'

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 ${
    isActive ? 'bg-brand-50 text-brand-800' : 'text-stone-700 hover:bg-stone-100'
  }`

export function SiteHeader() {
  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <p className="text-lg font-semibold tracking-tight text-brand-800">Meeting Rooms</p>
        <nav aria-label="Main">
          <ul className="flex gap-1">
            <li>
              <NavLink to="/" end className={navLinkClass}>
                Room Booking
              </NavLink>
            </li>
            <li>
              <NavLink to="/find-a-time" className={navLinkClass}>
                Find a Time
              </NavLink>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  )
}
