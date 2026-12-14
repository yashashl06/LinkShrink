import { AlertCircle, Globe, Loader2, Sparkles, X } from 'lucide-react';

export function ShortenForm({ urlInput, onChangeUrl, onSubmit, isSubmitting, error }) {
  const handleClear = () => {
    onChangeUrl('');
  };

  return (
    <section className="hero-card" aria-label="URL shortener form">
      <div className="hero-copy">
        <div className="eyebrow">Fast • Persistent • HTTP &amp; HTTPS</div>
        <h1>
          Shrink long links into{' '}
          <span className="gradient-text">clean, shareable URLs</span>
        </h1>
        <p className="hero-subtitle">
          Paste any valid HTTP or HTTPS web address below to generate an instant short link
          backed by persistent local storage.
        </p>
      </div>

      <form className="shorten-form" onSubmit={onSubmit} noValidate>
        <div className={`input-wrapper ${error ? 'input-wrapper-error' : ''}`}>
          <Globe className="input-icon" size={20} aria-hidden="true" />
          <input
            id="url-input"
            type="url"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            className="url-input"
            placeholder="https://example.com/articles/build-modern-web-apps"
            value={urlInput}
            onChange={(event) => onChangeUrl(event.target.value)}
            disabled={isSubmitting}
            aria-label="Enter long URL"
            aria-invalid={Boolean(error)}
          />
          {urlInput && !isSubmitting && (
            <button
              type="button"
              className="clear-btn"
              onClick={handleClear}
              aria-label="Clear URL input"
              title="Clear input"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <button type="submit" className="shorten-btn" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="spin" size={18} aria-hidden="true" />
              <span>Shortening...</span>
            </>
          ) : (
            <>
              <Sparkles size={18} aria-hidden="true" />
              <span>Shorten URL</span>
            </>
          )}
        </button>
      </form>

      {error && (
        <div className="error-banner" role="alert">
          <AlertCircle size={18} className="error-icon" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
    </section>
  );
}
