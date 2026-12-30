/** Map raw API / database messages to user-safe copy. */
export function humanizeApiError(message: string): string {
  const m = message.trim()
  if (!m) return 'Something went wrong. Please try again.'
  if (
    /cannot reach the api|failed to fetch|network error/i.test(m)
    || /check internet.*cors|https certificate/i.test(m)
  ) {
    return 'We could not reach Attivro right now. The service may be waking up — wait a moment and try again, or check your internet connection.'
  }
  if (/you appear to be offline|^offline$/i.test(m)) {
    return 'You appear to be offline. Check your internet connection and try again.'
  }
  if (/connection timed out|did not respond in time|taking longer than expected/i.test(m)) {
    return 'Attivro is taking longer than usual to respond. The server may still be starting — please try again in a moment.'
  }
  if (/could not reach the server|could not connect/i.test(m)) {
    return 'We could not connect to Attivro. Please wait a moment and try again.'
  }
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