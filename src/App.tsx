import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppRouter } from './components/AppRouter'
import { AuthProvider } from './auth/AuthContext'
import { RequireAdmin, RequireEmployee } from './auth/RequireAuth'
import { ThemeProvider } from './lib/theme'
import { AdminLayout } from './layouts/AdminLayout'
import { EmployeeLayout } from './layouts/EmployeeLayout'
import { LoginPage } from './pages/LoginPage'
import { DashboardPage } from './pages/admin/DashboardPage'
import { AttendancePage } from './pages/admin/AttendancePage'
import { SalaryPage } from './pages/admin/SalaryPage'
import { SalaryDetailPage } from './pages/admin/SalaryDetailPage'
import { EmployeesPage } from './pages/admin/EmployeesPage'
import { EmployeeDetailPage } from './pages/admin/EmployeeDetailPage'
import { RequestsPage } from './pages/admin/RequestsPage'
import { SettingsPage } from './pages/admin/SettingsPage'
import { ReportsPage } from './pages/admin/ReportsPage'
import { AppearancePage } from './pages/admin/AppearancePage'
import { OrganizationPage } from './pages/admin/OrganizationPage'
import { ExpensesPage } from './pages/admin/ExpensesPage'
import { ExpenseDetailPage } from './pages/admin/ExpenseDetailPage'
import { EmployeeHomePage } from './pages/employee/HomePage'
import { EmployeeAttendancePage } from './pages/employee/AttendancePage'
import { EmployeeSalaryPage } from './pages/employee/SalaryPage'
import { EmployeeRequestsPage } from './pages/employee/RequestsPage'
import { EmployeeExpensesPage } from './pages/employee/ExpensesPage'
import { PlaceholderPage } from './pages/PlaceholderPage'
import { DownloadAppPage } from './pages/DownloadAppPage'
import { useMobileShellScroll } from './hooks/useMobileShellScroll'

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

export default function App() {
  useMobileShellScroll()
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <AppRouter>
            <Routes>
              <Route path="/" element={<LoginPage />} />
              <Route path="/login" element={<Navigate to="/" replace />} />
              <Route path="/download" element={<DownloadAppPage />} />
              <Route path="/app" element={<Navigate to="/download" replace />} />

              <Route element={<RequireAdmin />}>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<DashboardPage />} />
                  <Route path="attendance" element={<AttendancePage />} />
                  <Route path="salary" element={<SalaryPage />} />
                  <Route path="salary/:empId" element={<SalaryDetailPage />} />
                  <Route path="employees" element={<EmployeesPage />} />
                  <Route path="employees/:id" element={<EmployeeDetailPage />} />
                  <Route path="expenses" element={<ExpensesPage />} />
                  <Route path="expenses/:id" element={<ExpenseDetailPage />} />
                  <Route path="requests" element={<RequestsPage />} />
                  <Route path="reports" element={<ReportsPage />} />
                  <Route path="organization" element={<OrganizationPage />} />
                  <Route path="appearance" element={<AppearancePage />} />
                  <Route path="settings" element={<SettingsPage />} />
                </Route>
              </Route>

              <Route element={<RequireEmployee />}>
                <Route path="/employee" element={<EmployeeLayout />}>
                  <Route index element={<EmployeeHomePage />} />
                  <Route path="attendance" element={<EmployeeAttendancePage />} />
                  <Route path="salary" element={<EmployeeSalaryPage />} />
                  <Route path="expenses" element={<EmployeeExpensesPage />} />
                  <Route path="requests" element={<EmployeeRequestsPage />} />
                </Route>
              </Route>

              <Route path="*" element={<PlaceholderPage title="Not found" />} />
            </Routes>
          </AppRouter>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  )
}
