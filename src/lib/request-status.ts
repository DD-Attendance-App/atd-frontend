// The stored decision is still available in the query cache. A status alone
// cannot confirm attendance on approvals written by older versions.
export function displayRequests<T extends { status: string; attendance_verified?: boolean }>(data: { requests: T[] }) {
  return {
    requests: data.requests.map(row => row.status === 'approved' && row.attendance_verified !== true
      ? { ...row, status: 'Attendance unverified' }
      : row),
  }
}
