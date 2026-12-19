export const PLATFORM_KPIS = {
  companies: 124,
  active: 118,
  suspended: 6,
  users: 2840,
}

export const PLATFORM_COMPANIES = [
  { name: 'Acme Logistics Pvt Ltd', status: 'active', users: 84, plan: 'Business' },
  { name: 'Northern Warehousing Co', status: 'active', users: 42, plan: 'Starter' },
  { name: 'Demo Attivro Tenant', status: 'suspended', users: 6, plan: 'Trial' },
]

export const PLATFORM_USERS = [
  { email: 'owner@acme.example', role: 'Company owner', enabled: true },
  { email: 'platform.ops@attivro.example', role: 'Platform admin', enabled: true },
  { email: 'disabled@demo.example', role: 'Company admin', enabled: false },
]

export const AUDIT_EVENTS = [
  { action: 'company.suspended', actor: 'platform.ops@attivro.example', at: '19 Dec · 09:12' },
  { action: 'user.login', actor: 'owner@acme.example', at: '19 Dec · 08:40' },
]