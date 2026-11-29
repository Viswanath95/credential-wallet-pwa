/** The three "non-happy-path" states the dashboard must show. */

export function LoadingState() {
    return(
        <div className="state" aria-busy="true">
            <p role="status" className="sr-only">
                Loading your credentials…
            </p>
            <ul className="grid" aria-hidden="true">
                {Array.from({ length: 3 }, (_, i) => (
                    <li key={i} className="card card--skeleton">
                        <span className="skeleton skeleton--sm" />
                        <span className="skeleton skeleton--lg" />
                        <span className="skeleton" />
                        <span className="skeleton" />
                        <span className="skeleton skeleton--block" />
                    </li>
                ))}
            </ul>
        </div>
    );
}

export function ErrorState({ message, onRetry } : { message: string; onRetry: () => void }) {
    return(
        <div className="state state--message state--error" role="alert">
            <svg className="state__icon" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2" />
                <path d="M12 7v6M12 16.5v.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <h2 className="state__title">
                We couldnt load your credentials
            </h2>
            <p className="state__text">{message}</p>
            <button type="button" className="btn" onClick={onRetry}>
                Try again
            </button>
        </div>
    );
}

export function EmptyState({ onRefresh }: { onRefresh: () => void }) {
    return(
        <div className="state state--message">
            <svg className="state__icon" viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3" y="6" width="18" height="13" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
                <path d="M3 10h18M7 15h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <h2 className="state__title">No credentials yet</h2>
            <p className="state__text">
                When an issuer adds a credential to your wallet, it will show up here.
            </p>
            <button type="button" className="btn btn--ghost" onClick={onRefresh}>
                Refresh
            </button>
        </div>
    );
}