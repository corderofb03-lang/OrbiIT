(function (global) {
  const keys = {
    tickets: "itdesk_tickets",
    assets: "assets",
    services: "it_monitor_services"
  };

  const defaultServices = [
    { id: "service-files", name: "Servidor de archivos", endpoint: "10.0.0.10", status: "Operativo" },
    { id: "service-apps", name: "Servidor de aplicaciones", endpoint: "10.0.0.20", status: "Operativo" },
    { id: "service-printer", name: "Impresora administración", endpoint: "10.0.0.45", status: "Revisar" },
    { id: "service-wifi", name: "Wi-Fi invitados", endpoint: "Red inalámbrica", status: "Operativo" },
    { id: "service-database", name: "Base de datos de pruebas", endpoint: "10.0.0.30", status: "Operativo" }
  ];

  function readArray(key) {
    const stored = global.localStorage.getItem(key);
    if (stored === null) return [];

    const value = JSON.parse(stored);
    if (!Array.isArray(value)) {
      throw new TypeError("Los datos guardados para " + key + " no tienen el formato esperado.");
    }
    return value;
  }

  function readServices() {
    const stored = global.localStorage.getItem(keys.services);
    if (stored === null) {
      global.localStorage.setItem(keys.services, JSON.stringify(defaultServices));
      return defaultServices.map(service => ({ ...service }));
    }

    const value = JSON.parse(stored);
    if (!Array.isArray(value)) {
      throw new TypeError("Los servicios guardados no tienen el formato esperado.");
    }
    return value;
  }

  function write(key, value) {
    global.localStorage.setItem(key, JSON.stringify(value));
    global.dispatchEvent(new CustomEvent("portfolio-data-change", { detail: { key } }));
  }

  function subscribe(callback) {
    const onLocalChange = event => {
      if (Object.values(keys).includes(event.detail.key)) callback();
    };
    const onStorageChange = event => {
      if (Object.values(keys).includes(event.key)) callback();
    };
    global.addEventListener("portfolio-data-change", onLocalChange);
    global.addEventListener("storage", onStorageChange);
    return () => {
      global.removeEventListener("portfolio-data-change", onLocalChange);
      global.removeEventListener("storage", onStorageChange);
    };
  }

  function createId(prefix) {
    const randomId = global.crypto && global.crypto.randomUUID
      ? global.crypto.randomUUID()
      : Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
    return (prefix ? prefix + "-" : "") + randomId;
  }

  global.PortfolioData = {
    keys,
    getTickets: () => readArray(keys.tickets),
    setTickets: tickets => write(keys.tickets, tickets),
    getAssets: () => readArray(keys.assets),
    setAssets: assets => write(keys.assets, assets),
    getServices: readServices,
    setServices: services => write(keys.services, services),
    createId,
    subscribe
  };
})(window);
