const $ = selector => document.querySelector(selector);
let services = PortfolioData.getServices();

function render() {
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
    const badge = document.createElement("span");
    badge.className = "pill " + (service.status === "Operativo" ? "ok" : "warn");
    badge.textContent = service.status;

    const check = document.createElement("button");
    check.type = "button";
    check.textContent = "Registrar revisión";
    check.onclick = () => {
      service.status = "Operativo";
      PortfolioData.setServices(services);
    };
    actions.append(badge, document.createTextNode(" "), check);
    item.append(details, actions);
    list.append(item);
  });

  $("#online").textContent = services.filter(service => service.status === "Operativo").length;
  $("#total").textContent = services.length;
}

PortfolioData.subscribe(() => {
  services = PortfolioData.getServices();
  render();
});
render();
