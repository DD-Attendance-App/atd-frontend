import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve('src')
const files = [
  'pages/admin/OrganizationPage.tsx',
  'pages/admin/AttendancePage.tsx',
  'pages/admin/DashboardPage.tsx',
  'pages/admin/EmployeesPage.tsx',
  'pages/admin/ExpensesPage.tsx',
  'pages/admin/SettingsPage.tsx',
  'pages/admin/SalaryPage.tsx',
  'pages/admin/SalaryDetailPage.tsx',
  'pages/admin/RequestsPage.tsx',
  'pages/admin/LeaveBonusRulesPanel.tsx',
  'pages/admin/ExpenseDetailPage.tsx',
  'pages/admin/EmployeeDetailPage.tsx',
  'pages/admin/OnboardingPage.tsx',
  'layouts/AdminLayout.tsx',
  'components/HolidayMarkPrompt.tsx',
]

/** Pure function keys — safe in hooks and in mutation callbacks. */
const replacements = [
  [/queryKey:\s*\['warehouses'\]/g, "queryKey: tenantQueryKey(admin?.company_id, 'warehouses')"],
  [/queryKey:\s*\['team'\]/g, "queryKey: tenantQueryKey(admin?.company_id, 'team')"],
  [/queryKey:\s*\['attendance-settings'\]/g, "queryKey: tenantQueryKey(admin?.company_id, 'attendance-settings')"],
  [/queryKey:\s*\['leave-bonus-rules'\]/g, "queryKey: tenantQueryKey(admin?.company_id, 'leave-bonus-rules')"],
  [/queryKey:\s*\['employees',\s*activeWarehouseId\]/g, "queryKey: tenantQueryKey(admin?.company_id, 'employees', activeWarehouseId)"],
  [/queryKey:\s*\['employees',\s*activeWarehouseId,\s*'active'\]/g, "queryKey: tenantQueryKey(admin?.company_id, 'employees', activeWarehouseId, 'active')"],
  [/queryKey:\s*\['employees',\s*activeWarehouseId,\s*'inactive'\]/g, "queryKey: tenantQueryKey(admin?.company_id, 'employees', activeWarehouseId, 'inactive')"],
  [/queryKey:\s*\['attendance',\s*month,\s*year,\s*activeWarehouseId\]/g, "queryKey: tenantQueryKey(admin?.company_id, 'attendance', month, year, activeWarehouseId)"],
  [/queryKey:\s*\['dashboard',\s*activeWarehouseId\]/g, "queryKey: tenantQueryKey(admin?.company_id, 'dashboard', activeWarehouseId)"],
  [/queryKey:\s*\['admin-requests',\s*'pending',\s*activeWarehouseId\]/g, "queryKey: tenantQueryKey(admin?.company_id, 'admin-requests', 'pending', activeWarehouseId)"],
  [/queryKey:\s*\['admin-requests',\s*filter,\s*activeWarehouseId\]/g, "queryKey: tenantQueryKey(admin?.company_id, 'admin-requests', filter, activeWarehouseId)"],
  [/queryKey:\s*\['salary-list',\s*month,\s*year,\s*activeWarehouseId\]/g, "queryKey: tenantQueryKey(admin?.company_id, 'salary-list', month, year, activeWarehouseId)"],
  [/queryKey:\s*\['salary',\s*empId,\s*month,\s*year\]/g, "queryKey: tenantQueryKey(admin?.company_id, 'salary', empId, month, year)"],
  [/queryKey:\s*\['expenses',\s*query\]/g, "queryKey: tenantQueryKey(admin?.company_id, 'expenses', query)"],
  [/queryKey:\s*\['expense',\s*id\]/g, "queryKey: tenantQueryKey(admin?.company_id, 'expense', id)"],
  [/queryKey:\s*\['emp-history',\s*id,\s*year\]/g, "queryKey: tenantQueryKey(admin?.company_id, 'emp-history', id, year)"],
  [/invalidateQueries\(\{\s*queryKey:\s*\['team'\]\s*\}\)/g, "invalidateQueries({ queryKey: tenantQueryKey(admin?.company_id, 'team') })"],
  [/invalidateQueries\(\{\s*queryKey:\s*\['warehouses'\]\s*\}\)/g, "invalidateQueries({ queryKey: tenantQueryKey(admin?.company_id, 'warehouses') })"],
  [/invalidateQueries\(\{\s*queryKey:\s*\['emp-history',\s*id\]\s*\}\)/g, "invalidateQueries({ queryKey: tenantQueryKey(admin?.company_id, 'emp-history', id) })"],
  [/invalidateQueries\(\{\s*queryKey:\s*\['employees',\s*activeWarehouseId,\s*'inactive'\]\s*\}\)/g, "invalidateQueries({ queryKey: tenantQueryKey(admin?.company_id, 'employees', activeWarehouseId, 'inactive') })"],
]

for (const rel of files) {
  const fp = path.join(root, rel)
  let s = fs.readFileSync(fp, 'utf8')
  const importPath = rel.startsWith('layouts/') || rel.startsWith('components/')
    ? '../lib/tenant-query'
    : '../../lib/tenant-query'
  if (!s.includes("from '" + importPath + "'") && !s.includes('tenantQueryKey')) {
    const lines = s.split('\n')
    let lastImport = 0
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].startsWith('import ')) lastImport = i
    }
    lines.splice(lastImport + 1, 0, `import { tenantQueryKey } from '${importPath}'`)
    s = lines.join('\n')
  }
  // Ensure admin is destructured where only adminToken was used
  if (s.includes("tenantQueryKey(admin?.company_id") && /const \{ adminToken \} = useAuth\(\)/.test(s)) {
    s = s.replace(/const \{ adminToken \} = useAuth\(\)/g, 'const { admin, adminToken } = useAuth()')
  }
  if (s.includes("tenantQueryKey(admin?.company_id") && /const \{ adminToken, admin \} = useAuth\(\)/.test(s) === false) {
    // already handled
  }
  for (const [re, to] of replacements) s = s.replace(re, to)
  fs.writeFileSync(fp, s)
  console.log('updated', rel)
}
