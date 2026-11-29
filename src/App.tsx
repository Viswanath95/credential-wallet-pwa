import { CredentialDashboard } from './components/CredentialDashboard';

const SCENARIOS = [
  { label: 'Normal', href: '/' },
  { label: 'Empty', href: '/?scenario=empty' },
  { label: 'Error', href: '/?scenario=error' },
  { label: 'Slow', href: '/?scenario=slow' },
];

export default function App() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="topbar">
        <div className="topbar__inner">
          <div className="brand">
            <svg viewBox="0 0 32 32" className="brand__mark" aria-hidden="true">
              <rect width="32" height="32" rx="8" fill="currentColor" />
              <path d="M9 12h14v10a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2z" fill="none" stroke="#fff" strokeWidth="2" />
              <path d="M12 12V10a4 4 0 0 1 8 0v2" fill="none" stroke="#fff" strokeWidth="2" />
            </svg>
            <h1 className="brand__name">Sandbox Wallet</h1>
          </div>
          <p className="topbar__user">
            Signed in as <strong>Viswa</strong> <span className="tag">Test user</span>
          </p>
        </div>
      </header>

      <main id="main" className="container">
        <CredentialDashboard />
      </main>

      <footer className="container footer">
        <nav aria-label="Mock API scenarios">
          <span>Demo the mock API:</span>
          <ul>
            {SCENARIOS.map((s) => (
              <li key={s.label}>
                <a href={s.href}>{s.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <p>All identity data on this page is fake and for UIDAI Sandbox testing only.</p>
      </footer>
    </>
  );
}
