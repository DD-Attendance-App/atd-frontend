export type LoginFieldErrors = {
  email?: string
  password?: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateAdminEmailLogin(email: string, password: string): LoginFieldErrors {
  const errors: LoginFieldErrors = {}
  const trimmed = email.trim()
  if (!trimmed) errors.email = 'Enter your email address'
  else if (!EMAIL_RE.test(trimmed)) errors.email = 'Enter a valid email address'
  if (!password) errors.password = 'Enter your password'
  return errors
}

export function firstLoginFieldError(errors: LoginFieldErrors): keyof LoginFieldErrors | null {
  if (errors.email) return 'email'
  if (errors.password) return 'password'
  return null
}

/** Mirrors backend login: 1–32 chars, no email-shaped values. */
export function validateEmployeeCode(code: string): string | undefined {
  const trimmed = code.trim()
  if (!trimmed) return 'Enter your employee code'
  if (trimmed.length > 32) return 'Employee code is too long'
  if (trimmed.includes('@')) return 'Employee code cannot be an email address'
  if (/\s/.test(trimmed)) return 'Remove spaces from the employee code'
  return undefined
}

export function sanitizeEmployeePinDigits(raw: string): string {
  return String(raw ?? '').replace(/\D/g, '').slice(0, 6)
}

export function validateEmployeePin(pin: string): string | undefined {
  const digits = sanitizeEmployeePinDigits(pin)
  if (!digits) return 'Enter your PIN'
  if (!/^\d{4,6}$/.test(digits)) return 'PIN must be 4–6 digits'
  return undefined
}