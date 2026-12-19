import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = {
  children: ReactNode
  /** Shown in the recovery UI; defaults to route. */
  label?: string
}

type State = {
  error: Error | null
}

/**
 * Catches render/lifecycle errors inside a native mobile route so the shell
 * stays visible and the failure is not an unexplained blank WebView.
 */
export class MobileRouteErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[MobileRouteErrorBoundary]', this.props.label ?? 'route', error, info.componentStack)
  }

  private reset = () => {
    this.setState({ error: null })
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children

    return (
      <div className="m3-empty" role="alert" style={{ margin: 16, textAlign: 'left' }}>
        <p style={{ fontWeight: 800, marginBottom: 8 }}>This screen failed to load</p>
        <p className="m3-field-hint m3-field-hint--error" style={{ marginBottom: 12, whiteSpace: 'pre-wrap' }}>
          {error.message || 'Unexpected render error'}
        </p>
        <button type="button" className="m3-btn m3-btn--primary" onClick={this.reset}>
          Try again
        </button>
      </div>
    )
  }
}
