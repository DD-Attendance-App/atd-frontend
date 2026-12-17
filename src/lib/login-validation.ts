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