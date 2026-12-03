import { Component } from 'react';

// Prevents a blank white screen during a demo if something unexpected breaks.
export default class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error('UI error:', error, info); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="crash">
        <h2>Something went wrong</h2>
        <p>Your chat is saved in this browser. Reload the page to continue, or start over if it keeps happening.</p>
        <div className="crash-actions">
          <button className="btn btn-primary" onClick={() => window.location.reload()}>Reload</button>
          <button className="btn btn-ghost" onClick={() => { localStorage.removeItem('resumeai.session.v2'); window.location.href = '/'; }}>Start over</button>
        </div>
      </div>
    );
  }
}
