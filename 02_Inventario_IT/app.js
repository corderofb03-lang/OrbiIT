const $ = selector => document.querySelector(selector);
let assets = PortfolioData.getAssets();

function render() {
  const query = $("#search").value.toLowerCase();
  const tbody = $("#assets");
  tbody.innerHTML = "";

  assets
    .filter(asset => Object.values(asset).join(" ").toLowerCase().includes(query))
    .forEach(asset => {
      const row = document.createElement("tr");
      [asset.tag, asset.type, asset.model, asset.user, asset.location, asset.status].forEach(value => {
        const cell = document.createElement("td");
        cell.textContent = value || "";
        row.append(cell);
      });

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

  $("#count").textContent = assets.length;
}

$("#assetForm").onsubmit = event => {
  event.preventDefault();
  assets.push({
    id: PortfolioData.createId("asset"),
    tag: $("#tag").value.trim(),
    type: $("#type").value,
    model: $("#model").value.trim(),
    user: $("#user").value.trim(),
    location: $("#location").value.trim(),
    status: $("#status").value
  });
  PortfolioData.setAssets(assets);
  event.target.reset();
};

$("#search").oninput = render;
$("#csv").onclick = () => {
  const rows = [
    ["Etiqueta", "Tipo", "Modelo", "Responsable", "Ubicación", "Estado"],
    ...assets.map(asset => [asset.tag, asset.type, asset.model, asset.user, asset.location, asset.status])
  ];
  const csv = rows.map(row => row.map(value => '"' + String(value || "").replaceAll('"', '""') + '"').join(",")).join("\n");
  const link = document.createElement("a");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  link.href = url;
  link.download = "inventario-it.csv";
  link.click();
  URL.revokeObjectURL(url);
};

PortfolioData.subscribe(() => {
  assets = PortfolioData.getAssets();
  render();
});
render();
