import { Component } from 'react';
import { ServerCrash } from 'lucide-react';

/**
 * Application-level React error boundary.
 * Catches unexpected render errors in the component tree so a single bad payload
 * can never leave a completely blank white screen, and offers a clean recovery path.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('[SmartSpend ErrorBoundary] Unexpected UI error:', error, info);
  }

  handleReset = () => {
    this.setState({ error: null });
  };

  render() {
    if (this.state.error) {
      return (
        <div className="app-shell" style={{ display: 'block', padding: '48px 20px' }}>
          <div className="card server-error-card" role="alert">
            <div className="server-error-icon">
              <ServerCrash size={36} />
            </div>
            <h2>Something went wrong displaying your expenses</h2>
            <p className="server-error-detail">
              {this.state.error.message || 'An unexpected display error occurred.'}
            </p>
            <div className="server-error-hint">
              Your saved expenses on the server are safe. Reload the page or return to the dashboard.
            </div>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-secondary" onClick={this.handleReset}>
                Try Again
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => window.location.reload()}
              >
                Reload Application
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
