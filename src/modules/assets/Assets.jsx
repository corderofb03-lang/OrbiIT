import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import SearchBar from "../../components/SearchBar";
import { storage } from "../../services/storage";

const EMPTY_ASSET = {
  tag: "",
  serial: "",
  brand: "",
  model: "",
  type: "Notebook",
  processor: "",
  ram: "",
  storage: "",
  os: "",
  user: "",
  department: "",
  location: "",
  acquiredAt: "",
  warranty: "",
  status: "Disponible",
};

const TYPES = ["Computadora", "Notebook", "Monitor", "Impresora", "Teclado", "Mouse", "Router", "Switch", "Servidor", "Otro"];
const STATUSES = ["Disponible", "Asignado", "En reparación", "En mantenimiento", "Dado de baja"];

function createId(prefix) {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`}`;
}

function formatDate(value) {
  if (!value) return "Sin registrar";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Sin registrar"
    : new Intl.DateTimeFormat("es-AR", { dateStyle: "short" }).format(date);
}

export default function Assets() {
  const [assets, setAssets] = useState(() => storage.getAssets());
  const [tickets, setTickets] = useState(() => storage.getTickets());
  const [people] = useState(() => storage.getPeople());
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("Todos");
  const [statusFilter, setStatusFilter] = useState("Todos");
  const [modalOpen, setModalOpen] = useState(false);
  const [detailAsset, setDetailAsset] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_ASSET);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const refresh = () => {
      setAssets(storage.getAssets());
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

  const peopleNames = useMemo(() => people
    .map(person => [person.name, person.lastName].filter(Boolean).join(" ").trim())
    .filter(Boolean), [people]);

  const filteredAssets = useMemo(() => {
    const query = search.trim().toLowerCase();
    return assets.filter(asset => {
      const haystack = Object.values(asset).join(" ").toLowerCase();
      return (!query || haystack.includes(query))
        && (typeFilter === "Todos" || asset.type === typeFilter)
        && (statusFilter === "Todos" || asset.status === statusFilter);
    });
  }, [assets, search, typeFilter, statusFilter]);

  const counts = useMemo(() => ({
    total: assets.length,
    assigned: assets.filter(asset => asset.status === "Asignado").length,
    repair: assets.filter(asset => ["En reparación", "En mantenimiento"].includes(asset.status)).length,
    available: assets.filter(asset => asset.status === "Disponible").length,
  }), [assets]);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_ASSET);
    setModalOpen(true);
  }

  function openEdit(asset) {
    setEditingId(asset.id);
    setForm({
      tag: asset.tag || "",
      serial: asset.serial || "",
      brand: asset.brand || "",
      model: asset.model || "",
      type: asset.type || "Otro",
      processor: asset.processor || "",
      ram: asset.ram || "",
      storage: asset.storage || "",
      os: asset.os || "",
      user: asset.user || "",
      department: asset.department || "",
      location: asset.location || "",
      acquiredAt: asset.acquiredAt || "",
      warranty: asset.warranty || "",
      status: asset.status || "Disponible",
      repairs: asset.repairs || [],
    });
    setModalOpen(true);
  }

  function updateForm(field, value) {
    setForm(current => ({ ...current, [field]: value }));
  }

  function saveAsset(event) {
    event.preventDefault();
    const tag = form.tag.trim();
    const model = form.model.trim();
    if (!tag || !model) {
      setMessage("Completá el código patrimonial y el modelo.");
      return;
    }
    if (assets.some(asset => asset.tag?.toLowerCase() === tag.toLowerCase() && asset.id !== editingId)) {
      setMessage("Ya existe un activo con ese código patrimonial.");
      return;
    }

    let saved;
    if (editingId) {
      saved = assets.map(asset => asset.id === editingId
        ? { ...asset, ...form, tag, model, repairs: asset.repairs || [] }
        : asset);
      setMessage("Activo actualizado correctamente.");
    } else {
      saved = [{
        ...form,
        id: createId("asset"),
        tag,
        model,
        repairs: [],
        createdAt: new Date().toISOString(),
      }, ...assets];
      setMessage("Activo registrado correctamente.");
    }
    storage.setAssets(saved);
    setAssets(saved);
    setModalOpen(false);
  }

  function deleteAsset(asset) {
    if (!window.confirm(`¿Eliminar el activo ${asset.tag}? Esta acción no se puede deshacer.`)) return;
    const saved = assets.filter(candidate => candidate.id !== asset.id);
    storage.setAssets(saved);
    setAssets(saved);
    if (detailAsset?.id === asset.id) setDetailAsset(null);
    setMessage("Activo eliminado.");
  }

  function saveRepair(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const repair = {
      id: createId("repair"),
      date: data.get("date"),
      description: String(data.get("description") || "").trim(),
      responsible: String(data.get("responsible") || "").trim(),
      cost: String(data.get("cost") || "").trim(),
    };
    if (!repair.date || !repair.description) {
      setMessage("Completá la fecha y descripción de la reparación.");
      return;
    }
    const saved = assets.map(asset => asset.id === detailAsset.id
      ? { ...asset, repairs: [...(asset.repairs || []), repair] }
      : asset);
    storage.setAssets(saved);
    setAssets(saved);
    setDetailAsset(saved.find(asset => asset.id === detailAsset.id));
    event.currentTarget.reset();
    setMessage("Reparación agregada al historial.");
  }

  function clearFilters() {
    setSearch("");
    setTypeFilter("Todos");
    setStatusFilter("Todos");
  }

  return (
    <div className="assets-module">
      <section className="module-heading">
        <div><p className="eyebrow">INVENTARIO TECNOLÓGICO</p><h2>IT Assets</h2></div>
        <button type="button" className="primary-button" onClick={openCreate}>＋ Nuevo activo</button>
      </section>

      {message && <div className="toast" role="status">{message}</div>}

      <section className="desk-metrics" aria-label="Resumen de activos">
        <article><span>Activos totales</span><strong>{counts.total}</strong></article>
        <article><span>Disponibles</span><strong>{counts.available}</strong></article>
        <article><span>Asignados</span><strong>{counts.assigned}</strong></article>
        <article><span>Reparación / mantenimiento</span><strong>{counts.repair}</strong></article>
      </section>

      <section className="desk-toolbar panel">
        <SearchBar value={search} onChange={setSearch} placeholder="Buscar por código, serie, modelo o responsable" />
        <div className="desk-filters">
          <select value={typeFilter} onChange={event => setTypeFilter(event.target.value)} aria-label="Filtrar por tipo">
            <option>Todos</option>{TYPES.map(type => <option key={type}>{type}</option>)}
          </select>
          <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)} aria-label="Filtrar por estado">
            <option>Todos</option>{STATUSES.map(status => <option key={status}>{status}</option>)}
          </select>
          <button type="button" className="secondary-button" onClick={clearFilters}>Limpiar</button>
        </div>
      </section>

      <section className="assets-table panel">
        {filteredAssets.length === 0 ? (
          <div className="desk-empty"><span>▦</span><h3>No hay activos para mostrar</h3><p>Agregá un activo o ajustá los filtros.</p></div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Código</th><th>Tipo</th><th>Marca / modelo</th><th>Responsable</th><th>Ubicación</th><th>Estado</th><th></th></tr></thead>
              <tbody>
                {filteredAssets.map(asset => (
                  <tr key={asset.id}>
                    <td><button type="button" className="table-link" onClick={() => setDetailAsset(asset)}>{asset.tag}</button></td>
                    <td>{asset.type || "Otro"}</td>
                    <td><strong>{asset.brand || ""} {asset.model}</strong></td>
                    <td>{asset.user || "Sin asignar"}</td>
                    <td>{asset.location || "Sin ubicación"}</td>
                    <td><span className={`asset-status status-${String(asset.status).toLowerCase().replaceAll(" ", "-")}`}>{asset.status}</span></td>
                    <td className="table-actions">
                      <button type="button" className="icon-action" onClick={() => openEdit(asset)} aria-label={`Editar ${asset.tag}`}>✎</button>
                      <button type="button" className="icon-action danger-action" onClick={() => deleteAsset(asset)} aria-label={`Eliminar ${asset.tag}`}>⌫</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? "Editar activo" : "Nuevo activo"} subtitle="IT ASSETS" size="modal-wide">
        <form className="asset-form" onSubmit={saveAsset}>
          {[
            ["tag", "Código patrimonial", "Ej. EQ-001", true],
            ["serial", "Número de serie", "Ej. ABC123"],
            ["brand", "Marca", "Ej. Dell"],
            ["model", "Modelo", "Ej. Latitude 5440", true],
            ["processor", "Procesador", "Ej. Intel i5"],
            ["ram", "Memoria RAM", "Ej. 16 GB"],
            ["storage", "Almacenamiento", "Ej. 512 GB SSD"],
            ["os", "Sistema operativo", "Ej. Windows 11"],
            ["department", "Departamento", "Ej. Contabilidad"],
            ["location", "Ubicación", "Ej. Oficina 2"],
            ["acquiredAt", "Fecha de adquisición", "", false, "date"],
            ["warranty", "Garantía hasta", "", false, "date"],
          ].map(([field, label, placeholder, required, type]) => (
            <label key={field}>{label}
              <input type={type || "text"} value={form[field]} onChange={event => updateForm(field, event.target.value)} placeholder={placeholder} required={required} />
            </label>
          ))}
          <label>Tipo
            <select value={form.type} onChange={event => updateForm("type", event.target.value)}>{TYPES.map(type => <option key={type}>{type}</option>)}</select>
          </label>
          <label>Responsable
            {peopleNames.length
              ? <select value={form.user} onChange={event => updateForm("user", event.target.value)}><option value="">Sin asignar</option>{peopleNames.map(name => <option key={name}>{name}</option>)}</select>
              : <input value={form.user} onChange={event => updateForm("user", event.target.value)} placeholder="Nombre del responsable" />}
          </label>
          <label>Estado
            <select value={form.status} onChange={event => updateForm("status", event.target.value)}>{STATUSES.map(status => <option key={status}>{status}</option>)}</select>
          </label>
          <div className="modal-actions form-wide">
            <button type="button" className="secondary-button" onClick={() => setModalOpen(false)}>Cancelar</button>
            <button type="submit" className="primary-button">{editingId ? "Guardar cambios" : "Agregar activo"}</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(detailAsset)} onClose={() => setDetailAsset(null)} title={detailAsset ? `${detailAsset.tag} · ${detailAsset.model}` : "Ficha"} subtitle="FICHA DEL ACTIVO" size="modal-wide">
        {detailAsset && (() => {
          const associatedTickets = tickets.filter(ticket => ticket.assetId === detailAsset.id);
          return (
            <div className="asset-detail">
              <div className="detail-grid asset-detail-grid">
                <article><span>Serie</span><strong>{detailAsset.serial || "Sin registrar"}</strong></article>
                <article><span>Responsable</span><strong>{detailAsset.user || "Sin asignar"}</strong></article>
                <article><span>Departamento</span><strong>{detailAsset.department || "Sin registrar"}</strong></article>
                <article><span>Estado</span><strong>{detailAsset.status}</strong></article>
                <article><span>Adquisición</span><strong>{formatDate(detailAsset.acquiredAt)}</strong></article>
                <article><span>Garantía</span><strong>{formatDate(detailAsset.warranty)}</strong></article>
                <article><span>Ubicación</span><strong>{detailAsset.location || "Sin ubicación"}</strong></article>
                <article><span>Sistema</span><strong>{detailAsset.os || "Sin registrar"}</strong></article>
              </div>

              <div className="asset-section">
                <h3>Tickets asociados</h3>
                {associatedTickets.length === 0
                  ? <p className="muted">Este activo no tiene tickets asociados.</p>
                  : associatedTickets.map(ticket => (
                    <article className="association-row" key={ticket.id}>
                      <strong>{ticket.title}</strong><span>{ticket.status}</span><small>{formatDate(ticket.createdAt)}</small>
                    </article>
                  ))}
              </div>

              <div className="asset-section">
                <h3>Historial de reparaciones</h3>
                {(detailAsset.repairs || []).length === 0
                  ? <p className="muted">No hay reparaciones registradas.</p>
                  : <div className="comment-list">{[...detailAsset.repairs].reverse().map(repair => (
                    <article key={repair.id}><strong>{repair.description}</strong><p>Responsable: {repair.responsible || "Sin asignar"} · Costo: {repair.cost ? `$${repair.cost}` : "Sin registrar"}</p><small>{formatDate(repair.date)}</small></article>
                  ))}</div>}
                <form className="repair-form" onSubmit={saveRepair}>
                  <label>Fecha<input name="date" type="date" required /></label>
                  <label>Responsable<input name="responsible" placeholder="Nombre" /></label>
                  <label>Costo<input name="cost" type="number" min="0" step="0.01" placeholder="0.00" /></label>
                  <label className="form-wide">Descripción<input name="description" placeholder="Trabajo realizado" required /></label>
                  <button type="submit" className="primary-button form-wide">Agregar reparación</button>
                </form>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
