import { useState } from 'react';
import BottomNav from './components/BottomNav.jsx';
import TodayView from './views/TodayView.jsx';
import HistoryView from './views/HistoryView.jsx';
import { useStore } from './state/store.jsx';
import LibraryView from './views/LibraryView.jsx';
import SettingsView from './views/SettingsView.jsx';

export default function App() {
  const [tab, setTab] = useState('today');
  const { setDate } = useStore();
  return (
    <div className="app">
      <main className="app-main">
        {tab === 'today' && <TodayView />}
        {tab === 'history' && (
          <HistoryView
            onOpenDay={(d) => {
              setDate(d);
              setTab('today');
            }}
          />
        )}
        {tab === 'library' && <LibraryView />}
        {tab === 'settings' && <SettingsView />}
      </main>
      <BottomNav tab={tab} onChange={setTab} />
    </div>
  );
}
