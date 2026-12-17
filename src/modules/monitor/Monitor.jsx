import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import SearchBar from "../../components/SearchBar";
import { storage } from "../../services/storage";

const TYPES = ["Servidor", "Servicio", "Aplicación", "Equipo de red"];
const STATUSES = ["Operativo", "Advertencia", "Caído", "Sin verificar"];

const DEMO_SERVICES = [
  { id: "demo-files", name: "Servidor de archivos", type: "Servidor", endpoint: "10.0.0.10", status: "Operativo", simulated: true, uptime: 99.98, lastCheck: null, history: [], interruptions: [] },
  { id: "demo-app", name: "Servidor de aplicaciones", type: "Aplicación", endpoint: "10.0.0.20", status: "Operativo", simulated: true, uptime: 99.91, lastCheck: null, history: [], interruptions: [] },
  { id: "demo-printer", name: "Impresora administración", type: "Servicio", endpoint: "10.0.0.45", status: "Advertencia", simulated: true, uptime: 98.40, lastCheck: null, history: [], interruptions: [] },
  { id: "demo-wifi", name: "Wi-Fi invitados", type: "Equipo de red", endpoint: "Red inalámbrica", status: "Operativo", simulated: true, uptime: 99.95, lastCheck: null, history: [], interruptions: [] },
];

const EMPTY_SERVICE = {
  name: "",
  type: "Servidor",
  endpoint: "",
  status: "Sin verificar",
};

function createId(prefix) {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`}`;
}

function formatDate(value) {
  if (!value) return "Sin comprobar";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Sin comprobar"
    : new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" }).format(date);
}

function normalizeService(service) {
  return {
    ...service,
    name: service.name || "Servicio sin nombre",
    type: service.type || "Servicio",
    endpoint: service.endpoint || "Sin dirección",
    status: service.status || "Sin verificar",
    uptime: typeof service.uptime === "number" ? service.uptime : 100,
    lastCheck: service.lastCheck || null,
    history: Array.isArray(service.history) ? service.history : [],
    interruptions: Array.isArray(service.interruptions) ? service.interruptions : [],
  };
}

export default function Monitor() {
  const [services, setServices] = useState(() => {
    const saved = storage.getServices();
    return (Array.isArray(saved) && saved.length ? saved : DEMO_SERVICES).map(normalizeService);
  });
  const [tickets, setTickets] = useState(() => storage.getTickets());
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("Todos");
  const [statusFilter, setStatusFilter] = useState("Todos");
  const [formOpen, setFormOpen] = useState(false);
  const [detailService, setDetailService] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_SERVICE);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const refresh = () => {
      const saved = storage.getServices();
      setServices((Array.isArray(saved) && saved.length ? saved : DEMO_SERVICES).map(normalizeService));
      setTickets(storage.getTickets());
    };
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

  const counts = useMemo(() => ({
    total: services.length,
    online: services.filter(service => service.status === "Operativo").length,
    warning: services.filter(service => service.status === "Advertencia").length,
    down: services.filter(service => service.status === "Caído").length,
  }), [services]);

  const filteredServices = useMemo(() => {
    const query = search.trim().toLowerCase();
    return services.filter(service => {
      const haystack = [service.name, service.type, service.endpoint, service.status].join(" ").toLowerCase();
      return (!query || haystack.includes(query))
        && (typeFilter === "Todos" || service.type === typeFilter)
        && (statusFilter === "Todos" || service.status === statusFilter);
    });
  }, [services, search, typeFilter, statusFilter]);

  const alerts = useMemo(() => services
    .filter(service => ["Advertencia", "Caído"].includes(service.status))
    .slice(0, 5), [services]);

  function saveServices(next) {
    const normalized = next.map(normalizeService);
    storage.setServices(normalized);
    setServices(normalized);
  }

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_SERVICE);
    setFormOpen(true);
  }

  function openEdit(service) {
    setEditingId(service.id);
    setForm({
      name: service.name,
      type: service.type,
      endpoint: service.endpoint,
      status: service.status,
    });
    setFormOpen(true);
  }

  function submitService(event) {
    event.preventDefault();
    const name = form.name.trim();
    const endpoint = form.endpoint.trim();
    if (!name || !endpoint) {
      setMessage("Completá el nombre y la dirección o ubicación.");
      return;
    }
    if (editingId) {
      saveServices(services.map(service => service.id === editingId
        ? { ...service, ...form, name, endpoint, simulated: true }
        : service));
      setMessage("Elemento de monitoreo actualizado.");
    } else {
      saveServices([{
        ...form,
        id: createId("service"),
        name,
        endpoint,
        simulated: true,
        uptime: 100,
        lastCheck: null,
        history: [],
        interruptions: [],
      }, ...services]);
      setMessage("Elemento agregado al monitoreo de demostración.");
    }
    setFormOpen(false);
  }

  function deleteService(service) {
    if (!window.confirm(`¿Eliminar ${service.name} del monitoreo?`)) return;
    saveServices(services.filter(candidate => candidate.id !== service.id));
    if (detailService?.id === service.id) setDetailService(null);
    setMessage("Elemento eliminado.");
  }

  function runCheck(service) {
    const now = new Date().toISOString();
    const historyItem = {
      id: createId("check"),
      status: service.status,
      checkedAt: now,
      result: service.status === "Operativo" ? "Comprobación manual registrada" : `Comprobación registrada: ${service.status}`,
    };
    const next = services.map(candidate => candidate.id === service.id
      ? {
          ...candidate,
          lastCheck: now,
          history: [...(candidate.history || []), historyItem],
          uptime: candidate.status === "Operativo"
            ? Math.max(candidate.uptime || 0, 99)
            : candidate.uptime || 100,
        }
      : candidate);
    saveServices(next);
    setDetailService(normalizeService(next.find(candidate => candidate.id === service.id)));
    setMessage("Comprobación manual registrada.");
  }

  function changeStatus(service, status) {
    const now = new Date().toISOString();
    let interruption;
    if (status === "Caído" || status === "Advertencia") {
      interruption = {
        id: createId("incident"),
        status,
        startedAt: now,
        resolvedAt: null,
        note: `Estado cambiado manualmente a ${status}`,
      };
    }
    const next = services.map(candidate => candidate.id === service.id
      ? {
          ...candidate,
          status,
          lastCheck: now,
          history: [...(candidate.history || []), {
            id: createId("check"),
            status,
            checkedAt: now,
            result: `Estado actualizado manualmente: ${status}`,
          }],
          interruptions: interruption
            ? [...(candidate.interruptions || []), interruption]
            : candidate.interruptions || [],
        }
      : candidate);
    saveServices(next);
    setDetailService(normalizeService(next.find(candidate => candidate.id === service.id)));
  }

  function createTicketFromService(service) {
    const now = new Date().toISOString();
    const existing = tickets.find(ticket =>
      ticket.monitorServiceId === service.id
      && ticket.status !== "Resuelto");
    if (existing) {
      setMessage(`Ya existe el ticket ${existing.id} para esta incidencia.`);
      return;
    }
    const ticket = {
      id: createId("ticket"),
      title: `Incidencia monitoreada: ${service.name}`,
      description: `Incidencia simulada detectada manualmente en ${service.name} (${service.endpoint}). Estado: ${service.status}.`,
      requesterId: "",
      user: "Monitor IT",
      technician: "",
      assetId: "",
      category: "Otros",
      priority: service.status === "Caído" ? "Crítica" : "Alta",
      status: "Abierto",
      monitorServiceId: service.id,
      createdAt: now,
      resolvedAt: null,
      comments: [{
        id: createId("comment"),
        text: "Ticket generado desde IT Monitor. Los datos son simulados.",
        createdAt: now,
      }],
    };
    const next = [ticket, ...tickets];
    storage.setTickets(next);
    setTickets(next);
    setMessage(`Ticket ${ticket.id} creado desde la incidencia.`);
  }

  function clearFilters() {
    setSearch("");
    setTypeFilter("Todos");
    setStatusFilter("Todos");
  }

  return (
    <div className="monitor-module">
      <section className="module-heading">
        <div><p className="eyebrow">MONITOREO DEMOSTRATIVO</p><h2>IT Monitor</h2></div>
        <button type="button" className="primary-button" onClick={openCreate}>＋ Agregar elemento</button>
      </section>

      {message && <div className="toast" role="status">{message}</div>}

      <div className="demo-banner"><span />Datos simulados. Las comprobaciones son manuales y no realizan pruebas de red reales.</div>

      <section className="desk-metrics" aria-label="Resumen de monitoreo">
        <article><span>Elementos monitoreados</span><strong>{counts.total}</strong></article>
        <article><span>Operativos</span><strong>{counts.online}</strong></article>
        <article><span>Advertencias</span><strong>{counts.warning}</strong></article>
        <article><span>Caídos</span><strong>{counts.down}</strong></article>
      </section>

      <section className="dashboard-grid monitor-grid">
        <div className="monitor-main panel">
          <div className="desk-toolbar monitor-toolbar">
            <SearchBar value={search} onChange={setSearch} placeholder="Buscar servicio o dirección" />
            <div className="desk-filters">
              <select value={typeFilter} onChange={event => setTypeFilter(event.target.value)} aria-label="Filtrar por tipo">
                <option>Todos</option>{TYPES.map(type => <option key={type}>{type}</option>)}
              </select>
              <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)} aria-label="Filtrar por estado">
                <option>Todos</option>{STATUSES.map(status => <option key={status}>{status}</option>)}
              </select>
              <button type="button" className="secondary-button" onClick={clearFilters}>Limpiar</button>
            </div>
          </div>

          {filteredServices.length === 0 ? (
            <div className="desk-empty"><span>◉</span><h3>No hay elementos para mostrar</h3><p>Agregá un elemento o ajustá los filtros.</p></div>
          ) : (
            <div className="monitor-list">
              {filteredServices.map(service => (
                <article className="monitor-row" key={service.id}>
                  <button type="button" className="monitor-main-link" onClick={() => setDetailService(service)}>
                    <span className={`monitor-indicator indicator-${service.status.toLowerCase().replaceAll(" ", "-")}`} />
                    <div>
                      <strong>{service.name}</strong>
                      <p>{service.type} · {service.endpoint}</p>
                    </div>
                  </button>
                  <div className="monitor-meta">
                    <span className={`monitor-status status-${service.status.toLowerCase().replaceAll(" ", "-")}`}>{service.status}</span>
                    <small>{formatDate(service.lastCheck)}</small>
                  </div>
                  <div className="ticket-actions">
                    <button type="button" className="icon-action" onClick={() => runCheck(service)} aria-label={`Comprobar ${service.name}`}>↻</button>
                    <button type="button" className="icon-action" onClick={() => openEdit(service)} aria-label={`Editar ${service.name}`}>✎</button>
                    <button type="button" className="icon-action danger-action" onClick={() => deleteService(service)} aria-label={`Eliminar ${service.name}`}>⌫</button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        <aside className="panel monitor-alerts">
          <div className="panel-header"><div><p className="eyebrow">CENTRO DE ALERTAS</p><h3>Incidencias activas</h3></div></div>
          {alerts.length === 0
            ? <p className="muted">No hay alertas activas.</p>
            : alerts.map(service => (
              <article className="alert-row" key={service.id}>
                <span className={service.status === "Caído" ? "alert-down" : "alert-warning"} />
                <div><strong>{service.name}</strong><p>{service.status} · {formatDate(service.lastCheck)}</p></div>
              </article>
            ))}
        </aside>
      </section>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editingId ? "Editar elemento" : "Nuevo elemento"} subtitle="IT MONITOR">
        <form className="ticket-form" onSubmit={submitService}>
          <label className="form-wide">Nombre
            <input value={form.name} onChange={event => setForm(current => ({ ...current, name: event.target.value }))} placeholder="Ej. Servidor de archivos" required />
          </label>
          <label>Tipo
            <select value={form.type} onChange={event => setForm(current => ({ ...current, type: event.target.value }))}>{TYPES.map(type => <option key={type}>{type}</option>)}</select>
          </label>
          <label>Dirección o ubicación
            <input value={form.endpoint} onChange={event => setForm(current => ({ ...current, endpoint: event.target.value }))} placeholder="Ej. 10.0.0.10" required />
          </label>
          <label className="form-wide">Estado
            <select value={form.status} onChange={event => setForm(current => ({ ...current, status: event.target.value }))}>{STATUSES.map(status => <option key={status}>{status}</option>)}</select>
          </label>
          <div className="modal-actions form-wide">
            <button type="button" className="secondary-button" onClick={() => setFormOpen(false)}>Cancelar</button>
            <button type="submit" className="primary-button">{editingId ? "Guardar cambios" : "Agregar elemento"}</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(detailService)} onClose={() => setDetailService(null)} title={detailService?.name || "Detalle"} subtitle="ESTADO DE MONITOREO" size="modal-wide">
        {detailService && (
          <div className="monitor-detail">
            <div className="detail-grid monitor-detail-grid">
              <article><span>Tipo</span><strong>{detailService.type}</strong></article>
              <article><span>Dirección</span><strong>{detailService.endpoint}</strong></article>
              <article><span>Última comprobación</span><strong>{formatDate(detailService.lastCheck)}</strong></article>
              <article><span>Tiempo de actividad</span><strong>{detailService.uptime}%</strong></article>
            </div>

            <div className="detail-controls monitor-detail-controls">
              <label>Estado
                <select value={detailService.status} onChange={event => changeStatus(detailService, event.target.value)}>{STATUSES.map(status => <option key={status}>{status}</option>)}</select>
              </label>
              <button type="button" className="secondary-button" onClick={() => runCheck(detailService)}>Registrar comprobación</button>
              {["Advertencia", "Caído"].includes(detailService.status) && (
                <button type="button" className="primary-button" onClick={() => createTicketFromService(detailService)}>Crear ticket de incidencia</button>
              )}
            </div>

            <div className="asset-section">
              <h3>Historial de verificaciones</h3>
              {(detailService.history || []).length === 0
                ? <p className="muted">No hay comprobaciones registradas.</p>
                : <div className="comment-list">{[...detailService.history].reverse().map(item => (
                  <article key={item.id}><strong>{item.result}</strong><small>{formatDate(item.checkedAt)}</small></article>
                ))}</div>}
            </div>

            <div className="asset-section">
              <h3>Registro de interrupciones</h3>
              {(detailService.interruptions || []).length === 0
                ? <p className="muted">No hay interrupciones registradas.</p>
                : <div className="comment-list">{[...detailService.interruptions].reverse().map(item => (
                  <article key={item.id}><strong>{item.status}</strong><p>{item.note}</p><small>Inicio: {formatDate(item.startedAt)}</small></article>
                ))}</div>}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
