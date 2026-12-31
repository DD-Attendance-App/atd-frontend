import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { lazy, type ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppRouter } from './components/AppRouter'
import { RouteSuspense } from './components/RouteSuspense'
import { AuthProvider } from './auth/AuthContext'
import { TenantCacheBridge } from './auth/TenantCacheBridge'
import { CompanySelectionGate } from './auth/CompanySelectionGate'
import { OnboardingGate } from './auth/OnboardingGate'
import { RequireAdmin, RequireEmployee } from './auth/RequireAuth'
import { RequirePlatformAdmin } from './auth/RequirePlatformAdmin'
import { ThemeProvider } from './lib/theme'
import { AdminLayout } from './layouts/AdminLayout'
import { EmployeeLayout } from './layouts/EmployeeLayout'
import { PlatformLayout } from './layouts/PlatformLayout'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { AuthCallbackPage } from './pages/auth/AuthCallbackPage'
import { CheckEmailPage } from './pages/auth/CheckEmailPage'
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage'
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage'
import { useMobileShellScroll } from './hooks/useMobileShellScroll'
import { UiPreviewPage } from './pages/dev/UiPreviewPage'
const MobilePrototypeGallery = lazy(() =>
  import('./mobile/pages/MobilePrototypeGallery').then(m => ({ default: m.MobilePrototypeGallery })),
)
const MobilePreviewStandalone = lazy(() =>
  import('./mobile/pages/MobilePreviewStandalone').then(m => ({ default: m.MobilePreviewStandalone })),
)
import { AppUpdateHost } from './components/updates/AppUpdateHost'

import { androidUi } from './lib/android-ui'
import { AttendanceMobileContent } from './mobile/app/admin/AttendanceMobileContent'
import { DashboardMobileContent } from './mobile/app/admin/DashboardMobileContent'
import { EmployeesMobileContent } from './mobile/app/admin/EmployeesMobileContent'
import { SalaryMobileContent } from './mobile/app/admin/SalaryMobileContent'
import { OnboardingPage } from './pages/admin/OnboardingPage'
const DashboardPage = lazy(() => import('./pages/admin/DashboardPage').then(m => ({ default: m.DashboardPage })))
const AttendancePage = lazy(() => import('./pages/admin/AttendancePage').then(m => ({ default: m.AttendancePage })))
const SalaryPage = lazy(() => import('./pages/admin/SalaryPage').then(m => ({ default: m.SalaryPage })))
const SalaryDetailPage = lazy(() => import('./pages/admin/SalaryDetailPage').then(m => ({ default: m.SalaryDetailPage })))
const EmployeesPage = lazy(() => import('./pages/admin/EmployeesPage').then(m => ({ default: m.EmployeesPage })))
const EmployeeDetailPage = lazy(() => import('./pages/admin/EmployeeDetailPage').then(m => ({ default: m.EmployeeDetailPage })))
const RequestsPage = lazy(() => import('./pages/admin/RequestsPage').then(m => ({ default: m.RequestsPage })))
const SettingsPage = lazy(() => import('./pages/admin/SettingsPage').then(m => ({ default: m.SettingsPage })))
const AdminSettingsHubPage = lazy(() => import('./pages/admin/settings/SettingsHubPage').then(m => ({ default: m.AdminSettingsHubPage })))
const LeaveBonusSettingsPage = lazy(() => import('./pages/admin/settings/LeaveBonusSettingsPage').then(m => ({ default: m.LeaveBonusSettingsPage })))
const AttendanceAutomationPage = lazy(() => import('./pages/admin/settings/AttendanceAutomationPage').then(m => ({ default: m.AttendanceAutomationPage })))
const WorkforceSettingsPage = lazy(() => import('./pages/admin/settings/WorkforceSettingsPage').then(m => ({ default: m.WorkforceSettingsPage })))
const CompanyBrandingPage = lazy(() => import('./pages/admin/settings/CompanyBrandingPage').then(m => ({ default: m.CompanyBrandingPage })))
const AuditLogPage = lazy(() => import('./pages/admin/settings/AuditLogPage').then(m => ({ default: m.AuditLogPage })))
const AdminAboutAndUpdatesPage = lazy(() => import('./pages/admin/settings/AboutAndUpdatesPage').then(m => ({ default: m.AdminAboutAndUpdatesPage })))
const AdminProfilePage = lazy(() => import('./pages/admin/settings/ProfilePage').then(m => ({ default: m.AdminProfilePage })))
const ReportsPage = lazy(() => import('./pages/admin/ReportsPage').then(m => ({ default: m.ReportsPage })))
const AppearancePage = lazy(() => import('./pages/admin/AppearancePage').then(m => ({ default: m.AppearancePage })))
const OrganizationPage = lazy(() => import('./pages/admin/OrganizationPage').then(m => ({ default: m.OrganizationPage })))
const WorkspaceSelectPage = lazy(() => import('./pages/admin/WorkspaceSelectPage').then(m => ({ default: m.WorkspaceSelectPage })))
const ExpensesPage = lazy(() => import('./pages/admin/ExpensesPage').then(m => ({ default: m.ExpensesPage })))
const ExpenseDetailPage = lazy(() => import('./pages/admin/ExpenseDetailPage').then(m => ({ default: m.ExpenseDetailPage })))
const EmployeeHomePage = lazy(() => import('./pages/employee/HomePage').then(m => ({ default: m.EmployeeHomePage })))
const EmployeeAttendancePage = lazy(() => import('./pages/employee/AttendancePage').then(m => ({ default: m.EmployeeAttendancePage })))
const EmployeeSalaryPage = lazy(() => import('./pages/employee/SalaryPage').then(m => ({ default: m.EmployeeSalaryPage })))
const EmployeeRequestsPage = lazy(() => import('./pages/employee/RequestsPage').then(m => ({ default: m.EmployeeRequestsPage })))
const EmployeeExpensesPage = lazy(() => import('./pages/employee/ExpensesPage').then(m => ({ default: m.EmployeeExpensesPage })))
const EmployeeSettingsPage = lazy(() => import('./pages/employee/SettingsPage').then(m => ({ default: m.EmployeeSettingsPage })))
const EmployeeProfilePage = lazy(() => import('./pages/employee/settings/EmployeeProfilePage').then(m => ({ default: m.EmployeeProfilePage })))
const EmployeeAppearancePage = lazy(() => import('./pages/employee/settings/EmployeeAppearancePage').then(m => ({ default: m.EmployeeAppearancePage })))
const EmployeeAboutPage = lazy(() => import('./pages/employee/settings/EmployeeAboutPage').then(m => ({ default: m.EmployeeAboutPage })))
const PlaceholderPage = lazy(() => import('./pages/PlaceholderPage').then(m => ({ default: m.PlaceholderPage })))
const DownloadAppPage = lazy(() => import('./pages/DownloadAppPage').then(m => ({ default: m.DownloadAppPage })))
const PlatformDashboardPage = lazy(() => import('./pages/platform/PlatformDashboardPage').then(m => ({ default: m.PlatformDashboardPage })))
const PlatformCompaniesPage = lazy(() => import('./pages/platform/PlatformCompaniesPage').then(m => ({ default: m.PlatformCompaniesPage })))
const PlatformUsersPage = lazy(() => import('./pages/platform/PlatformUsersPage').then(m => ({ default: m.PlatformUsersPage })))
const PlatformPlansPage = lazy(() => import('./pages/platform/PlatformPlansPage').then(m => ({ default: m.PlatformPlansPage })))
const PlatformPermissionsPage = lazy(() => import('./pages/platform/PlatformPermissionsPage').then(m => ({ default: m.PlatformPermissionsPage })))
const PlatformAuditPage = lazy(() => import('./pages/platform/PlatformAuditPage').then(m => ({ default: m.PlatformAuditPage })))
const PlatformSettingsPage = lazy(() => import('./pages/platform/PlatformSettingsPage').then(m => ({ default: m.PlatformSettingsPage })))
const PlatformAboutPage = lazy(() => import('./pages/platform/PlatformAboutPage').then(m => ({ default: m.PlatformAboutPage })))
const AdminNotificationsSettingsPage = lazy(() =>
  import('./pages/settings/NotificationsSettingsPage').then(m => ({ default: m.AdminNotificationsSettingsPage })),
)
const EmployeeNotificationsSettingsPage = lazy(() =>
  import('./pages/settings/NotificationsSettingsPage').then(m => ({ default: m.EmployeeNotificationsSettingsPage })),
)
const PlatformNotificationsSettingsPage = lazy(() =>
  import('./pages/settings/NotificationsSettingsPage').then(m => ({ default: m.PlatformNotificationsSettingsPage })),
)

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      retry: 1,
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
    },
  },
})


function L({ children }: { children: ReactNode }) {
  return <RouteSuspense>{children}</RouteSuspense>
}

export default function App() {
  useMobileShellScroll()
  const androidTabs = import.meta.env.MODE === 'mobile' && androidUi()
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <TenantCacheBridge>
          <AppRouter>
            <AppUpdateHost />
            <Routes>
              <Route path="/" element={<LoginPage />} />
              <Route path="/login" element={<Navigate to="/" replace />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/auth/callback" element={<AuthCallbackPage />} />
              <Route path="/auth/check-email" element={<CheckEmailPage />} />
              <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
              <Route path="/download" element={<L><DownloadAppPage /></L>} />
              <Route path="/app" element={<Navigate to="/download" replace />} />
              {import.meta.env.DEV && <Route path="/dev/ui-preview" element={<UiPreviewPage />} />}
              {import.meta.env.DEV && (
                <Route path="/dev/mobile-prototypes" element={<L><MobilePrototypeGallery /></L>} />
              )}
              {import.meta.env.DEV && (
                <Route path="/dev/mobile-preview" element={<L><MobilePreviewStandalone /></L>} />
              )}

              <Route element={<RequirePlatformAdmin />}>
                <Route path="/platform" element={<PlatformLayout />}>
                  <Route index element={<L><PlatformDashboardPage /></L>} />
                  <Route path="companies" element={<L><PlatformCompaniesPage /></L>} />
                  <Route path="users" element={<L><PlatformUsersPage /></L>} />
                  <Route path="plans" element={<L><PlatformPlansPage /></L>} />
                  <Route path="permissions" element={<L><PlatformPermissionsPage /></L>} />
                  <Route path="audit" element={<L><PlatformAuditPage /></L>} />
                  <Route path="appearance" element={<L><AppearancePage /></L>} />
                  <Route path="settings" element={<L><PlatformSettingsPage /></L>} />
                  <Route path="settings/about" element={<L><PlatformAboutPage /></L>} />
                  <Route path="settings/notifications" element={<L><PlatformNotificationsSettingsPage /></L>} />
                </Route>
              </Route>

              <Route element={<RequireAdmin />}>
                <Route path="/admin/workspaces" element={<L><WorkspaceSelectPage /></L>} />
                <Route path="/admin" element={<AdminLayout />}>
                  <Route element={<CompanySelectionGate />}>
                  <Route element={<OnboardingGate />}>
                    <Route path="onboarding" element={<OnboardingPage />} />
                    <Route index element={androidTabs ? <DashboardMobileContent /> : <L><DashboardPage /></L>} />
                    <Route path="attendance" element={androidTabs ? <AttendanceMobileContent /> : <L><AttendancePage /></L>} />
                    <Route path="salary" element={androidTabs ? <SalaryMobileContent /> : <L><SalaryPage /></L>} />
                    <Route path="salary/:empId" element={<L><SalaryDetailPage /></L>} />
                    <Route path="employees" element={androidTabs ? <EmployeesMobileContent /> : <L><EmployeesPage /></L>} />
                    <Route path="employees/:id" element={<L><EmployeeDetailPage /></L>} />
                    <Route path="expenses" element={<L><ExpensesPage /></L>} />
                    <Route path="expenses/:id" element={<L><ExpenseDetailPage /></L>} />
                    <Route path="requests" element={<L><RequestsPage /></L>} />
                    <Route path="reports" element={<L><ReportsPage /></L>} />
                    <Route path="organization" element={<L><OrganizationPage /></L>} />
                    <Route path="appearance" element={<L><AppearancePage /></L>} />
                    <Route path="settings" element={<L><AdminSettingsHubPage /></L>} />
                    <Route path="settings/attendance" element={<L><SettingsPage /></L>} />
                    <Route path="settings/automation" element={<L><AttendanceAutomationPage /></L>} />
                    <Route path="settings/workforce" element={<L><WorkforceSettingsPage /></L>} />
                    <Route path="settings/leave-bonus" element={<L><LeaveBonusSettingsPage /></L>} />
                    <Route path="settings/company-branding" element={<L><CompanyBrandingPage /></L>} />
                    <Route path="settings/audit" element={<L><AuditLogPage /></L>} />
                    <Route path="settings/about" element={<L><AdminAboutAndUpdatesPage /></L>} />
                    <Route path="settings/updates" element={<Navigate to="/admin/settings/about" replace />} />
                    <Route path="settings/profile" element={<L><AdminProfilePage /></L>} />
                    <Route path="settings/notifications" element={<L><AdminNotificationsSettingsPage /></L>} />
                  </Route>
                  </Route>
                </Route>
              </Route>

              <Route element={<RequireEmployee />}>
                <Route path="/employee" element={<EmployeeLayout />}>
                  <Route index element={<L><EmployeeHomePage /></L>} />
                  <Route path="attendance" element={<L><EmployeeAttendancePage /></L>} />
                  <Route path="salary" element={<L><EmployeeSalaryPage /></L>} />
                  <Route path="expenses" element={<L><EmployeeExpensesPage /></L>} />
                  <Route path="requests" element={<L><EmployeeRequestsPage /></L>} />
                  <Route path="settings" element={<L><EmployeeSettingsPage /></L>} />
                  <Route path="settings/profile" element={<L><EmployeeProfilePage /></L>} />
                  <Route path="settings/updates" element={<Navigate to="/employee/settings/about" replace />} />
                  <Route path="settings/appearance" element={<L><EmployeeAppearancePage /></L>} />
                  <Route path="settings/about" element={<L><EmployeeAboutPage /></L>} />
                  <Route path="settings/notifications" element={<L><EmployeeNotificationsSettingsPage /></L>} />
                </Route>
              </Route>

              <Route path="*" element={<L><PlaceholderPage title="Not found" /></L>} />
            </Routes>
          </AppRouter>
          </TenantCacheBridge>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  )
}
