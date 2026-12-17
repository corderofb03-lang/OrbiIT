const icons = {
  dashboard: "⌂",
  desk: "◫",
  assets: "▦",
  monitor: "◉",
  people: "♙",
  maintenance: "⚙",
  reports: "▥",
  settings: "⚙",
};

export default function Sidebar({ modules, activeModule, open, onNavigate }) {
  return (
    <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
      <button className="brand" type="button" onClick={() => onNavigate("dashboard")}>
        <span className="brand-mark">O</span>
        <span>
          <strong>ORBI IT</strong>
          <small>Technology Hub</small>
        </span>
      </button>

      <nav className="sidebar-nav" aria-label="Navegación principal">
        <p className="nav-section">GESTIÓN</p>
        {modules.map(module => (
          <button
            key={module.id}
            type="button"
            className={activeModule === module.id ? "nav-item active" : "nav-item"}
            onClick={() => onNavigate(module.id)}
            aria-current={activeModule === module.id ? "page" : undefined}
          >
            <span className="nav-icon" aria-hidden="true">{icons[module.id]}</span>
            <span>{module.label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-status">
        <span className="status-dot" />
        <div>
          <strong>Sistema operativo</strong>
          <small>Modo demostración local</small>
        </div>
      </div>
    </aside>
  );
}
