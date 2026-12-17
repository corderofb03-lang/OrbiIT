export default function Header({ title, onMenu, role, onRoleChange }) {
  const today = new Intl.DateTimeFormat("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  return (
    <header className="topbar">
      <div className="topbar-heading">
        <button className="menu-button" type="button" onClick={onMenu} aria-label="Abrir navegación">
          ☰
        </button>
        <div>
          <p>ORBI IT / {title}</p>
          <h1>{title}</h1>
        </div>
      </div>
      <div className="topbar-actions">
        <div className="topbar-date">
          <span>{today}</span>
          <small>Entorno local</small>
        </div>
        <button className="icon-button" type="button" aria-label="Centro de alertas">⌁</button>
        <label className="role-switch" aria-label="Rol activo">
          <span>Rol</span>
          <select value={role} onChange={event => onRoleChange(event.target.value)}>
            <option>Administrador</option>
            <option>Supervisor</option>
            <option>Técnico</option>
            <option>Usuario solicitante</option>
          </select>
        </label>
      </div>
    </header>
  );
}
