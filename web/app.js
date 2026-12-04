import { drawChart } from "./chart.js";
import { drawHouse } from "./house.js";

const el = (id) => document.getElementById(id);
const money = (n) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const fmt = (n, digits) =>
  n.toLocaleString("pt-BR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
const hour = (h) => String(h).padStart(2, "0") + "h";
const cycle = (start, length) => hour(start) + "–" + hour(start + length);
const fields = ["day", "earliest", "deadline", "usual"];
let examples,
  result,
  mode = "power";

function setIcons() {
  const paths = {
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
    calendar:
      '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 3v5m8-5v5M4 11h16m-11 4 2 2 4-4"/>',
    trend: '<path d="m3 6 6 6 4-4 7 9m-6 0h6v-6"/>',
    bolt: '<path d="m14 2-9 12h6l-1 8 10-13h-7z"/>',
  };
  for (const icon of document.querySelectorAll("[data-icon]")) {
    icon.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths[icon.dataset.icon]}</svg>`;
  }
}

function renderPlot() {
  if (!result || !el("chart").clientWidth) return;
  const voltage = mode === "voltage";
  el("chartTitle").textContent = voltage
    ? "Tensão na residência"
    : "Demanda da residência";
  const a = result.before_grid,
    b = result.after_grid;
  const indicator = voltage ? "Tensão mínima" : "Demanda máxima";
  const unit = voltage ? "V" : "kW";
  const value = (grid) =>
    fmt(
      voltage ? Math.min(...grid.volts) : Math.max(...grid.kw),
      voltage ? 3 : 2,
    );
  el("reading").textContent =
    `${indicator} · ${value(a)} ${unit} no uso habitual e ${value(b)} ${unit} no agendado.`;
  el("chart").setAttribute(
    "aria-label",
    el("chartTitle").textContent + ". " + el("reading").textContent,
  );
  drawChart(el("chart"), result, mode);
}

function render(data, name) {
  result = data;
  el("current").textContent =
    name +
    " · " +
    (data.schedule.day === "util" ? "Dia útil" : "Fim de semana ou feriado");
  el("usualCost").textContent = money(data.usual_cost);
  el("bestCost").textContent = money(data.best_cost);
  el("savings").textContent = money(data.savings);
  el("percent").textContent =
    fmt((100 * data.savings) / data.usual_cost, 1) + "% do custo habitual";
  el("energy").textContent = fmt(data.energy, 2) + " kWh";
  el("usualTime").textContent =
    "Lavagem das " +
    cycle(data.schedule.usual, data.duration).replace("–", " às ");
  el("bestTime").textContent =
    "Lavagem das " + cycle(data.best, data.duration).replace("–", " às ");
  const rows = data.prices.map((price, i) => {
    const row = document.createElement("tr");
    for (const value of [
      hour(i),
      fmt(price, 2),
      fmt(data.before_grid.kw[i], 3),
      fmt(data.after_grid.kw[i], 3),
      fmt(data.before_grid.volts[i], 3),
      fmt(data.after_grid.volts[i], 3),
    ]) {
      row.insertCell().textContent = value;
    }
    return row;
  });
  el("hours").replaceChildren(...rows);
  el("choices").replaceChildren(
    ...data.candidates.map(({ start, cost }) => {
      const item = document.createElement("span");
      item.className = "choice";
      item.textContent = `${cycle(start, data.duration)} · ${fmt(cost, 3)} R$${start === data.best ? " · Escolhido" : ""}`;
      return item;
    }),
  );
  renderPlot();
}

async function fetchJson(url) {
  const response = await fetch(url);
  const data = await response.json();
  if (!response.ok)
    throw new Error(data.error || "Erro ao calcular o cenário.");
  return data;
}
async function simulate() {
  const submit = el("config").querySelector("button");
  submit.disabled = true;
  // Congela a configuração enquanto o motor calcula os dois cenários.
  el("config")
    .querySelectorAll("select")
    .forEach((field) => (field.disabled = true));
  el("feedback").textContent = "Calculando o fluxo de potência…";
  const query = new URLSearchParams(fields.map((key) => [key, el(key).value]));
  try {
    const name = el("example").selectedOptions[0].textContent;
    render(await fetchJson("/api/simulate?" + query), name);
    el("feedback").textContent = "";
  } catch (error) {
    el("feedback").textContent =
      error.message +
      (result ? " O painel mantém a última simulação concluída." : "");
  } finally {
    submit.disabled = false;
    el("config")
      .querySelectorAll("select")
      .forEach((field) => (field.disabled = false));
  }
}
function applyExample(key) {
  for (const field of fields) el(field).value = examples[key][field];
}
function navigate() {
  const method = location.hash === "#metodo";
  el("simulador").hidden = method;
  el("metodo").hidden = !method;
  document.querySelectorAll("nav a").forEach((a) => {
    if (a.hash === (method ? "#metodo" : "#simulador"))
      a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  window.scrollTo(0, 0);
  renderPlot();
}
async function init() {
  setIcons();
  drawHouse(el("house"));
  navigate();
  window.addEventListener("hashchange", navigate);
  el("present").onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      el("present").textContent = "Use F11 para tela cheia";
    }
  };
  document.addEventListener("fullscreenchange", () => {
    el("present").textContent = document.fullscreenElement
      ? "⛶ Sair da tela cheia"
      : "⛶ Tela cheia";
  });
  new ResizeObserver(renderPlot).observe(el("chart"));
  for (const id of ["power", "voltage"])
    el(id).onclick = () => {
      mode = id;
      for (const tab of ["power", "voltage"])
        el(tab).setAttribute("aria-pressed", String(tab === id));
      renderPlot();
    };
  for (const field of ["earliest", "usual", "deadline"]) {
    const first = field === "deadline" ? 2 : 0;
    for (let h = first; h <= first + 22; h++)
      el(field).add(new Option(hour(h), h));
  }
  examples = await fetchJson("/api/examples");
  for (const [key, item] of Object.entries(examples))
    el("example").add(new Option(item.name, key));
  const custom = new Option("Personalizado", "custom");
  custom.disabled = true;
  el("example").add(custom);
  el("example").onchange = () => {
    applyExample(el("example").value);
    simulate();
  };
  for (const field of fields)
    el(field).onchange = () => {
      el("example").value = "custom";
      el("feedback").textContent =
        "Clique em Simular agendamento para aplicar a mudança.";
    };
  el("config").onsubmit = (event) => {
    event.preventDefault();
    simulate();
  };
  applyExample("flexivel");
  await simulate();
}
init().catch((error) => {
  el("feedback").textContent = "Falha ao iniciar. " + error.message;
});
