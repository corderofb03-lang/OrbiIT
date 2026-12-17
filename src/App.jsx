import { useState } from "react";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import Dashboard from "./modules/dashboard/Dashboard";
import Desk from "./modules/desk/Desk";
import Assets from "./modules/assets/Assets";
import Monitor from "./modules/monitor/Monitor";
import People from "./modules/people/People";
import Maintenance from "./modules/maintenance/Maintenance";
import Reports from "./modules/reports/Reports";
import Settings from "./modules/settings/Settings";
import ModulePlaceholder from "./modules/ModulePlaceholder";

const modules = [
  { id: "dashboard", label: "Dashboard" },
  { id: "desk", label: "IT Desk" },
  { id: "assets", label: "IT Assets" },
  { id: "monitor", label: "IT Monitor" },
  { id: "people", label: "IT People" },
  { id: "maintenance", label: "IT Maintenance" },
  { id: "reports", label: "IT Reports" },
  { id: "settings", label: "Configuración" },
];

export default function App() {
  const [activeModule, setActiveModule] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentRole, setCurrentRole] = useState(() => localStorage.getItem("orbi_current_role") || "Administrador");

  const activeLabel = modules.find(module => module.id === activeModule)?.label ?? "Dashboard";

  function navigate(moduleId) {
    setActiveModule(moduleId);
    setSidebarOpen(false);
  }

  const allowedModules = {
    "Administrador": modules,
    "Supervisor": modules,
    "Técnico": modules.filter(module => ["dashboard", "desk", "assets", "monitor", "maintenance"].includes(module.id)),
    "Usuario solicitante": modules.filter(module => ["dashboard", "desk"].includes(module.id)),
  };
  const visibleModules = allowedModules[currentRole] || allowedModules["Administrador"];

  function changeRole(role) {
    localStorage.setItem("orbi_current_role", role);
    setCurrentRole(role);
    if (!allowedModules[role].some(module => module.id === activeModule)) setActiveModule("dashboard");
  }

  return (
    <div className="app-shell">
      <Sidebar
        modules={visibleModules}
        activeModule={activeModule}
        open={sidebarOpen}
        onNavigate={navigate}
      />
      {sidebarOpen && (
        <button
          className="sidebar-backdrop"
          type="button"
          aria-label="Cerrar navegación"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <div className="app-main">
        <Header title={activeLabel} onMenu={() => setSidebarOpen(true)} role={currentRole} onRoleChange={changeRole} />
        <main className="content">
          {activeModule === "dashboard" && <Dashboard onNavigate={navigate} />}
          {activeModule === "desk" && <Desk />}
          {activeModule === "assets" && <Assets />}
          {activeModule === "monitor" && <Monitor />}
          {activeModule === "people" && <People />}
          {activeModule === "maintenance" && <Maintenance />}
          {activeModule === "reports" && <Reports />}
          {activeModule === "settings" && <Settings />}
          {activeModule !== "dashboard" && activeModule !== "desk" && activeModule !== "assets" && activeModule !== "monitor" && activeModule !== "people" && activeModule !== "maintenance" && activeModule !== "reports" && activeModule !== "settings" && <ModulePlaceholder title={activeLabel} />}
        </main>
      </div>
    </div>
  );
}
