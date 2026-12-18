/** True only for obvious employee codes — never for arbitrary email local parts while typing. */
export function isAutofillEmployeeCodeInEmailField(value: string): boolean {
  const t = value.trim()
  if (!t || t.includes('@')) return false
  return /^EMP\d+/i.test(t)
}