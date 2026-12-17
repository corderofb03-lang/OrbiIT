import { useEffect, useMemo, useState } from "react";
import { storage } from "../../services/storage";

function dateValue(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value) {
  const date = dateValue(value);
  return date
    ? new Intl.DateTimeFormat("es-AR", { dateStyle: "short" }).format(date)
    : "Sin fecha";
}

function csvCell(value) {
  return `"${String(value ?? "").replaceAll('"', '""')}"`;
}

function downloadCsv(filename, rows) {
  const content = rows.map(row => row.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob(["\ufeff" + content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default function Reports() {
  const [tickets, setTickets] = useState(() => storage.getTickets());
  const [assets, setAssets] = useState(() => storage.getAssets());
  const [services, setServices] = useState(() => storage.getServices());
  const [maintenance, setMaintenance] = useState(() => storage.getMaintenance());
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const refresh = () => {
      setTickets(storage.getTickets());
      setAssets(storage.getAssets());
      setServices(Array.isArray(storage.getServices()) ? storage.getServices() : []);
      setMaintenance(storage.getMaintenance());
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

  const filteredTickets = useMemo(() => tickets.filter(ticket => {
    const date = dateValue(ticket.createdAt);
    if (!date) return !from && !to;
    if (from) {
      const start = new Date(`${from}T00:00:00`);
      if (date < start) return false;
    }
    if (to) {
      const end = new Date(`${to}T23:59:59`);
      if (date > end) return false;
    }
    return true;
  }), [tickets, from, to]);

  const categoryData = useMemo(() => {
    const categories = ["Hardware", "Software", "Redes", "Accesos", "Otros"];
    return categories.map(category => ({
      name: category,
      count: filteredTickets.filter(ticket => (ticket.category || "Otros").toLowerCase() === category.toLowerCase()).length,
    }));
  }, [filteredTickets]);

  const technicianData = useMemo(() => {
    const names = [...new Set(filteredTickets.map(ticket => ticket.technician).filter(Boolean))];
    return names.length
      ? names.map(name => ({ name, count: filteredTickets.filter(ticket => ticket.technician === name).length }))
      : [{ name: "Sin asignar", count: filteredTickets.filter(ticket => !ticket.technician).length }];
  }, [filteredTickets]);

  const periodData = useMemo(() => {
    const totals = new Map();
    filteredTickets.forEach(ticket => {
      const date = dateValue(ticket.createdAt);
      if (!date) return;
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      totals.set(key, (totals.get(key) || 0) + 1);
    });
    return [...totals.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([name, count]) => ({ name, count }));
  }, [filteredTickets]);

  const averageResolution = useMemo(() => {
    const resolutions = filteredTickets
      .map(ticket => {
        const start = dateValue(ticket.createdAt);
        const end = dateValue(ticket.resolvedAt);
        return start && end ? (end.getTime() - start.getTime()) / 3600000 : null;
      })
      .filter(value => value !== null && value >= 0);
    return resolutions.length
      ? resolutions.reduce((sum, value) => sum + value, 0) / resolutions.length
      : 0;
  }, [filteredTickets]);

  const maintenanceFiltered = useMemo(() => maintenance.filter(task => {
    if (!task.date) return !from && !to;
    if (from && task.date < from) return false;
    if (to && task.date > to) return false;
    return true;
  }), [maintenance, from, to]);

  const maintenanceCost = maintenanceFiltered.reduce((sum, task) => sum + Number(task.cost || 0), 0);
  const activeAssets = assets.filter(asset => asset.status !== "Dado de baja").length;
  const repairAssets = assets.filter(asset => ["En reparación", "En mantenimiento"].includes(asset.status)).length;
  const interruptedServices = services.filter(service => ["Advertencia", "Caído", "Revisar", "Fuera de servicio"].includes(service.status)).length;

  function exportReport(type) {
    let rows;
    let filename;
    if (type === "tickets") {
      rows = [
        ["ID", "Problema", "Solicitante", "Categoría", "Prioridad", "Estado", "Técnico", "Creación", "Resolución"],
        ...filteredTickets.map(ticket => [ticket.id, ticket.title, ticket.user, ticket.category, ticket.priority, ticket.status, ticket.technician, formatDate(ticket.createdAt), formatDate(ticket.resolvedAt)]),
      ];
      filename = "orbi-it-tickets.csv";
    } else if (type === "assets") {
      rows = [
        ["Código", "Tipo", "Marca", "Modelo", "Serie", "Responsable", "Departamento", "Ubicación", "Estado"],
        ...assets.map(asset => [asset.tag, asset.type, asset.brand, asset.model, asset.serial, asset.user, asset.department, asset.location, asset.status]),
      ];
      filename = "orbi-it-assets.csv";
    } else if (type === "maintenance") {
      rows = [
        ["ID", "Tarea", "Activo", "Responsable", "Fecha", "Prioridad", "Estado", "Costo"],
        ...maintenanceFiltered.map(task => {
          const asset = assets.find(candidate => candidate.id === task.assetId);
          return [task.id, task.title, asset ? `${asset.tag} ${asset.model || ""}` : "", task.responsible, task.date, task.priority, task.status, task.cost];
        }),
      ];
      filename = "orbi-it-maintenance.csv";
    } else {
      rows = [
        ["Nombre", "Tipo", "Dirección", "Estado", "Última comprobación", "Disponibilidad"],
        ...services.map(service => [service.name, service.type, service.endpoint, service.status, formatDate(service.lastCheck), service.uptime]),
      ];
      filename = "orbi-it-monitor.csv";
    }
    downloadCsv(filename, rows);
    setMessage(`Informe ${filename} exportado.`);
  }

  function clearDates() {
    setFrom("");
    setTo("");
  }

  const maxCategory = Math.max(...categoryData.map(item => item.count), 1);
  const maxPeriod = Math.max(...periodData.map(item => item.count), 1);
  const maxTechnician = Math.max(...technicianData.map(item => item.count), 1);

  return (
    <div className="reports-module">
      <section className="module-heading">
        <div><p className="eyebrow">ANÁLISIS Y EXPORTACIÓN</p><h2>IT Reports</h2></div>
        <button type="button" className="primary-button" onClick={() => exportReport("tickets")}>↓ Exportar tickets</button>
      </section>

      {message && <div className="toast" role="status">{message}</div>}

      <section className="report-filters panel">
        <div>
          <label>Desde<input type="date" value={from} onChange={event => setFrom(event.target.value)} /></label>
          <label>Hasta<input type="date" value={to} onChange={event => setTo(event.target.value)} /></label>
        </div>
        <button type="button" className="secondary-button" onClick={clearDates}>Limpiar fechas</button>
      </section>

      <section className="desk-metrics" aria-label="Indicadores de informes">
        <article><span>Tickets en período</span><strong>{filteredTickets.length}</strong></article>
        <article><span>Tiempo promedio</span><strong>{averageResolution ? `${averageResolution.toFixed(1)} h` : "Sin datos"}</strong></article>
        <article><span>Activos activos</span><strong>{activeAssets}</strong></article>
        <article><span>Activos en reparación</span><strong>{repairAssets}</strong></article>
      </section>

      <section className="dashboard-grid report-grid">
        <article className="panel">
          <div className="panel-header"><div><p className="eyebrow">TICKETS</p><h3>Por categoría</h3></div><span className="period">{filteredTickets.length} registros</span></div>
          <div className="bar-chart">
            {categoryData.map(item => (
              <div className="bar-row" key={item.name}>
                <span>{item.name}</span>
                <div className="bar-track"><div className="bar-fill" style={{ width: `${item.count ? (item.count / maxCategory) * 100 : 2}%` }} /></div>
                <strong>{item.count}</strong>
              </div>
            ))}
          </div>
        </article>

        <article className="panel">
          <div className="panel-header"><div><p className="eyebrow">ASIGNACIÓN</p><h3>Por técnico</h3></div></div>
          <div className="bar-chart">
            {technicianData.map(item => (
              <div className="bar-row" key={item.name}>
                <span>{item.name}</span>
                <div className="bar-track"><div className="bar-fill report-purple" style={{ width: `${item.count ? (item.count / maxTechnician) * 100 : 2}%` }} /></div>
                <strong>{item.count}</strong>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="dashboard-grid report-grid report-grid-bottom">
        <article className="panel">
          <div className="panel-header"><div><p className="eyebrow">PERÍODO</p><h3>Incidencias por mes</h3></div></div>
          {periodData.length === 0
            ? <p className="muted">No hay datos dentro del período seleccionado.</p>
            : <div className="bar-chart period-chart">{periodData.map(item => (
              <div className="period-bar" key={item.name}>
                <strong>{item.count}</strong>
                <div className="period-track"><div style={{ height: `${(item.count / maxPeriod) * 100}%` }} /></div>
                <span>{item.name}</span>
              </div>
            ))}</div>}
        </article>

        <article className="panel report-summary">
          <div className="panel-header"><div><p className="eyebrow">RESUMEN OPERATIVO</p><h3>Indicadores cruzados</h3></div></div>
          <div className="summary-list">
            <div><span>Servicios con interrupciones</span><strong>{interruptedServices}</strong></div>
            <div><span>Costo de mantenimiento</span><strong>${maintenanceCost.toLocaleString("es-AR")}</strong></div>
            <div><span>Tareas en período</span><strong>{maintenanceFiltered.length}</strong></div>
          </div>
        </article>
      </section>

      <section className="panel export-panel">
        <div className="panel-header"><div><p className="eyebrow">EXPORTACIONES</p><h3>Datos disponibles</h3></div></div>
        <div className="export-actions">
          <button type="button" className="secondary-button" onClick={() => exportReport("tickets")}>Tickets CSV</button>
          <button type="button" className="secondary-button" onClick={() => exportReport("assets")}>Activos CSV</button>
          <button type="button" className="secondary-button" onClick={() => exportReport("maintenance")}>Mantenimiento CSV</button>
          <button type="button" className="secondary-button" onClick={() => exportReport("monitor")}>Monitoreo CSV</button>
        </div>
      </section>
    </div>
  );
}
