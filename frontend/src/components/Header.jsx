import ThemeToggle from './ThemeToggle.jsx';

function Header({ theme, onToggleTheme, onOpenHistory }) {
  return (
    <header className="app-header">
      <div className="app-header__inner">
        <h1 className="app-header__title">AI Security Incident Analyzer</h1>
        <nav className="app-header__actions">
          <button type="button" className="btn btn--ghost" onClick={onOpenHistory}>
            Analiz Geçmişi
          </button>
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </nav>
      </div>
    </header>
  );
}

export default Header;
