import { Link2 } from 'lucide-react';

export function Header({ healthStatus }) {
  const statusConfig = {
    checking: {
      label: 'Connecting to API...',
      className: 'status-checking',
    },
    online: {
      label: 'Backend Online',
      className: 'status-online',
    },
    offline: {
      label: 'Backend Offline',
      className: 'status-offline',
    },
  }[healthStatus] || {
    label: 'Backend Offline',
    className: 'status-offline',
  };

  return (
    <header className="site-header">
      <div className="brand">
        <div className="brand-icon" aria-hidden="true">
          <Link2 size={22} strokeWidth={2.3} />
        </div>
        <div>
          <span className="brand-name">LinkShrink</span>
          <span className="brand-tag">Universal URL Shortener</span>
        </div>
      </div>

      <div className={`status-pill ${statusConfig.className}`} role="status" aria-live="polite">
        <span className="status-dot" aria-hidden="true" />
        <span>{statusConfig.label}</span>
      </div>
    </header>
  );
}
