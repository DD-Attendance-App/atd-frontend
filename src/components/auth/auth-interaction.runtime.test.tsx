import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AdminEmailLoginForm } from './AdminEmailLoginForm'
import { EmployeeLoginForm } from './EmployeeLoginForm'

describe('auth form interactions', () => {
  it('allows typing and paste in admin email and password fields', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(
      <AdminEmailLoginForm
        busy={false}
        serverError=""
        onSubmit={onSubmit}
        useGateButton
      />,
    )

    const email = screen.getByLabelText(/email address/i)
    const password = screen.getByLabelText(/^password$/i)

    await user.type(email, 'gurjar')
    expect((email as HTMLInputElement).value).toBe('gurjar')
    await user.type(email, '@company.com')
    expect((email as HTMLInputElement).value).toBe('gurjar@company.com')

    await user.click(password)
    await user.keyboard('secret-pass')
    expect((password as HTMLInputElement).value).toBe('secret-pass')

    await user.click(screen.getByRole('button', { name: /sign in/i }))
    expect(onSubmit).toHaveBeenCalledWith('gurjar@company.com', 'secret-pass')
  })

  it('submits employee code and PIN with styled gate fields', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    const { container } = render(
      <div className="auth-gate__form-panel">
        <EmployeeLoginForm busy={false} error="" onSubmit={onSubmit} />
      </div>,
    )

    expect(container.querySelector('.auth-field__control')).toBeTruthy()

    await user.type(screen.getByLabelText(/employee code/i), 'EMP001')
    await user.type(screen.getByLabelText(/^pin$/i), '1234')
    await user.click(screen.getByRole('button', { name: /^login$/i }))
    expect(onSubmit).toHaveBeenCalledWith('EMP001', '1234')
  })

  it('toggles password visibility on admin form', async () => {
    const user = userEvent.setup()
    render(
      <AdminEmailLoginForm busy={false} serverError="" onSubmit={vi.fn()} />,
    )
    const password = screen.getByLabelText(/^password$/i)
    await user.type(password, 'x')
    expect(password.getAttribute('type')).toBe('password')
    await user.click(screen.getByRole('button', { name: /show password/i }))
    expect(password.getAttribute('type')).toBe('text')
  })
})