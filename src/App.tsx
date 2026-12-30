import { Route, Routes } from 'react-router-dom'

import { RequireAuth } from '@/auth/require-auth'
import { RequirePermission } from '@/components/access/require-permission'
import { AppLayout } from '@/components/app-layout'
import { HomePage } from '@/pages/home-page'
import { LoginPage } from '@/pages/login-page'
import { NotFoundPage } from '@/pages/not-found-page'
import {
  DepartmentsPage,
  DesignationsPage,
} from '@/pages/access/access-taxonomy-page'
import { PermissionsPage } from '@/pages/access/permissions-page'
import { DestinationCategoriesPage } from '@/pages/destination/categories-page'
import { DestinationExplorePage } from '@/pages/destination/explore-page'
import { DestinationImportsPage } from '@/pages/destination/imports-page'
import { MyDestinationsPage } from '@/pages/destination/my-destinations-page'
import { DestinationOverviewPage } from '@/pages/destination/overview-page'
import { DestinationPlacesPage } from '@/pages/destination/places-page'
import { MediaPage } from '@/pages/media/media-page'
import { ProductInclusionExclusionFaqPage } from '@/pages/products/product-inclusion-exclusion-faq-page'
import { ProductItineraryPage } from '@/pages/products/product-itinerary-page'
import { ProductMediaPage } from '@/pages/products/product-media-page'
import { ProductPublishPage } from '@/pages/products/product-publish-page'
import { ProductPackagesPage } from '@/pages/products/product-packages-page'
import { ProductStepperPage } from '@/pages/products/product-stepper-page'
import { ProductViewPage } from '@/pages/products/product-view-page'
import { ProductsPage } from '@/pages/products/products-page'
import { ActivitiesPage } from '@/pages/supply/activities-page'
import { StaysPage } from '@/pages/supply/stays-page'
import { SupplyOptionsPage } from '@/pages/supply/supply-options-page'
import { TransportPage } from '@/pages/supply/transport-page'
import { UsersPage } from '@/pages/users/users-page'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route
            path="users"
            element={
              <RequirePermission permission="users.view">
                <UsersPage />
              </RequirePermission>
            }
          />
          <Route
            path="supply/stays"
            element={
              <RequirePermission permission="supply.stays">
                <StaysPage />
              </RequirePermission>
            }
          />
          <Route
            path="supply/transport"
            element={
              <RequirePermission permission="supply.transport">
                <TransportPage />
              </RequirePermission>
            }
          />
          <Route
            path="supply/activities"
            element={
              <RequirePermission permission="supply.activities">
                <ActivitiesPage />
              </RequirePermission>
            }
          />
          <Route
            path="supply/options"
            element={
              <RequirePermission permission="supply.options">
                <SupplyOptionsPage />
              </RequirePermission>
            }
          />
          <Route
            path="destination"
            element={
              <RequirePermission permission="destination.read">
                <DestinationOverviewPage />
              </RequirePermission>
            }
          />
          <Route
            path="destination/explore"
            element={
              <RequirePermission permission="destination.read">
                <DestinationExplorePage />
              </RequirePermission>
            }
          />
          <Route
            path="destination/places"
            element={
              <RequirePermission permission="destination.read">
                <DestinationPlacesPage />
              </RequirePermission>
            }
          />
          <Route
            path="destination/my-destinations"
            element={
              <RequirePermission permission="destination.read">
                <MyDestinationsPage />
              </RequirePermission>
            }
          />
          <Route
            path="destination/categories"
            element={
              <RequirePermission permission="destination.read">
                <DestinationCategoriesPage />
              </RequirePermission>
            }
          />
          <Route
            path="destination/imports"
            element={
              <RequirePermission permission="destination.import.manage">
                <DestinationImportsPage />
              </RequirePermission>
            }
          />
          <Route
            path="media"
            element={
              <RequirePermission permission="media.manage">
                <MediaPage />
              </RequirePermission>
            }
          />
          <Route
            path="products"
            element={
              <RequirePermission permission="product.manage">
                <ProductsPage />
              </RequirePermission>
            }
          />
          <Route
            path="products/new"
            element={
              <RequirePermission permission="product.manage">
                <ProductStepperPage />
              </RequirePermission>
            }
          />
          <Route
            path="products/:id/view"
            element={
              <RequirePermission permission="product.manage">
                <ProductViewPage />
              </RequirePermission>
            }
          />
          <Route
            path="products/:id/edit"
            element={
              <RequirePermission permission="product.manage">
                <ProductStepperPage />
              </RequirePermission>
            }
          />
          <Route
            path="products/:id/packages"
            element={
              <RequirePermission permission="product.manage">
                <ProductPackagesPage />
              </RequirePermission>
            }
          />
          <Route
            path="products/:id/itinerary"
            element={
              <RequirePermission permission="product.manage">
                <ProductItineraryPage />
              </RequirePermission>
            }
          />
          <Route
            path="products/:id/inclusion-exclusion-faq"
            element={
              <RequirePermission permission="product.manage">
                <ProductInclusionExclusionFaqPage />
              </RequirePermission>
            }
          />
          <Route
            path="products/:id/media"
            element={
              <RequirePermission permission="product.manage">
                <ProductMediaPage />
              </RequirePermission>
            }
          />
          <Route
            path="products/:id/publish"
            element={
              <RequirePermission permission="product.manage">
                <ProductPublishPage />
              </RequirePermission>
            }
          />
          <Route
            path="access/departments"
            element={
              <RequirePermission permission="access.departments">
                <DepartmentsPage />
              </RequirePermission>
            }
          />
          <Route
            path="access/designations"
            element={
              <RequirePermission permission="access.designations">
                <DesignationsPage />
              </RequirePermission>
            }
          />
          <Route
            path="access/permissions"
            element={
              <RequirePermission permission="access.permissions">
                <PermissionsPage />
              </RequirePermission>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  )
}
