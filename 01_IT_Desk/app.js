const $ = selector => document.querySelector(selector);
const form = $("#ticketForm");
const list = $("#tickets");
let tickets = PortfolioData.getTickets();

function render() {
  const query = $("#search").value.toLowerCase();
  list.innerHTML = "";

  tickets
    .filter(ticket => [ticket.title, ticket.user, ticket.category, ticket.status].join(" ").toLowerCase().includes(query))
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
      status.setAttribute("aria-label", "Estado");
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

  $("#count").textContent = tickets.length;
}

form.onsubmit = event => {
  event.preventDefault();
  tickets.unshift({
    id: PortfolioData.createId("ticket"),
    title: $("#title").value.trim(),
    user: $("#user").value.trim(),
    category: $("#category").value,
    priority: $("#priority").value,
    status: "Abierto"
  });
  PortfolioData.setTickets(tickets);
  form.reset();
};

$("#search").oninput = render;
PortfolioData.subscribe(() => {
  tickets = PortfolioData.getTickets();
  render();
});
render();
