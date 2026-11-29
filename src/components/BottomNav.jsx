import { t } from '../lib/i18n.js';
import Icon from './Icon.jsx';

const TABS = [
  { key: 'today', icon: 'plate' },
  { key: 'history', icon: 'calendar' },
  { key: 'library', icon: 'book' },
  { key: 'settings', icon: 'sliders' },
];

export default function BottomNav({ tab, onChange }) {
  return (
    <nav className="bottom-nav" aria-label="Main">
      {TABS.map(({ key, icon }) => (
        <button
          key={key}
          type="button"
          className="nav-btn"
          aria-current={tab === key ? 'page' : undefined}
          onClick={() => onChange(key)}
        >
          <Icon name={icon} />
          <span>{t(key)}</span>
        </button>
      ))}
    </nav>
  );
}
