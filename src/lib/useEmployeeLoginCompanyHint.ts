import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { persistEmployeeCompanyHint } from './employee-company-hint'

/** Reads `?company=` / `?company_id=` on login and persists AUTH-01 kiosk hint. */
export function useEmployeeLoginCompanyHint() {
  const [params] = useSearchParams()
  const [hint, setHint] = useState<string | null>(() => persistEmployeeCompanyHint(params))

  useEffect(() => {
    setHint(persistEmployeeCompanyHint(params))
  }, [params])

  return hint
}