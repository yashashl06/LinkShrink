import { useCallback, useEffect, useRef, useState } from 'react';
import { checkHealth, fetchUrls, shortenUrl } from './api/urlApi.js';
import { copyToClipboard, validateClientUrl } from './utils/formatters.js';
import { Header } from './components/Header.jsx';
import { ShortenForm } from './components/ShortenForm.jsx';
import { ShortResultCard } from './components/ShortResultCard.jsx';
import { UrlHistory } from './components/UrlHistory.jsx';

export default function App() {
  const [healthStatus, setHealthStatus] = useState('checking');
  const [urlInput, setUrlInput] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [latestResult, setLatestResult] = useState(null);

  const [urls, setUrls] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [historyError, setHistoryError] = useState('');

  const [copiedKey, setCopiedKey] = useState(null);
  const copyTimerRef = useRef(null);

  const loadHealthAndHistory = useCallback(async () => {
    setIsLoadingHistory(true);
    setHistoryError('');

    const [healthOutcome, urlsOutcome] = await Promise.allSettled([
      checkHealth(),
      fetchUrls(),
    ]);

    if (healthOutcome.status === 'fulfilled') {
      setHealthStatus('online');
    } else {
      setHealthStatus('offline');
    }

    if (urlsOutcome.status === 'fulfilled') {
      setUrls(urlsOutcome.value);
      if (healthOutcome.status === 'rejected') {
        setHealthStatus('online');
      }
    } else {
      setHistoryError(urlsOutcome.reason?.message || 'Failed to load URL history.');
    }

    setIsLoadingHistory(false);
  }, []);

  useEffect(() => {
    loadHealthAndHistory();
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, [loadHealthAndHistory]);

  const handleUrlChange = (nextValue) => {
    setUrlInput(nextValue);
    if (formError) {
      setFormError('');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const validationError = validateClientUrl(urlInput);
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setFormError('');
    setIsSubmitting(true);

    try {
      const created = await shortenUrl(urlInput.trim());
      setLatestResult(created);
      setUrls((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
      setUrlInput('');
      setHealthStatus('online');
      setHistoryError('');
    } catch (error) {
      setFormError(error.message || 'Could not shorten URL. Please try again.');
      if (error.message?.includes('Unable to reach')) {
        setHealthStatus('offline');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = async (text, key) => {
    try {
      await copyToClipboard(text);
      setCopiedKey(key);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopiedKey(null);
      }, 2000);
    } catch {
      setFormError('Failed to copy to clipboard. Please copy the link manually.');
    }
  };

  return (
    <div className="app-shell">
      <div className="ambient-glow ambient-glow-purple" aria-hidden="true" />
      <div className="ambient-glow ambient-glow-blue" aria-hidden="true" />

      <div className="container">
        <Header healthStatus={healthStatus} />

        <main className="main-content">
          <ShortenForm
            urlInput={urlInput}
            onChangeUrl={handleUrlChange}
            onSubmit={handleSubmit}
            isSubmitting={isSubmitting}
            error={formError}
          />

          <ShortResultCard
            latestResult={latestResult}
            isCopied={copiedKey === 'latest'}
            onCopy={(shortUrl) => handleCopy(shortUrl, 'latest')}
          />

          <UrlHistory
            urls={urls}
            isLoading={isLoadingHistory}
            error={historyError}
            copiedId={copiedKey}
            onCopy={(shortUrl, id) => handleCopy(shortUrl, id)}
            onRefresh={loadHealthAndHistory}
          />
        </main>
      </div>
    </div>
  );
}
