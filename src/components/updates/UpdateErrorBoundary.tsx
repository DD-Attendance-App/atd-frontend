import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { failed: boolean }

/** Isolates update UI failures so attendance and auth keep running. */
export class UpdateErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Attivro updates]', error, info.componentStack)
  }

  render() {
    if (this.state.failed) return null
    return this.props.children
  }
}