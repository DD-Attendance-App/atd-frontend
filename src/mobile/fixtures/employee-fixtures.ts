export const EMP_SELF = {
  name: 'Farhan',
  code: 'EMP001',
  warehouse: 'Head Office (HQ)',
  todayStatus: 'Present',
  todayCode: 'P',
  monthPresent: 18,
  monthTotal: 22,
  salaryOutstanding: 0,
  salaryPaidPct: 100,
  pendingRequests: 1,
}

export const EMP_ATT_HISTORY = [
  { date: '19 Dec', status: 'P', label: 'Present' },
  { date: '18 Dec', status: 'P', label: 'Present' },
  { date: '17 Dec', status: 'L', label: 'Leave' },
  { date: '16 Dec', status: 'A', label: 'Absent' },
]

export const EMP_REQUESTS = [
  { type: 'Leave', range: '22–24 Dec', status: 'pending' },
  { type: 'Correction', range: '10 Dec', status: 'approved' },
]