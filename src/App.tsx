import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'

import { ApiError } from './api/client'
import { AuthProvider } from './auth/AuthContext'
import { RequireAuth, RequirePermission } from './auth/RequireAuth'
import { PERMISSIONS } from './auth/permissions'
import { AppShell } from './components/layout/AppShell'
import { FullPageLoader } from './components/ui/Spinner'
import { ToastProvider } from './components/ui/Toast'
import { AccessDeniedPage } from './pages/AccessDeniedPage'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'

const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((module) => ({ default: module.DashboardPage })),
)
const DestinationsPage = lazy(() =>
  import('./pages/DestinationsPage').then((module) => ({ default: module.DestinationsPage })),
)
const UsersPage = lazy(() =>
  import('./pages/UsersPage').then((module) => ({ default: module.UsersPage })),
)
const DepartmentsPage = lazy(() =>
  import('./pages/DepartmentsPage').then((module) => ({ default: module.DepartmentsPage })),
)
const DesignationsPage = lazy(() =>
  import('./pages/DesignationsPage').then((module) => ({ default: module.DesignationsPage })),
)
const RolesPage = lazy(() =>
  import('./pages/RolesPage').then((module) => ({ default: module.RolesPage })),
)
const GroupsPage = lazy(() =>
  import('./pages/GroupsPage').then((module) => ({ default: module.GroupsPage })),
)
const CrmPage = lazy(() =>
  import('./pages/CrmPage').then((module) => ({ default: module.CrmPage })),
)
const CrmLeadPage = lazy(() =>
  import('./pages/CrmLeadPage').then((module) => ({ default: module.CrmLeadPage })),
)
const SalesPerformancePage = lazy(() =>
  import('./pages/SalesPerformancePage').then((module) => ({
    default: module.SalesPerformancePage,
  })),
)
const TripCataloguePage = lazy(() =>
  import('./pages/TripCataloguePage').then((module) => ({
    default: module.TripCataloguePage,
  })),
)
const TripEditorPage = lazy(() =>
  import('./pages/TripEditorPage').then((module) => ({
    default: module.TripEditorPage,
  })),
)
const ServiceInventoryPage = lazy(() =>
  import('./pages/ServiceInventoryPage').then((module) => ({
    default: module.ServiceInventoryPage,
  })),
)
const DeparturesPage = lazy(() =>
  import('./pages/DeparturesPage').then((module) => ({
    default: module.DeparturesPage,
  })),
)

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.status < 500) {
          return false
        }
        return failureCount < 1
      },
    },
  },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <Suspense fallback={<FullPageLoader label="Loading page" />}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />

                <Route element={<RequireAuth />}>
                  <Route element={<AppShell />}>
                    <Route index element={<DashboardPage />} />
                    <Route path="destinations" element={<DestinationsPage />} />
                    <Route
                      path="crm"
                      element={
                        <RequirePermission permission={PERMISSIONS.CRM_READ}>
                          <CrmPage />
                        </RequirePermission>
                      }
                    />
                    <Route
                      path="crm/leads/:id"
                      element={
                        <RequirePermission permission={PERMISSIONS.CRM_READ}>
                          <CrmLeadPage />
                        </RequirePermission>
                      }
                    />
                    <Route
                      path="spd"
                      element={
                        <RequirePermission permission={PERMISSIONS.CRM_READ}>
                          <SalesPerformancePage />
                        </RequirePermission>
                      }
                    />
                    <Route
                      path="trips"
                      element={
                        <RequirePermission permission={PERMISSIONS.TRIPS_READ}>
                          <TripCataloguePage />
                        </RequirePermission>
                      }
                    />
                    <Route
                      path="trips/new"
                      element={
                        <RequirePermission permission={PERMISSIONS.TRIPS_MANAGE}>
                          <TripEditorPage />
                        </RequirePermission>
                      }
                    />
                    <Route
                      path="trips/:id"
                      element={
                        <RequirePermission permission={PERMISSIONS.TRIPS_MANAGE}>
                          <TripEditorPage />
                        </RequirePermission>
                      }
                    />
                    <Route
                      path="service-inventory"
                      element={
                        <RequirePermission permission={PERMISSIONS.SERVICES_READ}>
                          <ServiceInventoryPage />
                        </RequirePermission>
                      }
                    />
                    <Route
                      path="departures"
                      element={
                        <RequirePermission permission={PERMISSIONS.TRIPS_READ}>
                          <DeparturesPage />
                        </RequirePermission>
                      }
                    />
                    <Route
                      path="access/users"
                      element={
                        <RequirePermission permission={PERMISSIONS.USERS_READ}>
                          <UsersPage />
                        </RequirePermission>
                      }
                    />
                    <Route
                      path="access/departments"
                      element={
                        <RequirePermission permission={PERMISSIONS.DEPARTMENTS_READ}>
                          <DepartmentsPage />
                        </RequirePermission>
                      }
                    />
                    <Route
                      path="access/designations"
                      element={
                        <RequirePermission permission={PERMISSIONS.DESIGNATIONS_READ}>
                          <DesignationsPage />
                        </RequirePermission>
                      }
                    />
                    <Route
                      path="access/roles"
                      element={
                        <RequirePermission permission={PERMISSIONS.ROLES_READ}>
                          <RolesPage />
                        </RequirePermission>
                      }
                    />
                    <Route
                      path="access/groups"
                      element={
                        <RequirePermission permission={PERMISSIONS.GROUPS_READ}>
                          <GroupsPage />
                        </RequirePermission>
                      }
                    />
                    <Route path="forbidden" element={<AccessDeniedPage />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>
                </Route>

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
