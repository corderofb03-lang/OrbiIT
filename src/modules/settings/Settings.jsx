import { useRef, useState } from "react";
import { storage } from "../../services/storage";
import { database } from "../../services/database";

const BACKUP_KEYS = [
  storage.keys.tickets,
  storage.keys.assets,
  storage.keys.services,
  storage.keys.people,
  storage.keys.maintenance,
  storage.keys.activity,
  "orbi_current_role",
];

export default function Settings() {
  const [message, setMessage] = useState("");
  const fileRef = useRef(null);

  function notify(text) {
    setMessage(text);
  }

  function exportBackup() {
    function readStorageValue(key) {
      const raw = localStorage.getItem(key);
      if (raw === null) return null;
      try {
        return JSON.parse(raw);
      } catch {
        return raw;
      }
    }
    const backup = {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      provider: "localStorage",
      data: Object.fromEntries(BACKUP_KEYS.map(key => [key, readStorageValue(key)])),
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `orbi-it-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    notify("Copia de seguridad JSON exportada.");
  }

  async function importBackup(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const backup = JSON.parse(await file.text());
      if (!backup || backup.schemaVersion !== 1 || typeof backup.data !== "object") {
        throw new Error("El archivo no corresponde a una copia válida de ORBI IT.");
      }
      BACKUP_KEYS.forEach(key => {
        if (Object.prototype.hasOwnProperty.call(backup.data, key) && backup.data[key] !== null) {
          localStorage.setItem(key, typeof backup.data[key] === "string"
            ? backup.data[key]
            : JSON.stringify(backup.data[key]));
        }
      });
      window.dispatchEvent(new Event("orbi-data-change"));
      notify("Copia de seguridad restaurada.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "No se pudo restaurar la copia.");
    } finally {
      event.target.value = "";
    }
  }

  const counts = {
    tickets: storage.getTickets().length,
    assets: storage.getAssets().length,
    services: storage.getServices().length,
    people: storage.getPeople().length,
    maintenance: storage.getMaintenance().length,
  };

  return (
    <div className="settings-module">
      <section className="module-heading">
        <div><p className="eyebrow">CONFIGURACIÓN DEL SISTEMA</p><h2>Configuración</h2></div>
      </section>

      {message && <div className="toast" role="status">{message}</div>}

      <section className="dashboard-grid settings-grid">
        <article className="panel">
          <div className="panel-header">
            <div><p className="eyebrow">ALMACENAMIENTO</p><h3>Proveedor activo</h3></div>
            <span className={database.connected ? "live-pill" : "period"}>{database.provider}</span>
          </div>
          <div className="settings-status">
            <span className={database.connected ? "status-dot" : "status-dot status-dot-amber"} />
            <div>
              <strong>{database.connected ? "Supabase configurado" : "Modo local activo"}</strong>
              <p>{database.connected
                ? "Las variables de entorno están disponibles."
                : "Los datos se conservan en el navegador mediante localStorage."}</p>
            </div>
          </div>
          <div className="settings-note">
            Para conectar Supabase configurá <code>VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_ANON_KEY</code>.
            Usá exclusivamente la clave pública/anónima. Nunca agregues una service_role al frontend.
          </div>
        </article>

        <article className="panel">
          <div className="panel-header">
            <div><p className="eyebrow">RESPALDO</p><h3>Copia local</h3></div>
          </div>
          <div className="backup-counts">
            <span>Tickets <strong>{counts.tickets}</strong></span>
            <span>Activos <strong>{counts.assets}</strong></span>
            <span>Servicios <strong>{counts.services}</strong></span>
            <span>Usuarios <strong>{counts.people}</strong></span>
            <span>Mantenimiento <strong>{counts.maintenance}</strong></span>
          </div>
          <div className="export-actions">
            <button type="button" className="primary-button" onClick={exportBackup}>Exportar respaldo</button>
            <button type="button" className="secondary-button" onClick={() => fileRef.current?.click()}>Restaurar respaldo</button>
            <input ref={fileRef} type="file" accept="application/json,.json" onChange={importBackup} hidden />
          </div>
        </article>
      </section>

      <section className="panel migration-panel">
        <div className="panel-header">
          <div><p className="eyebrow">MIGRACIÓN</p><h3>Preparación para Supabase</h3></div>
        </div>
        <ol className="migration-list">
          <li><strong>Crear el proyecto:</strong> ejecutar la migración SQL incluida en <code>supabase/migrations/001_initial.sql</code>.</li>
          <li><strong>Configurar variables:</strong> copiar <code>.env.example</code> como <code>.env.local</code> y agregar las claves públicas del proyecto.</li>
          <li><strong>Verificar autenticación:</strong> habilitar Supabase Auth y políticas RLS por rol.</li>
          <li><strong>Migrar datos:</strong> exportar una copia local y cargar registros respetando perfiles, activos y tickets relacionados.</li>
        </ol>
      </section>
    </div>
  );
}
