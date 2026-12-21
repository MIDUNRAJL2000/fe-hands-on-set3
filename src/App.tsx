import { Route, Routes } from 'react-router'
import { SiteHeader } from './components/SiteHeader'
import { FindATimePage } from './pages/FindATimePage'
import { RoomBookingPage } from './pages/RoomBookingPage'

export default function App() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Routes>
          <Route path="/" element={<RoomBookingPage />} />
          <Route path="/find-a-time" element={<FindATimePage />} />
        </Routes>
      </main>
    </div>
  )
}
