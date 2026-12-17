import { useEffect, useMemo, useState } from "react";
import StatCard from "../../components/StatCard";
import DataTable from "../../components/DataTable";
import { storage } from "../../services/storage";

const defaultServices = [
  { id: "demo-service-1", name: "Servidor de archivos", status: "Operativo", endpoint: "10.0.0.10", simulated: true },
  { id: "demo-service-2", name: "Servidor de aplicaciones", status: "Operativo", endpoint: "10.0.0.20", simulated: true },
  { id: "demo-service-3", name: "Impresora administración", status: "Advertencia", endpoint: "10.0.0.45", simulated: true },
  { id: "demo-service-4", name: "Wi-Fi invitados", status: "Operativo", endpoint: "Red inalámbrica", simulated: true },
  { id: "demo-service-5", name: "Base de datos de pruebas", status: "Operativo", endpoint: "10.0.0.30", simulated: true },
];

function readDashboardData() {
  let tickets = storage.getTickets();
  let assets = storage.getAssets();
  let services = storage.getServices();
  let people = storage.getPeople();
  let activity = storage.getActivity();

  if (!Array.isArray(tickets)) tickets = [];
  if (!Array.isArray(assets)) assets = [];
  if (!Array.isArray(people)) people = [];
  if (!Array.isArray(activity)) activity = [];
  if (!Array.isArray(services) || services.length === 0) {
    services = defaultServices;
  }

  return { tickets, assets, services, people, activity };
}

export default function Dashboard({ onNavigate }) {
  const [data, setData] = useState(readDashboardData);

  useEffect(() => {
    const refresh = () => setData(readDashboardData());
    const interval = window.setInterval(refresh, 3000);
    window.addEventListener("storage", refresh);
    window.addEventListener("portfolio-data-change", refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("portfolio-data-change", refresh);
    };
  }, []);

  const metrics = useMemo(() => {
    const tickets = data.tickets;
    const assets = data.assets;
    const services = data.services;
    return {
      totalTickets: tickets.length,
      openTickets: tickets.filter(ticket => ["Abierto", "Asignado", "abierto"].includes(ticket.status)).length,
      inProgress: tickets.filter(ticket => ["En proceso", "Pendiente", "en proceso"].includes(ticket.status)).length,
      resolved: tickets.filter(ticket => ["Resuelto", "resuelto"].includes(ticket.status)).length,
      assets: assets.length,
      repairing: assets.filter(asset => ["En reparación", "En mantenimiento"].includes(asset.status)).length,
      online: services.filter(service => service.status === "Operativo").length,
      problematic: services.filter(service => ["Advertencia", "Revisar", "Caído", "Fuera de servicio"].includes(service.status)).length,
      people: data.people.length,
    };
  }, [data]);

  const categoryCounts = useMemo(() => {
    const categories = ["Hardware", "Software", "Redes", "Accesos", "Otros"];
    return categories.map(category => ({
      name: category,
      count: data.tickets.filter(ticket => (ticket.category || "").toLowerCase() === category.toLowerCase()).length,
    }));
  }, [data.tickets]);

  const recentTickets = [...data.tickets]
    .sort((a, b) => String(b.createdAt || b.id).localeCompare(String(a.createdAt || a.id)))
    .slice(0, 5);

  const activityRows = data.activity.length
    ? data.activity.slice(-5).reverse()
    : recentTickets.map(ticket => ({
        id: ticket.id,
        title: ticket.title,
        detail: `Ticket ${ticket.status || "Abierto"} · ${ticket.category || "Sin categoría"}`,
        time: ticket.createdAt ? new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" }).format(new Date(ticket.createdAt)) : "Registro local",
      }));

  const ticketColumns = [
    { key: "title", label: "Incidente", render: row => <strong>{row.title}</strong> },
    { key: "category", label: "Categoría", render: row => row.category || "Otros" },
    { key: "priority", label: "Prioridad", render: row => <span className={`priority priority-${String(row.priority || "Media").toLowerCase()}`}>{row.priority || "Media"}</span> },
    { key: "status", label: "Estado", render: row => <span className="status-badge">{row.status || "Abierto"}</span> },
  ];

  const maxCategory = Math.max(...categoryCounts.map(item => item.count), 1);

  return (
    <div className="dashboard">
      <section className="welcome-row">
        <div>
          <p className="eyebrow">CENTRO DE OPERACIONES</p>
          <h2>Estado general de infraestructura</h2>
        </div>
        <div className="demo-note"><span /> Datos locales de demostración</div>
      </section>

      <section className="stats-grid" aria-label="Indicadores principales">
        <StatCard label="Tickets totales" value={metrics.totalTickets} detail={`${metrics.openTickets} abiertos`} tone="cyan" icon="◫" />
        <StatCard label="En proceso" value={metrics.inProgress} detail={`${metrics.resolved} resueltos`} tone="violet" icon="↻" />
        <StatCard label="Equipos registrados" value={metrics.assets} detail={`${metrics.repairing} en mantenimiento`} tone="blue" icon="▦" />
        <StatCard label="Servicios operativos" value={metrics.online} detail={`${metrics.problematic} con problemas`} tone="green" icon="◉" />
        <StatCard label="Usuarios registrados" value={metrics.people} detail="Directorio local" tone="amber" icon="♙" />
      </section>

      <section className="dashboard-grid">
        <article className="panel chart-panel">
          <div className="panel-header">
            <div><p className="eyebrow">ANÁLISIS</p><h3>Tickets por categoría</h3></div>
            <span className="period">Actual</span>
          </div>
          <div className="bar-chart" role="img" aria-label="Cantidad de tickets por categoría">
            {categoryCounts.map(item => (
              <div className="bar-row" key={item.name}>
                <span>{item.name}</span>
                <div className="bar-track"><div className="bar-fill" style={{ width: `${item.count ? (item.count / maxCategory) * 100 : 2}%` }} /></div>
                <strong>{item.count}</strong>
              </div>
            ))}
          </div>
        </article>

        <article className="panel health-panel">
          <div className="panel-header">
            <div><p className="eyebrow">INFRAESTRUCTURA</p><h3>Estado operativo</h3></div>
            <span className="live-pill"><span /> MONITOR DEMO</span>
          </div>
          <div className="health-ring" style={{ "--health": `${metrics.online && data.services.length ? (metrics.online / data.services.length) * 360 : 0}deg` }}>
            <div><strong>{data.services.length ? Math.round((metrics.online / data.services.length) * 100) : 0}%</strong><small>Disponibilidad</small></div>
          </div>
          <div className="health-legend">
            <span><i className="legend-operativo" />Operativos <strong>{metrics.online}</strong></span>
            <span><i className="legend-advertencia" />Advertencias <strong>{metrics.problematic}</strong></span>
          </div>
        </article>
      </section>

      <section className="dashboard-grid dashboard-grid-bottom">
        <article className="panel">
          <div className="panel-header">
            <div><p className="eyebrow">IT DESK</p><h3>Tickets recientes</h3></div>
            <button className="text-button" type="button" onClick={() => onNavigate("desk")}>Ver módulo →</button>
          </div>
          <DataTable
            columns={ticketColumns}
            rows={recentTickets}
            emptyText="No hay tickets registrados."
          />
        </article>

        <article className="panel activity-panel">
          <div className="panel-header">
            <div><p className="eyebrow">REGISTROS</p><h3>Actividad reciente</h3></div>
          </div>
          {activityRows.length === 0 ? (
            <p className="muted">Sin actividad registrada.</p>
          ) : (
            <div className="activity-list">
              {activityRows.map(item => (
                <div className="activity-item" key={item.id}>
                  <span className="activity-dot" />
                  <div><strong>{item.title}</strong><p>{item.detail}</p></div>
                  <small>{item.time}</small>
                </div>
              ))}
            </div>
          )}
        </article>
      </section>
    </div>
  );
}
