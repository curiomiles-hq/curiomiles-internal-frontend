import { Route, Routes } from 'react-router-dom'

import { AppLayout } from '@/components/app-layout'
import { HomePage } from '@/pages/home-page'
import { NotFoundPage } from '@/pages/not-found-page'
import { ActivitiesPage } from '@/pages/supply/activities-page'
import { StaysPage } from '@/pages/supply/stays-page'
import { SupplyOptionsPage } from '@/pages/supply/supply-options-page'
import { TransportPage } from '@/pages/supply/transport-page'
import { UsersPage } from '@/pages/users/users-page'

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="supply/stays" element={<StaysPage />} />
        <Route path="supply/transport" element={<TransportPage />} />
        <Route path="supply/activities" element={<ActivitiesPage />} />
        <Route path="supply/options" element={<SupplyOptionsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
