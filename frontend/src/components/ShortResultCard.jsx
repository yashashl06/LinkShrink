import { Check, Copy, ExternalLink } from 'lucide-react';

export function ShortResultCard({ latestResult, isCopied, onCopy }) {
  if (!latestResult) {
    return null;
  }

  return (
    <section className="result-card" aria-label="Generated short URL">
      <div className="result-header">
        <span className="result-badge">Short URL Ready</span>
        <span className="result-code">Code: {latestResult.code}</span>
      </div>

      <div className="result-main">
        <a
          href={latestResult.shortUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="result-short-link"
        >
          <span>{latestResult.shortUrl}</span>
          <ExternalLink size={16} aria-hidden="true" />
        </a>

        <button
          type="button"
          className={`copy-btn ${isCopied ? 'copy-btn-copied' : ''}`}
          onClick={() => onCopy(latestResult.shortUrl, latestResult.id)}
        >
          {isCopied ? (
            <>
              <Check size={16} aria-hidden="true" />
              <span>Copied!</span>
            </>
          ) : (
            <>
              <Copy size={16} aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      <p className="result-original" title={latestResult.originalUrl}>
        <span className="result-original-label">Destination:</span> {latestResult.originalUrl}
      </p>
    </section>
  );
}
