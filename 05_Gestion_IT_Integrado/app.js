const $ = selector => document.querySelector(selector);
const migrationKey = "integrated_data_migrated_v1";

function migrateLegacyData() {
  if (localStorage.getItem(migrationKey) === "true") return;

  const tickets = PortfolioData.getTickets();
  const oldTasks = JSON.parse(localStorage.getItem("integrated_tasks") || "[]");
  oldTasks.forEach((task, index) => {
    tickets.push({
      id: PortfolioData.createId("ticket"),
      title: String(task),
      user: "Gestión IT",
      category: "Software",
      priority: "Media",
      status: "Abierto",
      legacySource: "task-" + index
    });
  });

  const assets = PortfolioData.getAssets();
  const oldAssets = JSON.parse(localStorage.getItem("integrated_assets") || "[]");
  oldAssets.forEach((asset, index) => {
    if (typeof asset === "string") {
      assets.push({
        id: PortfolioData.createId("asset"),
        tag: "GEST-" + String(index + 1).padStart(3, "0"),
        type: "Equipo",
        model: asset,
        user: "",
        location: "",
        status: "En uso",
        legacySource: "asset-" + index
      });
    }
  });

  if (oldTasks.length) PortfolioData.setTickets(tickets);
  if (oldAssets.length) PortfolioData.setAssets(assets);
  localStorage.setItem(migrationKey, "true");
}

let tickets;
let assets;
let services;

function loadData() {
  tickets = PortfolioData.getTickets();
  assets = PortfolioData.getAssets();
  services = PortfolioData.getServices();
}

function renderTickets() {
  const query = $("#ticketSearch").value.toLowerCase();
  const list = $("#tickets");
  list.innerHTML = "";
  tickets
    .filter(ticket => [ticket.title, ticket.user, ticket.category, ticket.status, ticket.priority].join(" ").toLowerCase().includes(query))
    .forEach(ticket => {
      const item = document.createElement("article");
      item.className = "item";

      const details = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = "#" + ticket.id + " · " + ticket.title;
      const metadata = document.createElement("p");
      metadata.textContent = [ticket.user, ticket.category, "Prioridad: " + ticket.priority].join(" · ");
      details.append(title, metadata);

      const actions = document.createElement("div");
      actions.className = "actions";
      const status = document.createElement("select");
      status.setAttribute("aria-label", "Estado del ticket " + ticket.id);
      ["Abierto", "En proceso", "Resuelto"].forEach(value => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = value;
        option.selected = value === ticket.status;
        status.append(option);
      });
      status.onchange = event => {
        ticket.status = event.target.value;
        PortfolioData.setTickets(tickets);
      };

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "danger";
      remove.textContent = "Eliminar";
      remove.onclick = () => {
        tickets = tickets.filter(candidate => candidate.id !== ticket.id);
        PortfolioData.setTickets(tickets);
      };
      actions.append(status, remove);
      item.append(details, actions);
      list.append(item);
    });
  $("#ticketCount").textContent = tickets.length;
}

function renderAssets() {
  const query = $("#assetSearch").value.toLowerCase();
  const tbody = $("#assets");
  tbody.innerHTML = "";
  assets
    .filter(asset => Object.values(asset).join(" ").toLowerCase().includes(query))
    .forEach(asset => {
      const row = document.createElement("tr");
      [asset.tag, asset.type, asset.model, asset.user, asset.location].forEach(value => {
        const cell = document.createElement("td");
        cell.textContent = value || "";
        row.append(cell);
      });

      const statusCell = document.createElement("td");
      const status = document.createElement("select");
      status.setAttribute("aria-label", "Estado del activo " + asset.tag);
      ["En uso", "En reparación", "En depósito"].forEach(value => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = value;
        option.selected = value === asset.status;
        status.append(option);
      });
      status.onchange = event => {
        asset.status = event.target.value;
        PortfolioData.setAssets(assets);
      };
      statusCell.append(status);
      row.append(statusCell);

      const actions = document.createElement("td");
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "danger";
      remove.textContent = "Eliminar";
      remove.onclick = () => {
        assets = assets.filter(candidate => candidate.id !== asset.id);
        PortfolioData.setAssets(assets);
      };
      actions.append(remove);
      row.append(actions);
      tbody.append(row);
    });
  $("#assetCount").textContent = assets.length;
}

function renderServices() {
  const list = $("#services");
  list.innerHTML = "";
  services.forEach(service => {
    const item = document.createElement("article");
    item.className = "item";
    const details = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = service.name;
    const endpoint = document.createElement("p");
    endpoint.textContent = service.endpoint;
    details.append(name, endpoint);

    const actions = document.createElement("div");
    actions.className = "actions";
    const status = document.createElement("select");
    status.setAttribute("aria-label", "Estado de " + service.name);
    ["Operativo", "Revisar", "Fuera de servicio"].forEach(value => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      option.selected = value === service.status;
      status.append(option);
    });
    status.onchange = event => {
      service.status = event.target.value;
      PortfolioData.setServices(services);
    };

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "danger";
    remove.textContent = "Eliminar";
    remove.onclick = () => {
      services = services.filter(candidate => candidate.id !== service.id);
      PortfolioData.setServices(services);
    };
    actions.append(status, remove);
    item.append(details, actions);
    list.append(item);
  });

  $("#onlineCount").textContent = services.filter(service => service.status === "Operativo").length;
  $("#serviceCount").textContent = services.length;
}

function render() {
  renderTickets();
  renderAssets();
  renderServices();
}

migrateLegacyData();
loadData();

$("#ticketForm").onsubmit = event => {
  event.preventDefault();
  tickets.unshift({
    id: PortfolioData.createId("ticket"),
    title: $("#ticketTitle").value.trim(),
    user: $("#ticketUser").value.trim(),
    category: $("#ticketCategory").value,
    priority: $("#ticketPriority").value,
    status: "Abierto"
  });
  PortfolioData.setTickets(tickets);
  event.target.reset();
};

$("#assetForm").onsubmit = event => {
  event.preventDefault();
  assets.push({
    id: PortfolioData.createId("asset"),
    tag: $("#assetTag").value.trim(),
    type: $("#assetType").value,
    model: $("#assetModel").value.trim(),
    user: $("#assetUser").value.trim(),
    location: $("#assetLocation").value.trim(),
    status: $("#assetStatus").value
  });
  PortfolioData.setAssets(assets);
  event.target.reset();
};

$("#serviceForm").onsubmit = event => {
  event.preventDefault();
  services.push({
    id: PortfolioData.createId("service"),
    name: $("#serviceName").value.trim(),
    endpoint: $("#serviceEndpoint").value.trim(),
    status: "Operativo"
  });
  PortfolioData.setServices(services);
  event.target.reset();
};

$("#ticketSearch").oninput = renderTickets;
$("#assetSearch").oninput = renderAssets;
PortfolioData.subscribe(() => {
  loadData();
  render();
});
render();
