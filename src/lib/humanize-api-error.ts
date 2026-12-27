/** Map raw API / database messages to user-safe copy. */
export function humanizeApiError(message: string): string {
  const m = message.trim()
  if (!m) return 'Something went wrong. Please try again.'
  if (/more than one company|company-specific link/i.test(m)) {
    return m
  }
  if (/P1-C07|lacks active membership/i.test(m)) {
    return 'Could not assign the site because company membership is missing. Confirm your company workspace and try again.'
  }
  if (/already registered|already.*exists|email is already/i.test(m)) {
    return 'This email is already registered. Use a different email or ask them to sign in.'
  }
  if (/duplicate key|unique constraint|23505/i.test(m)) {
    if (/user_profiles/i.test(m)) return 'Your account is already set up. Continuing…'
    if (/warehouses|warehouse.*code|uq_warehouses/i.test(m)) {
      return 'This site code is already in use. Please choose another code.'
    }
    return 'That value is already in use. Please try something else.'
  }
  if (/user_profiles_pkey/i.test(m)) return 'Your account is already set up. Continuing…'
  if (/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(m) && /P1-|denied|foreign/i.test(m)) {
    return 'You do not have permission to complete that action for this company or site.'
  }
  if (/violates|constraint|pkey|foreign key/i.test(m) && m.length > 120) {
    return 'We could not complete that action. Please try again.'
  }
  return m
}