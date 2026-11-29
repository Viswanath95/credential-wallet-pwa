import { useCallback, useEffect, type ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  loadCredentials,
  selectCachedAt,
  selectCredentials,
  selectCredentialsError,
  selectCredentialsStatus,
  selectDataSource,
} from '../store/credentialsSlice';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { CredentialCard } from './CredentialCard';
import { EmptyState, ErrorState, LoadingState } from './StateViews';

const timeFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export function CredentialDashboard() {
  const dispatch = useAppDispatch();
  const credentials = useAppSelector(selectCredentials);
  const status = useAppSelector(selectCredentialsStatus);
  const error = useAppSelector(selectCredentialsError);
  const source = useAppSelector(selectDataSource);
  const cachedAt = useAppSelector(selectCachedAt);
  const isOnline = useOnlineStatus();

  const load = useCallback(() => {
    dispatch(loadCredentials());
  }, [dispatch]);

  // Fetch once on first mount.
  useEffect(() => {
    if (status === 'idle') load();
  }, [status, load]);

  // When the connection comes back after serving cached data, refresh automatically.
  useEffect(() => {
    if (isOnline && source === 'cache') load();
  }, [isOnline, source, load]);

  let content: ReactNode;
  if (status === 'idle' || status === 'loading') {
    content = <LoadingState />;
  } else if (status === 'failed') {
    content = <ErrorState message={error ?? 'Unknown error.'} onRetry={load} />;
  } else if (credentials.length === 0) {
    content = <EmptyState onRefresh={load} />;
  } else {
    content = (
      <ul className="grid" aria-label="Your credentials">
        {credentials.map((c) => (
          <li key={c.id}>
            <CredentialCard credential={c} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section className="dashboard" aria-labelledby="dashboard-title">
      <div className="dashboard__head">
        <div>
          <h2 id="dashboard-title" className="dashboard__title">
            My credentials
          </h2>
          {status === 'succeeded' && credentials.length > 0 && (
            <p className="dashboard__count">
              {credentials.length} credential{credentials.length === 1 ? '' : 's'}
            </p>
          )}
        </div>
      </div>

      {!isOnline && (
        <p className="banner banner--offline" role="status">
          Youre offline. Showing the last saved copy of your wallet where available.
        </p>
      )}
      {status === 'succeeded' && source === 'cache' && (
        <p className="banner banner--cache">
          Showing saved data
          {cachedAt ? <> from <time dateTime={cachedAt}>{timeFormat.format(new Date(cachedAt))}</time></> : null}.
        </p>
      )}

      {content}
    </section>
  );
}
