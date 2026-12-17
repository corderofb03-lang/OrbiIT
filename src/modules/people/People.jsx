import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import SearchBar from "../../components/SearchBar";
import { storage } from "../../services/storage";

const ROLES = ["Administrador", "Supervisor", "Técnico", "Usuario solicitante"];
const STATUSES = ["Activo", "Inactivo"];
const EMPTY_PERSON = { name: "", lastName: "", email: "", department: "", position: "", phone: "", joinedAt: "", role: "Usuario solicitante", status: "Activo" };

function createId() {
  return `person-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`}`;
}
function fullName(person) { return [person.name, person.lastName].filter(Boolean).join(" ").trim(); }
function formatDate(value) {
  if (!value) return "Sin registrar";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Sin registrar" : new Intl.DateTimeFormat("es-AR", { dateStyle: "short" }).format(date);
}

export default function People() {
  const [people, setPeople] = useState(() => storage.getPeople());
  const [assets] = useState(() => storage.getAssets());
  const [tickets] = useState(() => storage.getTickets());
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("Todos");
  const [statusFilter, setStatusFilter] = useState("Todos");
  const [formOpen, setFormOpen] = useState(false);
  const [detailPerson, setDetailPerson] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_PERSON);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const refresh = () => setPeople(storage.getPeople());
    window.addEventListener("storage", refresh);
    window.addEventListener("orbi-data-change", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("orbi-data-change", refresh);
    };
  }, []);
  useEffect(() => {
    if (!message) return undefined;
    const timeout = window.setTimeout(() => setMessage(""), 3200);
    return () => window.clearTimeout(timeout);
  }, [message]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return people.filter(person => {
      const haystack = [fullName(person), person.email, person.department, person.position, person.role, person.status].join(" ").toLowerCase();
      return (!query || haystack.includes(query))
        && (roleFilter === "Todos" || person.role === roleFilter)
        && (statusFilter === "Todos" || person.status === statusFilter);
    });
  }, [people, search, roleFilter, statusFilter]);

  const counts = useMemo(() => ({
    total: people.length,
    active: people.filter(person => person.status === "Activo").length,
    technical: people.filter(person => ["Administrador", "Supervisor", "Técnico"].includes(person.role)).length,
  }), [people]);

  function openCreate() { setEditingId(null); setForm(EMPTY_PERSON); setFormOpen(true); }
  function openEdit(person) { setEditingId(person.id); setForm({ ...EMPTY_PERSON, ...person }); setFormOpen(true); }

  function submit(event) {
    event.preventDefault();
    const name = form.name.trim();
    const lastName = form.lastName.trim();
    const email = form.email.trim().toLowerCase();
    if (!name || !lastName || !email) {
      setMessage("Completá nombre, apellido y correo electrónico.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setMessage("Ingresá un correo electrónico válido.");
      return;
    }
    if (people.some(person => person.email?.toLowerCase() === email && person.id !== editingId)) {
      setMessage("Ya existe una persona con ese correo electrónico.");
      return;
    }
    let next;
    if (editingId) {
      next = people.map(person => person.id === editingId ? { ...person, ...form, name, lastName, email } : person);
      setMessage("Usuario actualizado correctamente.");
    } else {
      next = [{ ...form, id: createId(), name, lastName, email }, ...people];
      setMessage("Usuario registrado correctamente.");
    }
    storage.setPeople(next);
    setPeople(next);
    setFormOpen(false);
  }

  function removePerson(person) {
    if (!window.confirm(`¿Eliminar a ${fullName(person)}?`)) return;
    const next = people.filter(candidate => candidate.id !== person.id);
    storage.setPeople(next);
    setPeople(next);
    if (detailPerson?.id === person.id) setDetailPerson(null);
    setMessage("Usuario eliminado.");
  }

  function clearFilters() { setSearch(""); setRoleFilter("Todos"); setStatusFilter("Todos"); }

  return (
    <div className="people-module">
      <section className="module-heading">
        <div><p className="eyebrow">DIRECTORIO Y ACCESOS</p><h2>IT People</h2></div>
        <button type="button" className="primary-button" onClick={openCreate}>＋ Nuevo usuario</button>
      </section>
      {message && <div className="toast" role="status">{message}</div>}
      <section className="desk-metrics">
        <article><span>Usuarios totales</span><strong>{counts.total}</strong></article>
        <article><span>Usuarios activos</span><strong>{counts.active}</strong></article>
        <article><span>Personal técnico</span><strong>{counts.technical}</strong></article>
        <article><span>Solicitantes</span><strong>{people.filter(person => person.role === "Usuario solicitante").length}</strong></article>
      </section>
      <section className="desk-toolbar panel">
        <SearchBar value={search} onChange={setSearch} placeholder="Buscar por nombre, correo o departamento" />
        <div className="desk-filters">
          <select value={roleFilter} onChange={event => setRoleFilter(event.target.value)} aria-label="Filtrar por rol"><option>Todos</option>{ROLES.map(role => <option key={role}>{role}</option>)}</select>
          <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)} aria-label="Filtrar por estado"><option>Todos</option>{STATUSES.map(status => <option key={status}>{status}</option>)}</select>
          <button type="button" className="secondary-button" onClick={clearFilters}>Limpiar</button>
        </div>
      </section>
      <section className="assets-table panel">
        {filtered.length === 0
          ? <div className="desk-empty"><span>♙</span><h3>No hay usuarios para mostrar</h3><p>Agregá una persona o ajustá los filtros.</p></div>
          : <div className="table-wrap"><table><thead><tr><th>Nombre</th><th>Correo</th><th>Departamento</th><th>Cargo</th><th>Rol</th><th>Estado</th><th></th></tr></thead><tbody>
            {filtered.map(person => <tr key={person.id}>
              <td><button type="button" className="table-link" onClick={() => setDetailPerson(person)}>{fullName(person)}</button></td>
              <td>{person.email}</td><td>{person.department || "Sin departamento"}</td><td>{person.position || "Sin cargo"}</td>
              <td><span className="role-badge">{person.role}</span></td>
              <td><span className={`asset-status ${person.status === "Activo" ? "status-disponible" : "status-dado-de-baja"}`}>{person.status}</span></td>
              <td className="table-actions"><button type="button" className="icon-action" onClick={() => openEdit(person)} aria-label={`Editar ${fullName(person)}`}>✎</button><button type="button" className="icon-action danger-action" onClick={() => removePerson(person)} aria-label={`Eliminar ${fullName(person)}`}>⌫</button></td>
            </tr>)}
          </tbody></table></div>}
      </section>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editingId ? "Editar usuario" : "Nuevo usuario"} subtitle="IT PEOPLE" size="modal-wide">
        <form className="asset-form" onSubmit={submit}>
          {[
            ["name", "Nombre", "Ej. Ana", true],
            ["lastName", "Apellido", "Ej. Pérez", true],
            ["email", "Correo electrónico", "ana@empresa.com", true],
            ["department", "Departamento", "Ej. Contabilidad"],
            ["position", "Cargo", "Ej. Analista"],
            ["phone", "Teléfono", "Ej. 11 1234 5678"],
            ["joinedAt", "Fecha de alta", "", false, "date"],
          ].map(([field, label, placeholder, required, type]) => (
            <label key={field}>{label}<input type={type || (field === "email" ? "email" : "text")} value={form[field]} onChange={event => setForm(current => ({ ...current, [field]: event.target.value }))} placeholder={placeholder} required={required} /></label>
          ))}
          <label>Rol<select value={form.role} onChange={event => setForm(current => ({ ...current, role: event.target.value }))}>{ROLES.map(role => <option key={role}>{role}</option>)}</select></label>
          <label>Estado<select value={form.status} onChange={event => setForm(current => ({ ...current, status: event.target.value }))}>{STATUSES.map(status => <option key={status}>{status}</option>)}</select></label>
          <div className="modal-actions form-wide"><button type="button" className="secondary-button" onClick={() => setFormOpen(false)}>Cancelar</button><button type="submit" className="primary-button">{editingId ? "Guardar cambios" : "Registrar usuario"}</button></div>
        </form>
      </Modal>

      <Modal open={Boolean(detailPerson)} onClose={() => setDetailPerson(null)} title={detailPerson ? fullName(detailPerson) : "Ficha"} subtitle="FICHA DE USUARIO" size="modal-wide">
        {detailPerson && (() => {
          const assignedAssets = assets.filter(asset => asset.user === fullName(detailPerson));
          const personTickets = tickets.filter(ticket => ticket.requesterId === detailPerson.id || ticket.user === fullName(detailPerson));
          return <div className="asset-detail">
            <div className="detail-grid asset-detail-grid">
              <article><span>Correo</span><strong>{detailPerson.email}</strong></article><article><span>Departamento</span><strong>{detailPerson.department || "Sin departamento"}</strong></article>
              <article><span>Cargo</span><strong>{detailPerson.position || "Sin cargo"}</strong></article><article><span>Teléfono</span><strong>{detailPerson.phone || "Sin teléfono"}</strong></article>
              <article><span>Fecha de alta</span><strong>{formatDate(detailPerson.joinedAt)}</strong></article><article><span>Rol</span><strong>{detailPerson.role}</strong></article>
              <article><span>Estado</span><strong>{detailPerson.status}</strong></article>
            </div>
            <div className="asset-section"><h3>Equipos asociados</h3>{assignedAssets.length ? assignedAssets.map(asset => <article className="association-row" key={asset.id}><strong>{asset.tag} · {asset.model}</strong><span>{asset.status}</span><small>{asset.location || "Sin ubicación"}</small></article>) : <p className="muted">No tiene equipos asociados.</p>}</div>
            <div className="asset-section"><h3>Tickets asociados</h3>{personTickets.length ? personTickets.map(ticket => <article className="association-row" key={ticket.id}><strong>{ticket.title}</strong><span>{ticket.status}</span><small>{ticket.category}</small></article>) : <p className="muted">No tiene tickets asociados.</p>}</div>
          </div>;
        })()}
      </Modal>
    </div>
  );
}
