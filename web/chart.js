// As amostras são médias de intervalos inteiros. O degrau preserva o
// significado físico de cada hora e evita interpolar picos inexistentes.
const ns = "http://www.w3.org/2000/svg";
const colors = { fora: "#e7f2ea", intermediario: "#f8e6bd", ponta: "#f4cebf" };

export function drawChart(host, data, mode) {
  const svg = document.createElementNS(ns, "svg");
  const width = Math.max(270, host.clientWidth);
  const height = host.clientHeight;
  const left = 49,
    right = width - 12,
    top = 22,
    bottom = height - 34;
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  function node(tag, attrs, label) {
    const el = document.createElementNS(ns, tag);
    for (const [name, value] of Object.entries(attrs))
      el.setAttribute(name, value);
    if (label !== undefined) el.textContent = label;
    svg.append(el);
    return el;
  }
  function label(x, y, text, anchor = "middle") {
    node(
      "text",
      { x, y, "text-anchor": anchor, fill: "#556e63", "font-size": 10.5 },
      text,
    );
  }
  const voltage = mode === "voltage";
  const a = data.before_grid[voltage ? "volts" : "kw"];
  const b = data.after_grid[voltage ? "volts" : "kw"];
  const low = voltage ? Math.floor(Math.min(...a, ...b) * 10) / 10 : 0;
  const high = voltage
    ? Math.ceil(Math.max(...a, ...b) * 10) / 10
    : Math.ceil(Math.max(...a, ...b) * 4) / 4;
  const x = (h) => left + ((right - left) * h) / 24;
  const y = (v) => bottom - ((bottom - top) * (v - low)) / (high - low);
  for (let h = 0; h < 24; h++) {
    node("rect", {
      x: x(h),
      y: top,
      width: x(h + 1) - x(h) + 0.2,
      height: bottom - top,
      fill: colors[data.bands[h]],
      opacity: 0.42,
    });
    node("rect", {
      x: x(h),
      y: bottom + 2,
      width: x(h + 1) - x(h) + 0.2,
      height: 5,
      fill: colors[data.bands[h]],
    });
  }
  label(left, 12, voltage ? "Volts (V)" : "Potência (kW)", "start");
  for (let i = 0; i <= 4; i++) {
    const value = low + ((high - low) * i) / 4;
    node("line", {
      x1: left,
      x2: right,
      y1: y(value),
      y2: y(value),
      stroke: "#b7c9bf",
      "stroke-dasharray": "3 4",
    });
    label(
      left - 6,
      y(value) + 3,
      value.toLocaleString("pt-BR", { maximumFractionDigits: 2 }),
      "end",
    );
  }
  const tick = width < 440 ? 4 : 2;
  for (let h = 0; h <= 24; h += tick) label(x(h), bottom + 23, `${h}h`);
  function steps(values) {
    let path = `M ${x(0)} ${y(values[0])}`;
    values.forEach((v, h) => {
      path += ` V ${y(v)} H ${x(h + 1)}`;
    });
    return path;
  }
  const afterPath = steps(b);
  node("path", {
    d: afterPath + ` V ${bottom} H ${left} Z`,
    fill: "#46ad8830",
  });
  node("path", {
    d: afterPath,
    fill: "none",
    stroke: "#087961",
    "stroke-width": 3,
    "stroke-linejoin": "round",
  });
  node("path", {
    d: steps(a),
    fill: "none",
    stroke: "#a45b28",
    "stroke-width": 2,
    "stroke-dasharray": "5 4",
  });
  for (let h = 0; h < 24; h++) {
    const hit = node("rect", {
      x: x(h),
      y: top,
      width: x(h + 1) - x(h),
      height: bottom - top,
      fill: "transparent",
    });
    const tip = document.createElementNS(ns, "title");
    const unit = voltage ? "V" : "kW";
    const fmt = (v) => v.toLocaleString("pt-BR", { maximumFractionDigits: 3 });
    tip.textContent = `${h}h–${h + 1}h · Habitual ${fmt(a[h])} ${unit} · Agendado ${fmt(b[h])} ${unit}`;
    hit.append(tip);
  }
  host.replaceChildren(svg);
}
