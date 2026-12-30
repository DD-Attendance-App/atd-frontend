const CATEGORY_LABELS: Record<string, string> = {
  attendance: 'Attendance',
  payroll: 'Payroll',
  employee: 'Employees',
  company_settings: 'Company settings',
  bulk_import: 'Bulk import',
  salary_payment: 'Salary payments',
}

const ACTION_LABELS: Record<string, string> = {
  create: 'Created',
  update: 'Updated',
  delete: 'Removed',
  archive: 'Archived',
  restore: 'Restored',
  finalize: 'Finalized payroll',
  reopen: 'Reopened payroll',
  import: 'Imported',
  bulk_mark: 'Bulk attendance mark',
  payment: 'Recorded payment',
}

export function auditCategoryLabel(category: string) {
  return CATEGORY_LABELS[category] ?? category.replace(/_/g, ' ')
}

export function auditActionLabel(action: string) {
  return ACTION_LABELS[action] ?? action.replace(/_/g, ' ')
}

export function auditSummary(entry: {
  category: string
  action: string
  old_values?: Record<string, unknown> | null
  new_values?: Record<string, unknown> | null
}) {
  const verb = auditActionLabel(entry.action)
  const area = auditCategoryLabel(entry.category)
  const detail =
    entry.new_values?.name ?? entry.new_values?.code ?? entry.new_values?.label
    ?? entry.old_values?.name ?? entry.old_values?.code
  return detail ? `${verb} — ${area}: ${String(detail)}` : `${verb} — ${area}`
}