import { Link, Outlet } from 'react-router';

export function SiteShell() {
  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="top">
        <div className="wrap nav">
          <Link className="brand" to="/" aria-label="Goso Play home">Goso Play</Link>
          <nav aria-label="Main navigation">
            <Link to="/">Home</Link>
            <Link to="/download">Download</Link>
            <Link to="/whats-new">What's new</Link>
            <Link to="/learn">Learn</Link>
            <Link to="/library">Music &amp; videos</Link>
          </nav>
          <Link className="btn sm" to="/download">Download</Link>
        </div>
      </header>
      <Outlet />
      <footer>
        <div className="wrap">
          <span>© {new Date().getFullYear()} Goso Play</span>
          <Link to="/privacy">Privacy policy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/delete-account">Delete your account</Link>
          <Link to="/support">Support</Link>
        </div>
      </footer>
    </>
  );
}
