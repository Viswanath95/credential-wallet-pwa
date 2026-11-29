import { useCallback, useEffect, type ReactNode } from "react";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { loadCredentials, selectCredentials, selectCredentialsError, selectCredentialsStatus } from "../store/credentialsSlice";
import { CredentialCard } from "./CredentialCard";
import { EmptyState, ErrorState, LoadingState } from "./StateViews";

export function CredentialDashboard() {
    const dispatch = useAppDispatch();
    const credentials = useAppSelector(selectCredentials);
    const status = useAppSelector(selectCredentialsStatus);
    const error = useAppSelector(selectCredentialsError);

    const load = useCallback(() => {
        dispatch(loadCredentials());
    }, [dispatch]);

    // Fetch once on first mount.
    useEffect(() => {
        if (status === 'idle') load();
    }, [status, load]);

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
            <h2 id="dashboard-title" className="dashboard__title">My credentials</h2>
            {content}
        </section>
    );
}