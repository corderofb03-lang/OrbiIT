const STORAGE_KEYS = {
  tickets: "itdesk_tickets",
  assets: "assets",
  services: "it_monitor_services",
  people: "orbi_people",
  maintenance: "orbi_maintenance",
  activity: "orbi_activity",
};

function read(key, fallback = []) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch (error) {
    console.error(`No se pudieron leer los datos de ${key}.`, error);
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent("orbi-data-change", { detail: { key } }));
  } catch (error) {
    console.error(`No se pudieron guardar los datos de ${key}.`, error);
  }
}

export const storage = {
  keys: STORAGE_KEYS,
  getTickets: () => read(STORAGE_KEYS.tickets).map((ticket, index) => ({
    ...ticket,
    id: ticket.id || `ticket-${index + 1}`,
    title: ticket.title || "Incidente sin título",
    description: ticket.description || "",
    user: ticket.user || "",
    requesterId: ticket.requesterId || "",
    technician: ticket.technician || "",
    assetId: ticket.assetId || "",
    category: ticket.category || "Otros",
    priority: ticket.priority || "Media",
    status: ticket.status || "Abierto",
    createdAt: ticket.createdAt || new Date().toISOString(),
    resolvedAt: ticket.resolvedAt || null,
    comments: Array.isArray(ticket.comments) ? ticket.comments : [],
  })),
  getAssets: () => read(STORAGE_KEYS.assets),
  getServices: () => read(STORAGE_KEYS.services),
  getPeople: () => read(STORAGE_KEYS.people),
  getMaintenance: () => read(STORAGE_KEYS.maintenance),
  getActivity: () => read(STORAGE_KEYS.activity),
  setTickets: value => write(STORAGE_KEYS.tickets, value),
  setAssets: value => write(STORAGE_KEYS.assets, value),
  setServices: value => write(STORAGE_KEYS.services, value),
  setPeople: value => write(STORAGE_KEYS.people, value),
  setMaintenance: value => write(STORAGE_KEYS.maintenance, value),
  setActivity: value => write(STORAGE_KEYS.activity, value),
};
