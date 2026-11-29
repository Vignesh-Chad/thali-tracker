import { Component } from 'react';
import { createStorage } from '../storage/db.js';
import { exportData, backupFileName } from '../storage/backup.js';

/**
 * If anything in the UI crashes, show what happened and offer a backup download,
 * so your data is never stuck behind a blank screen. Uses its own storage handle,
 * so it works even if the app's state is what broke.
 */
export default class ErrorBoundary extends Component {
  state = { error: null, saved: false };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Thali Tracker crashed:', error, info?.componentStack);
  }

  download = async () => {
    try {
      const backup = await exportData(createStorage());
      const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = backupFileName();
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      this.setState({ saved: true });
    } catch (e) {
      alert(`Could not export: ${e.message}`);
    }
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="app-main">
        <section className="card form" role="alert">
          <h1>Something went wrong</h1>
          <p>The app hit an error and stopped. Your data is still saved in this browser.</p>
          <pre className="crash">{String(this.state.error?.message ?? this.state.error)}</pre>
          <div className="form-actions start">
            <button type="button" className="btn btn-primary" onClick={this.download}>
              Download backup
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => window.location.reload()}>
              Reload
            </button>
          </div>
          {this.state.saved && <p className="form-ok">Backup downloaded.</p>}
        </section>
      </main>
    );
  }
}
