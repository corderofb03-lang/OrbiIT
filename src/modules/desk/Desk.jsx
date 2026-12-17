import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import SearchBar from "../../components/SearchBar";
import { storage } from "../../services/storage";

const EMPTY_TICKET = {
  title: "",
  description: "",
  requesterId: "",
  user: "",
  technician: "",
  assetId: "",
  category: "Hardware",
  priority: "Media",
  status: "Abierto",
};

const STATUS_OPTIONS = ["Abierto", "Asignado", "En proceso", "Pendiente", "Resuelto"];
const CATEGORY_OPTIONS = ["Hardware", "Software", "Redes", "Accesos", "Otros"];
const PRIORITY_OPTIONS = ["Baja", "Media", "Alta", "Crítica"];

function createId(prefix) {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`}`;
}

function formatDate(value) {
  if (!value) return "Sin fecha";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Sin fecha"
    : new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" }).format(date);
}

function resolutionTime(ticket) {
  if (!ticket.resolvedAt) return ticket.status === "Resuelto" ? "Pendiente de registrar" : "Sin resolver";
  const start = new Date(ticket.createdAt).getTime();
  const end = new Date(ticket.resolvedAt).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return "No disponible";
  const minutes = Math.round((end - start) / 60000);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  return remaining ? `${hours} h ${remaining} min` : `${hours} h`;
}

function personName(person) {
  return [person.name, person.lastName].filter(Boolean).join(" ").trim()
    || person.name
    || person.email
    || "";
}

export default function Desk() {
  const [tickets, setTickets] = useState(() => storage.getTickets());
  const [assets] = useState(() => storage.getAssets());
  const [people] = useState(() => storage.getPeople());
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Todos");
  const [priorityFilter, setPriorityFilter] = useState("Todas");
  const [categoryFilter, setCategoryFilter] = useState("Todas");
  const [technicianFilter, setTechnicianFilter] = useState("Todos");
  const [modalOpen, setModalOpen] = useState(false);
  const [detailTicket, setDetailTicket] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_TICKET);
  const [comment, setComment] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const refresh = () => setTickets(storage.getTickets());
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

  const technicians = useMemo(() => {
    const fromPeople = people
      .filter(person => ["Administrador", "Supervisor", "Técnico"].includes(person.role))
      .map(personName);
    return [...new Set([...fromPeople, ...tickets.map(ticket => ticket.technician).filter(Boolean)])];
  }, [people, tickets]);

  const requesterOptions = useMemo(() => people.map(person => ({
    id: person.id,
    name: personName(person),
  })).filter(person => person.name), [people]);

  const filteredTickets = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...tickets]
      .filter(ticket => {
        const asset = assets.find(candidate => candidate.id === ticket.assetId);
        const haystack = [
          ticket.id,
          ticket.title,
          ticket.description,
          ticket.user,
          ticket.technician,
          ticket.category,
          ticket.priority,
          ticket.status,
          asset?.tag,
          asset?.model,
        ].join(" ").toLowerCase();
        return (!query || haystack.includes(query))
          && (statusFilter === "Todos" || ticket.status === statusFilter)
          && (priorityFilter === "Todas" || ticket.priority === priorityFilter)
          && (categoryFilter === "Todas" || ticket.category === categoryFilter)
          && (technicianFilter === "Todos" || ticket.technician === technicianFilter);
      })
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  }, [tickets, assets, search, statusFilter, priorityFilter, categoryFilter, technicianFilter]);

  const counts = useMemo(() => ({
    total: tickets.length,
    open: tickets.filter(ticket => ["Abierto", "Asignado"].includes(ticket.status)).length,
    progress: tickets.filter(ticket => ["En proceso", "Pendiente"].includes(ticket.status)).length,
    resolved: tickets.filter(ticket => ticket.status === "Resuelto").length,
  }), [tickets]);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_TICKET);
    setModalOpen(true);
  }

  function openEdit(ticket) {
    setEditingId(ticket.id);
    setForm({
      title: ticket.title,
      description: ticket.description || "",
      requesterId: ticket.requesterId || "",
      user: ticket.user || "",
      technician: ticket.technician || "",
      assetId: ticket.assetId || "",
      category: ticket.category || "Otros",
      priority: ticket.priority || "Media",
      status: ticket.status || "Abierto",
    });
    setModalOpen(true);
  }

  function updateForm(field, value) {
    setForm(current => {
      if (field === "requesterId") {
        const person = requesterOptions.find(candidate => candidate.id === value);
        return { ...current, requesterId: value, user: person?.name || current.user };
      }
      return { ...current, [field]: value };
    });
  }

  function saveTicket(event) {
    event.preventDefault();
    const title = form.title.trim();
    const user = form.user.trim();
    const description = form.description.trim();
    if (!title || !user || !description) {
      setMessage("Completá el problema, usuario solicitante y descripción.");
      return;
    }

    let savedTickets;
    if (editingId) {
      savedTickets = tickets.map(ticket => {
        if (ticket.id !== editingId) return ticket;
        const resolved = form.status === "Resuelto";
        return {
          ...ticket,
          ...form,
          title,
          user,
          description,
          resolvedAt: resolved ? (ticket.resolvedAt || new Date().toISOString()) : null,
          comments: ticket.comments || [],
        };
      });
      setMessage("Ticket actualizado correctamente.");
    } else {
      const now = new Date().toISOString();
      const resolved = form.status === "Resuelto";
      const ticket = {
        ...form,
        id: createId("ticket"),
        title,
        user,
        description,
        createdAt: now,
        resolvedAt: resolved ? now : null,
        comments: [],
      };
      savedTickets = [ticket, ...tickets];
      setMessage("Ticket creado correctamente.");
    }

    storage.setTickets(savedTickets);
    setTickets(savedTickets);
    setModalOpen(false);
  }

  function deleteTicket(ticket) {
    if (!window.confirm(`¿Eliminar el ticket ${ticket.id}? Esta acción no se puede deshacer.`)) return;
    const savedTickets = tickets.filter(candidate => candidate.id !== ticket.id);
    storage.setTickets(savedTickets);
    setTickets(savedTickets);
    if (detailTicket?.id === ticket.id) setDetailTicket(null);
    setMessage("Ticket eliminado.");
  }

  function changeStatus(ticket, status) {
    const savedTickets = tickets.map(candidate => {
      if (candidate.id !== ticket.id) return candidate;
      return {
        ...candidate,
        status,
        resolvedAt: status === "Resuelto" ? (candidate.resolvedAt || new Date().toISOString()) : null,
      };
    });
    storage.setTickets(savedTickets);
    setTickets(savedTickets);
    setDetailTicket(savedTickets.find(candidate => candidate.id === ticket.id) || null);
  }

  function addComment(event) {
    event.preventDefault();
    const text = comment.trim();
    if (!text || !detailTicket) return;
    const savedComment = {
      id: createId("comment"),
      text,
      createdAt: new Date().toISOString(),
    };
    const savedTickets = tickets.map(ticket => ticket.id === detailTicket.id
      ? { ...ticket, comments: [...(ticket.comments || []), savedComment] }
      : ticket);
    storage.setTickets(savedTickets);
    setTickets(savedTickets);
    setDetailTicket(savedTickets.find(ticket => ticket.id === detailTicket.id) || null);
    setComment("");
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("Todos");
    setPriorityFilter("Todas");
    setCategoryFilter("Todas");
    setTechnicianFilter("Todos");
  }

  return (
    <div className="desk-module">
      <section className="desk-heading">
        <div>
          <p className="eyebrow">MESA DE AYUDA</p>
          <h2>Gestión de tickets</h2>
        </div>
        <button type="button" className="primary-button" onClick={openCreate}>＋ Nuevo ticket</button>
      </section>

      {message && <div className="toast" role="status">{message}</div>}

      <section className="desk-metrics" aria-label="Resumen de tickets">
        <article><span>Tickets totales</span><strong>{counts.total}</strong></article>
        <article><span>Abiertos / asignados</span><strong>{counts.open}</strong></article>
        <article><span>En atención</span><strong>{counts.progress}</strong></article>
        <article><span>Resueltos</span><strong>{counts.resolved}</strong></article>
      </section>

      <section className="desk-toolbar panel">
        <SearchBar value={search} onChange={setSearch} placeholder="Buscar por ID, problema, usuario o activo" />
        <div className="desk-filters">
          <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)} aria-label="Filtrar por estado">
            <option>Todos</option>{STATUS_OPTIONS.map(option => <option key={option}>{option}</option>)}
          </select>
          <select value={priorityFilter} onChange={event => setPriorityFilter(event.target.value)} aria-label="Filtrar por prioridad">
            <option>Todas</option>{PRIORITY_OPTIONS.map(option => <option key={option}>{option}</option>)}
          </select>
          <select value={categoryFilter} onChange={event => setCategoryFilter(event.target.value)} aria-label="Filtrar por categoría">
            <option>Todas</option>{CATEGORY_OPTIONS.map(option => <option key={option}>{option}</option>)}
          </select>
          <select value={technicianFilter} onChange={event => setTechnicianFilter(event.target.value)} aria-label="Filtrar por técnico">
            <option>Todos</option>{technicians.map(option => <option key={option}>{option}</option>)}
          </select>
          <button type="button" className="secondary-button" onClick={clearFilters}>Limpiar</button>
        </div>
      </section>

      <section className="desk-list panel">
        {filteredTickets.length === 0 ? (
          <div className="desk-empty">
            <span>◫</span>
            <h3>No hay tickets para mostrar</h3>
            <p>Creá un ticket nuevo o ajustá los filtros de búsqueda.</p>
          </div>
        ) : filteredTickets.map(ticket => {
          const asset = assets.find(candidate => candidate.id === ticket.assetId);
          return (
            <article className="ticket-row" key={ticket.id}>
              <button type="button" className="ticket-main" onClick={() => setDetailTicket(ticket)}>
                <div className="ticket-id">{ticket.id}</div>
                <div className="ticket-copy">
                  <strong>{ticket.title}</strong>
                  <p>{ticket.user || "Sin solicitante"} · {ticket.category}</p>
                  {asset && <small>Activo: {asset.tag || asset.model || asset.id}</small>}
                </div>
              </button>
              <div className="ticket-meta">
                <span className={`priority-label priority-${ticket.priority.toLowerCase()}`}>{ticket.priority}</span>
                <span className={`ticket-status status-${ticket.status.toLowerCase().replaceAll(" ", "-")}`}>{ticket.status}</span>
              </div>
              <div className="ticket-actions">
                <button type="button" className="icon-action" onClick={() => openEdit(ticket)} aria-label={`Editar ${ticket.title}`}>✎</button>
                <button type="button" className="icon-action danger-action" onClick={() => deleteTicket(ticket)} aria-label={`Eliminar ${ticket.title}`}>⌫</button>
              </div>
            </article>
          );
        })}
      </section>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? "Editar ticket" : "Nuevo ticket"} subtitle="IT DESK">
        <form className="ticket-form" onSubmit={saveTicket}>
          <label className="form-wide">Problema
            <input value={form.title} onChange={event => updateForm("title", event.target.value)} maxLength={90} placeholder="Ej. No funciona la impresora" required />
          </label>
          <label className="form-wide">Descripción
            <textarea value={form.description} onChange={event => updateForm("description", event.target.value)} rows={4} placeholder="Detalle el problema y los pasos realizados" required />
          </label>
          <label>Usuario solicitante
            <select value={form.requesterId} onChange={event => updateForm("requesterId", event.target.value)}>
              <option value="">Ingresar manualmente</option>
              {requesterOptions.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
            </select>
          </label>
          <label>Nombre del usuario
            <input value={form.user} onChange={event => updateForm("user", event.target.value)} placeholder="Nombre y apellido" required />
          </label>
          <label>Técnico asignado
            <select value={form.technician} onChange={event => updateForm("technician", event.target.value)}>
              <option value="">Sin asignar</option>
              {technicians.map(option => <option key={option}>{option}</option>)}
            </select>
          </label>
          <label>Equipo asociado
            <select value={form.assetId} onChange={event => updateForm("assetId", event.target.value)}>
              <option value="">Sin equipo asociado</option>
              {assets.map(asset => <option key={asset.id} value={asset.id}>{asset.tag || asset.id} · {asset.model || asset.type || "Equipo"}</option>)}
            </select>
          </label>
          <label>Categoría
            <select value={form.category} onChange={event => updateForm("category", event.target.value)}>
              {CATEGORY_OPTIONS.map(option => <option key={option}>{option}</option>)}
            </select>
          </label>
          <label>Prioridad
            <select value={form.priority} onChange={event => updateForm("priority", event.target.value)}>
              {PRIORITY_OPTIONS.map(option => <option key={option}>{option}</option>)}
            </select>
          </label>
          <label>Estado
            <select value={form.status} onChange={event => updateForm("status", event.target.value)}>
              {STATUS_OPTIONS.map(option => <option key={option}>{option}</option>)}
            </select>
          </label>
          <div className="modal-actions form-wide">
            <button type="button" className="secondary-button" onClick={() => setModalOpen(false)}>Cancelar</button>
            <button type="submit" className="primary-button">{editingId ? "Guardar cambios" : "Crear ticket"}</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(detailTicket)} onClose={() => setDetailTicket(null)} title={detailTicket?.title || "Detalle"} subtitle={detailTicket?.id} size="modal-wide">
        {detailTicket && (() => {
          const asset = assets.find(candidate => candidate.id === detailTicket.assetId);
          return (
            <div className="ticket-detail">
              <div className="detail-grid">
                <article><span>Solicitante</span><strong>{detailTicket.user || "Sin asignar"}</strong></article>
                <article><span>Técnico</span><strong>{detailTicket.technician || "Sin asignar"}</strong></article>
                <article><span>Equipo</span><strong>{asset ? `${asset.tag || asset.id} · ${asset.model || ""}` : "Sin asociar"}</strong></article>
                <article><span>Tiempo de resolución</span><strong>{resolutionTime(detailTicket)}</strong></article>
              </div>
              <div className="detail-description">
                <span>Descripción</span>
                <p>{detailTicket.description || "Sin descripción registrada."}</p>
              </div>
              <div className="detail-controls">
                <label>Estado
                  <select value={detailTicket.status} onChange={event => changeStatus(detailTicket, event.target.value)}>
                    {STATUS_OPTIONS.map(option => <option key={option}>{option}</option>)}
                  </select>
                </label>
                <div><span>Creado</span><strong>{formatDate(detailTicket.createdAt)}</strong></div>
                <div><span>Resuelto</span><strong>{detailTicket.resolvedAt ? formatDate(detailTicket.resolvedAt) : "Pendiente"}</strong></div>
              </div>
              <div className="comments">
                <h3>Comentarios e intervenciones</h3>
                {(detailTicket.comments || []).length === 0
                  ? <p className="muted">No hay comentarios registrados.</p>
                  : <div className="comment-list">
                      {[...detailTicket.comments].reverse().map(item => (
                        <article key={item.id}>
                          <strong>Intervención técnica</strong>
                          <p>{item.text}</p>
                          <small>{formatDate(item.createdAt)}</small>
                        </article>
                      ))}
                    </div>}
                <form onSubmit={addComment}>
                  <textarea value={comment} onChange={event => setComment(event.target.value)} rows={3} placeholder="Agregar una intervención..." required />
                  <button type="submit" className="primary-button">Agregar comentario</button>
                </form>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
