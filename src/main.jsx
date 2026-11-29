import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { StoreProvider } from './state/store.jsx';
import App from './App.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import './styles.css';

// Ask the browser not to clear this app's data when space runs low.
// (Installed home-screen apps usually get this automatically.)
try {
  navigator.storage?.persist?.().catch(() => {});
} catch {
  /* not supported: nothing to do */
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <StoreProvider>
        <App />
      </StoreProvider>
    </ErrorBoundary>
  </StrictMode>,
);
