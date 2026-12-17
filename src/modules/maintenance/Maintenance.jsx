import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import SearchBar from "../../components/SearchBar";
import { storage } from "../../services/storage";

const PRIORITIES = ["Baja", "Media", "Alta", "Crítica"];
const STATUSES = ["Programada", "En curso", "Completada", "Cancelada"];
const EMPTY_TASK = { title: "", assetId: "", responsible: "", date: "", priority: "Media", status: "Programada", cost: "", observations: "" };

function createId() { return `maintenance-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`}`; }
function formatDate(value) {
  if (!value) return "Sin fecha";
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime()) ? "Sin fecha" : new Intl.DateTimeFormat("es-AR", { dateStyle: "short" }).format(date);
}

export default function Maintenance() {
  const [tasks, setTasks] = useState(() => storage.getMaintenance());
  const [assets] = useState(() => storage.getAssets());
  const [people] = useState(() => storage.getPeople());
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Todos");
  const [priorityFilter, setPriorityFilter] = useState("Todas");
  const [formOpen, setFormOpen] = useState(false);
  const [detailTask, setDetailTask] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_TASK);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const refresh = () => setTasks(storage.getMaintenance());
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

  const technicians = useMemo(() => people
    .filter(person => ["Administrador", "Supervisor", "Técnico"].includes(person.role))
    .map(person => [person.name, person.lastName].filter(Boolean).join(" ").trim())
    .filter(Boolean), [people]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...tasks].filter(task => {
      const asset = assets.find(candidate => candidate.id === task.assetId);
      const haystack = [task.title, task.responsible, task.observations, task.status, task.priority, asset?.tag, asset?.model].join(" ").toLowerCase();
      return (!query || haystack.includes(query))
        && (statusFilter === "Todos" || task.status === statusFilter)
        && (priorityFilter === "Todas" || task.priority === priorityFilter);
    }).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  }, [tasks, assets, search, statusFilter, priorityFilter]);

  const counts = useMemo(() => ({
    total: tasks.length,
    scheduled: tasks.filter(task => task.status === "Programada").length,
    inProgress: tasks.filter(task => task.status === "En curso").length,
    completed: tasks.filter(task => task.status === "Completada").length,
  }), [tasks]);

  function openCreate() { setEditingId(null); setForm(EMPTY_TASK); setFormOpen(true); }
  function openEdit(task) { setEditingId(task.id); setForm({ ...EMPTY_TASK, ...task }); setFormOpen(true); }

  function submit(event) {
    event.preventDefault();
    if (!form.title.trim() || !form.assetId || !form.responsible.trim() || !form.date) {
      setMessage("Completá título, equipo, responsable y fecha.");
      return;
    }
    let next;
    if (editingId) {
      next = tasks.map(task => task.id === editingId ? { ...task, ...form, title: form.title.trim(), responsible: form.responsible.trim(), cost: Number(form.cost || 0) } : task);
      setMessage("Tarea de mantenimiento actualizada.");
    } else {
      next = [{ ...form, id: createId(), title: form.title.trim(), responsible: form.responsible.trim(), cost: Number(form.cost || 0), createdAt: new Date().toISOString() }, ...tasks];
      setMessage("Mantenimiento programado correctamente.");
    }
    storage.setMaintenance(next);
    setTasks(next);
    setFormOpen(false);
  }

  function removeTask(task) {
    if (!window.confirm(`¿Eliminar la tarea "${task.title}"?`)) return;
    const next = tasks.filter(candidate => candidate.id !== task.id);
    storage.setMaintenance(next);
    setTasks(next);
    if (detailTask?.id === task.id) setDetailTask(null);
    setMessage("Tarea eliminada.");
  }

  function changeStatus(task, status) {
    const next = tasks.map(candidate => candidate.id === task.id ? { ...candidate, status } : candidate);
    storage.setMaintenance(next);
    setTasks(next);
    if (status === "Completada" && task.assetId) {
      const repair = {
        id: createId(),
        date: task.date,
        description: task.observations || task.title,
        responsible: task.responsible,
        cost: String(task.cost || ""),
      };
      const savedAssets = storage.getAssets().map(asset => asset.id === task.assetId
        ? { ...asset, status: "Disponible", repairs: [...(asset.repairs || []), repair] }
        : asset);
      storage.setAssets(savedAssets);
    }
    setDetailTask(next.find(candidate => candidate.id === task.id) || null);
  }

  function clearFilters() { setSearch(""); setStatusFilter("Todos"); setPriorityFilter("Todas"); }

  return (
    <div className="maintenance-module">
      <section className="module-heading">
        <div><p className="eyebrow">PREVENTIVO Y REPARACIONES</p><h2>IT Maintenance</h2></div>
        <button type="button" className="primary-button" onClick={openCreate}>＋ Programar mantenimiento</button>
      </section>
      {message && <div className="toast" role="status">{message}</div>}
      <section className="desk-metrics">
        <article><span>Tareas totales</span><strong>{counts.total}</strong></article>
        <article><span>Programadas</span><strong>{counts.scheduled}</strong></article>
        <article><span>En curso</span><strong>{counts.inProgress}</strong></article>
        <article><span>Completadas</span><strong>{counts.completed}</strong></article>
      </section>
      <section className="desk-toolbar panel">
        <SearchBar value={search} onChange={setSearch} placeholder="Buscar tarea, responsable o activo" />
        <div className="desk-filters">
          <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)} aria-label="Filtrar por estado"><option>Todos</option>{STATUSES.map(status => <option key={status}>{status}</option>)}</select>
          <select value={priorityFilter} onChange={event => setPriorityFilter(event.target.value)} aria-label="Filtrar por prioridad"><option>Todas</option>{PRIORITIES.map(priority => <option key={priority}>{priority}</option>)}</select>
          <button type="button" className="secondary-button" onClick={clearFilters}>Limpiar</button>
        </div>
      </section>
      <section className="assets-table panel">
        {filtered.length === 0
          ? <div className="desk-empty"><span>⚙</span><h3>No hay tareas para mostrar</h3><p>Programá un mantenimiento o ajustá los filtros.</p></div>
          : <div className="table-wrap"><table><thead><tr><th>Tarea</th><th>Activo</th><th>Responsable</th><th>Fecha</th><th>Prioridad</th><th>Estado</th><th>Costo</th><th></th></tr></thead><tbody>
            {filtered.map(task => {
              const asset = assets.find(candidate => candidate.id === task.assetId);
              return <tr key={task.id}>
                <td><button type="button" className="table-link" onClick={() => setDetailTask(task)}>{task.title}</button></td>
                <td>{asset ? `${asset.tag} · ${asset.model || ""}` : "Sin activo"}</td><td>{task.responsible}</td><td>{formatDate(task.date)}</td>
                <td><span className={`priority-label priority-${task.priority.toLowerCase()}`}>{task.priority}</span></td>
                <td><span className={`maintenance-status maintenance-${task.status.toLowerCase().replaceAll(" ", "-")}`}>{task.status}</span></td>
                <td>{Number(task.cost || 0) ? `$${Number(task.cost).toLocaleString("es-AR")}` : "—"}</td>
                <td className="table-actions"><button type="button" className="icon-action" onClick={() => openEdit(task)} aria-label={`Editar ${task.title}`}>✎</button><button type="button" className="icon-action danger-action" onClick={() => removeTask(task)} aria-label={`Eliminar ${task.title}`}>⌫</button></td>
              </tr>;
            })}
          </tbody></table></div>}
      </section>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editingId ? "Editar mantenimiento" : "Programar mantenimiento"} subtitle="IT MAINTENANCE" size="modal-wide">
        <form className="asset-form" onSubmit={submit}>
          <label className="form-wide">Título<input value={form.title} onChange={event => setForm(current => ({ ...current, title: event.target.value }))} placeholder="Ej. Limpieza preventiva" required /></label>
          <label>Equipo asociado<select value={form.assetId} onChange={event => setForm(current => ({ ...current, assetId: event.target.value }))}><option value="">Seleccionar activo</option>{assets.map(asset => <option key={asset.id} value={asset.id}>{asset.tag} · {asset.model || asset.type}</option>)}</select></label>
          <label>Responsable{technicians.length
            ? <select value={form.responsible} onChange={event => setForm(current => ({ ...current, responsible: event.target.value }))}><option value="">Seleccionar técnico</option>{technicians.map(name => <option key={name}>{name}</option>)}</select>
            : <input value={form.responsible} onChange={event => setForm(current => ({ ...current, responsible: event.target.value }))} placeholder="Nombre del responsable" required />}</label>
          <label>Fecha<input type="date" value={form.date} onChange={event => setForm(current => ({ ...current, date: event.target.value }))} required /></label>
          <label>Prioridad<select value={form.priority} onChange={event => setForm(current => ({ ...current, priority: event.target.value }))}>{PRIORITIES.map(priority => <option key={priority}>{priority}</option>)}</select></label>
          <label>Estado<select value={form.status} onChange={event => setForm(current => ({ ...current, status: event.target.value }))}>{STATUSES.map(status => <option key={status}>{status}</option>)}</select></label>
          <label>Costo<input type="number" min="0" step="0.01" value={form.cost} onChange={event => setForm(current => ({ ...current, cost: event.target.value }))} placeholder="0.00" /></label>
          <label className="form-wide">Observaciones<textarea rows={4} value={form.observations} onChange={event => setForm(current => ({ ...current, observations: event.target.value }))} placeholder="Detalles, trabajos realizados o indicaciones" /></label>
          <div className="modal-actions form-wide"><button type="button" className="secondary-button" onClick={() => setFormOpen(false)}>Cancelar</button><button type="submit" className="primary-button">{editingId ? "Guardar cambios" : "Programar"}</button></div>
        </form>
      </Modal>

      <Modal open={Boolean(detailTask)} onClose={() => setDetailTask(null)} title={detailTask?.title || "Detalle"} subtitle="DETALLE DE MANTENIMIENTO" size="modal-wide">
        {detailTask && (() => {
          const asset = assets.find(candidate => candidate.id === detailTask.assetId);
          return <div className="asset-detail">
            <div className="detail-grid asset-detail-grid">
              <article><span>Activo</span><strong>{asset ? `${asset.tag} · ${asset.model || ""}` : "Sin activo"}</strong></article>
              <article><span>Responsable</span><strong>{detailTask.responsible}</strong></article>
              <article><span>Fecha</span><strong>{formatDate(detailTask.date)}</strong></article>
              <article><span>Costo</span><strong>{Number(detailTask.cost || 0) ? `$${Number(detailTask.cost).toLocaleString("es-AR")}` : "Sin registrar"}</strong></article>
            </div>
            <div className="detail-description"><span>Observaciones</span><p>{detailTask.observations || "Sin observaciones."}</p></div>
            <div className="detail-controls maintenance-detail-controls"><label>Estado<select value={detailTask.status} onChange={event => changeStatus(detailTask, event.target.value)}>{STATUSES.map(status => <option key={status}>{status}</option>)}</select></label></div>
          </div>;
        })()}
      </Modal>
    </div>
  );
}
