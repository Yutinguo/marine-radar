import { Component, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    console.error('[ErrorBoundary] React crash:', error.message)
    console.error('[ErrorBoundary] Stack:', info.componentStack)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100vh',
          background: '#0a1628',
          color: '#e8edf2',
          fontFamily: 'sans-serif',
          padding: 40,
        }}>
          <div style={{ fontSize: 48, marginBottom: 20 }}>💥</div>
          <h2 style={{ color: '#ff4757', marginBottom: 12 }}>页面渲染出错</h2>
          <pre style={{
            background: '#132438',
            padding: '16px 24px',
            borderRadius: 8,
            color: '#ff6b6b',
            maxWidth: 700,
            overflow: 'auto',
            fontSize: 13,
            lineHeight: 1.5,
            border: '1px solid #1e3a55',
          }}>
            {this.state.error?.message || 'Unknown error'}
          </pre>
          <button
            onClick={() => {
              this.setState({ hasError: false, error: null })
              window.location.reload()
            }}
            style={{
              marginTop: 20,
              padding: '10px 24px',
              background: '#4da6ff',
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              cursor: 'pointer',
              fontSize: 14,
            }}
          >
            🔄 重新加载
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
