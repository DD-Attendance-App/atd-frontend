import { getActiveCompanyId } from './api'
import { companyStorageKey } from './tenant-query'

export { companyStorageKey }

export function getActiveCompanyIdSafe() {
  return getActiveCompanyId()
}
