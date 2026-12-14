import {
  AlertTriangle,
  Calendar,
  Check,
  Copy,
  ExternalLink,
  History,
  Link2Off,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { formatCreationDate } from '../utils/formatters.js';

export function UrlHistory({
  urls,
  isLoading,
  error,
  copiedId,
  onCopy,
  onRefresh,
}) {
  return (
    <section className="history-section" aria-label="Shortened URL history">
      <div className="history-header">
        <div className="history-title-group">
          <History size={20} className="history-icon" aria-hidden="true" />
          <h2>URL History</h2>
          <span className="history-count">{urls.length}</span>
        </div>

        <button
          type="button"
          className="refresh-btn"
          onClick={onRefresh}
          disabled={isLoading}
          title="Refresh URL history"
        >
          <RefreshCw size={15} className={isLoading ? 'spin' : ''} aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="history-error" role="alert">
          <div className="history-error-content">
            <AlertTriangle size={18} aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button type="button" className="retry-btn" onClick={onRefresh}>
            Retry
          </button>
        </div>
      )}

      {isLoading && urls.length === 0 ? (
        <div className="history-loading" role="status" aria-live="polite">
          <Loader2 size={24} className="spin" aria-hidden="true" />
          <span>Loading saved URLs...</span>
        </div>
      ) : urls.length === 0 ? (
        <div className="history-empty">
          <Link2Off size={28} className="empty-icon" aria-hidden="true" />
          <h3>No shortened links yet</h3>
          <p>Shorten your first URL above and it will appear here automatically.</p>
        </div>
      ) : (
        <div className="history-list">
          {urls.map((item) => {
            const isCopied = copiedId === item.id;
            return (
              <article key={item.id || item.code} className="history-item">
                <div className="history-item-urls">
                  <div className="history-short-row">
                    <a
                      href={item.shortUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="history-short-url"
                    >
                      <span>{item.shortUrl}</span>
                      <ExternalLink size={14} aria-hidden="true" />
                    </a>

                    <span className="history-date">
                      <Calendar size={13} aria-hidden="true" />
                      <span>{formatCreationDate(item.createdAt)}</span>
                    </span>
                  </div>

                  <a
                    href={item.originalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="history-original-url"
                    title={item.originalUrl}
                  >
                    {item.originalUrl}
                  </a>
                </div>

                <div className="history-item-actions">
                  <button
                    type="button"
                    className={`copy-btn copy-btn-sm ${isCopied ? 'copy-btn-copied' : ''}`}
                    onClick={() => onCopy(item.shortUrl, item.id)}
                    aria-label={`Copy short URL ${item.shortUrl}`}
                  >
                    {isCopied ? (
                      <>
                        <Check size={15} aria-hidden="true" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy size={15} aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
