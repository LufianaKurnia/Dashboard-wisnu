"use strict";
const icons = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  trend: '<path d="m3 17 6-6 4 4 8-10m-6 0h6v6"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3ZM9 3v15m6-12v15"/>',
  pin: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  users:
    '<circle cx="9" cy="8" r="3"/><path d="M3 20v-3a6 6 0 0 1 12 0v3m3-15a3 3 0 0 1 0 6m0 3a5 5 0 0 1 3 4v2"/>',
  hotel:
    '<path d="M3 18V6m18 12v-6a3 3 0 0 0-3-3h-8v7M3 16h18M3 20v-2m18 2v-2"/><circle cx="7" cy="11" r="2"/>',
  wallet:
    '<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M21 10h-6a3 3 0 0 0 0 6h6m-5-3h.01"/>',
  database:
    '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',
  upload: '<path d="M12 16V3m-5 5 5-5 5 5M4 16v4h16v-4"/>',
  arrow: '<path d="M5 19 19 5M8 5h11v11"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  chart: '<path d="M4 4v16h16M8 15v-4m4 4V7m4 8v-6"/>',
  pie: '<path d="M11 3v10h10A9 9 0 1 1 11 3Z"/><path d="M15 3v6h6a8 8 0 0 0-6-6Z"/>',
  file: '<path d="M6 3h8l4 4v14H6zM14 3v5h4m-9 5h6m-6 4h6"/>',
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  spark:
    '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
};
const svg = (name) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.chart}</svg>`;
function hydrate(root = document) {
  root.querySelectorAll("[data-icon]").forEach((el) => {
    el.innerHTML = svg(el.dataset.icon);
  });
}

const heroArt = `<svg class="hero-art" viewBox="0 0 280 205" fill="none" aria-hidden="true"><g stroke="#8cbfad" opacity=".4"><circle cx="140" cy="100" r="76"/><ellipse cx="140" cy="100" rx="36" ry="76"/><ellipse cx="140" cy="100" rx="61" ry="76"/><path d="M65 100h150M74 62h132M74 138h132"/></g><g class="pulse"><path d="m18 187 61-88 33 38 27-57 64 107Z" fill="#7fb69c" opacity=".24"/><path d="m84 187 76-111 42 54 31-42 47 99Z" fill="#a0cead" opacity=".25"/></g><g class="orbit"><circle cx="140" cy="100" r="98" stroke="#b3dccc" opacity=".45" stroke-dasharray="4 7"/><g transform="translate(238 100) rotate(90)"><path d="m-12 0 24-3 5 3-5 3-24-3m10 0-5-10h4l9 10-9 10h-4z" fill="#f4c6a0"/></g></g><circle cx="208" cy="29" r="3" fill="#f4bc8c"/><circle cx="74" cy="151" r="3" fill="#b7e1c8"/></svg>`;

const D = WisnuData,
  fmt = (n) => (n == null ? "—" : new Intl.NumberFormat("id-ID").format(n)),
  esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
const pages = [
  ["overview", "Ringkasan", "grid"],
  ["trends", "Tren bulanan", "trend"],
  ["map", "Peta sebaran", "map"],
  ["asal", "Provinsi asal", "users"],
  ["tujuan", "Provinsi tujuan", "pin"],
  ["compare", "Komparasi", "chart"],
  ["explorer", "Data explorer", "database"],
  ["method", "Metodologi", "info"],
];
const nav = document.getElementById("nav"),
  view = document.getElementById("view");
nav.innerHTML =
  '<div class="nav-indicator" aria-hidden="true"></div>' +
  pages
    .map(
      ([id, label, ic]) =>
        `<button class="nav-btn" data-page="${id}" data-tip="${label}" aria-label="${label}" title="${label}" data-icon="${ic}"></button>`,
    )
    .join("");
hydrate();
let filtersState = {
    year: "all",
    from: 1,
    to: 12,
    province: "all",
    side: "tujuan",
  },
  apiError = "",
  tablePage = 0,
  search = "";
const rowsAll = () => [...D.store.asal, ...D.store.tujuan];
function filtered(side, ignoreProvince = false) {
  return D.store[side].filter(
    (r) =>
      (filtersState.year === "all" || r.year === +filtersState.year) &&
      r.month >= filtersState.from &&
      r.month <= filtersState.to &&
      (ignoreProvince ||
        filtersState.province === "all" ||
        r.province === filtersState.province),
  );
}
const card = (body, cls = "") =>
  `<section class="card ${cls}">${body}</section>`;
const option = (value, label, selected) =>
  `<option value="${esc(value)}" ${String(value) === String(selected) ? "selected" : ""}>${esc(label)}</option>`;
function fields(wide = false, side = true) {
  const all = rowsAll(),
    years = [...new Set(all.map((r) => r.year))].sort(),
    provinces = [...new Set(all.map((r) => r.province))].sort();
  return card(
    `<div class="section-heading"><h3>Filter analisis</h3>${svg("calendar")}</div><div class="${wide ? "wide-filters" : "filter-fields"}">${side ? `<label>Perspektif<select data-filter="side">${option("asal", "Provinsi asal", filtersState.side)}${option("tujuan", "Provinsi tujuan", filtersState.side)}</select></label>` : ""}<label>Tahun<select data-filter="year">${option("all", "Semua tahun", filtersState.year)}${years.map((y) => option(y, y, filtersState.year)).join("")}</select></label><label>Dari bulan<select data-filter="from">${D.months.map((m, i) => option(i + 1, m, filtersState.from)).join("")}</select></label><label>Sampai bulan<select data-filter="to">${D.months.map((m, i) => option(i + 1, m, filtersState.to)).join("")}</select></label><label>Provinsi<select data-filter="province">${option("all", "Semua provinsi", filtersState.province)}${provinces.map((p) => option(p, p, filtersState.province)).join("")}</select></label></div><div class="filter-foot"><small>Data tidak tersedia tidak dianggap nol</small><button data-reset>Reset</button></div>`,
    wide ? "span" : "",
  );
}
function workspace(cls = "") {
  return card(
    `<div class="section-heading"><h3>Dataset Anda</h3><small>2 jenis</small></div><div class="dataset-list">${["asal", "tujuan"].map((s, i) => `<button class="dataset-row" data-page="${s}"><span class="dataset-icon ${i ? "tpk" : "visits"}">${svg(i ? "pin" : "users")}</span><span class="dataset-copy"><b>Provinsi ${s}</b><small>${D.store[s].length ? fmt(D.store[s].length) + " observasi" : "Memuat data…"}</small></span>${svg("arrow")}</button>`).join("")}</div><div class="progress-label"><span>Kesiapan data</span><b>${["asal", "tujuan"].filter((s) => D.store[s].length).length} / 2</b></div><div class="progress"><span style="display:block;background:#438b75;height:100%;width:${["asal", "tujuan"].filter((s) => D.store[s].length).length * 50}%;border-radius:10px"></span></div>`,
    cls,
  );
}
function kpi(name, value, note, ic) {
  return card(
    `<div class="card-top"><span class="kpi-title">${name}</span><span class="mini-icon">${svg(ic)}</span></div><div class="metric ${String(value).length > 12 ? "compact-metric" : ""}">${esc(value)}</div><div class="segments" aria-hidden="true">${"<span></span>".repeat(18)}</div><div class="metric-note">${esc(note)}</div>`,
    "kpi",
  );
}
function chart(id, title, type) {
  return card(
    `<div class="card-top"><div><div class="chart-type">${type}</div><h3 id="title-${id}">${title}</h3></div><span class="tiny-tag" id="tag-${id}">Wisnus</span></div><div class="plot-host" id="plot-${id}"><div class="chart-empty gridlines"><div class="empty-message">${svg("chart")}${apiError ? "Gagal memuat data" : "Memuat data…"}</div></div></div><p id="insight-${id}" class="insight">${apiError ? esc(apiError) : "Memuat data dari server API…"}</p>`,
    "chart-card",
  );
}
function series(r) {
  const map = new Map();
  for (const x of r) {
    let k = `${x.year}-${String(x.month).padStart(2, "0")}`;
    map.set(k, (map.get(k) || 0) + x.value);
  }
  return [...map].sort((a, b) => a[0].localeCompare(b[0]));
}
function miniInsights(s) {
  const r = filtered(s),
    p = D.rank(r)[0],
    t = series(r).sort((a, b) => b[1] - a[1])[0];
  return card(
    `<div class="section-heading"><h3>Insight & temuan</h3>${svg("spark")}</div><div class="insight-list">${[
      [
        "trend",
        "Periode tertinggi",
        t ? `${t[0]} · ${fmt(t[1])}` : "Memuat data…",
      ],
      [
        "pin",
        "Provinsi tertinggi",
        p ? `${p[0]} · ${fmt(p[1])}` : "Memuat data…",
      ],
      ["info", "Definisi indikator", "Perjalanan, bukan orang unik"],
    ]
      .map(
        ([i, a, b]) =>
          `<div class="insight-row"><span>${svg(i)}</span><div><b>${a}</b><small>${esc(b)}</small></div></div>`,
      )
      .join("")}</div>`,
  );
}
const intro = (title, desc) =>
  `<section class="page-intro span"><div><div class="eyebrow">WISNU / WISATA NUSANTARA</div><h2>${title}</h2><p>${desc}</p></div></section>`;
function overview() {
  let s = filtersState.side,
    r = filtered(s),
    period = series(r);
  return `<div class="overview"><div class="left"><section class="hero"><div class="eyebrow">✦ &nbsp; WISNU / WISATA NUSANTARA</div><h2>Jelajahi Indonesia<br>melalui <em>data.</em></h2><p>Perjalanan wisatawan nusantara menurut provinsi asal dan tujuan.</p>${heroArt}</section><div class="kpis">${kpi("Total perjalanan", r.length ? fmt(D.sum(r)) : "—", "Perspektif " + s + " · periode terpilih", "trend")}${kpi("Provinsi tercakup", r.length ? fmt(new Set(r.map((x) => x.province)).size) : "—", "Wilayah dengan observasi", "pin")}${kpi("Rata-rata per bulan", period.length ? fmt(Math.round(D.sum(r) / period.length)) : "—", "Hanya bulan tercatat", "calendar")}</div><div class="analytics-grid">${chart("trend", "Tren perjalanan", "01 / LINE CHART")}${chart("share", "Kontribusi provinsi", "02 / DONUT CHART")}</div><div class="bottom-grid">${card(`<div class="mini-stat"><span class="mini-icon">${svg("pin")}</span><div><h3>Analisis provinsi asal</h3><small>Daerah asal perjalanan</small></div><button data-page="asal">${svg("arrow")}</button></div>`)}${card(`<div class="mini-stat"><span class="mini-icon">${svg("chart")}</span><div><h3>Bandingkan asal & tujuan</h3><small>Selisih agregat, bukan rute</small></div><button data-page="compare">${svg("arrow")}</button></div>`)}</div></div><div class="right">${fields()}${workspace()}${miniInsights(s)}</div></div>`;
}
const provincePage = (s) =>
  `<div class="page-grid">${intro("Provinsi " + s, "Bandingkan peringkat, proporsi dan sebaran perjalanan menurut provinsi " + s + ".")}${fields(true, false)}${chart("rank", "Peringkat provinsi", "03 / BAR CHART")}${chart("tree", "Komposisi provinsi", "04 / TREEMAP")}${chart("box", "Distribusi per bulan", "05 / BOX PLOT")}${chart("trend", "Tren periode", "01 / LINE CHART")}</div>`;
function mapPage() {
  const side = filtersState.side;
  return `<div class="page-grid">${intro("Peta sebaran perjalanan", "Peta choropleth menurut provinsi " + side + ". Semakin gelap warnanya, semakin besar jumlah perjalanan.")}${fields(true)}${card(`<div class="card-top"><div><div class="chart-type">08 / CHOROPLETH MAP</div><h3>Sebaran perjalanan provinsi ${side}</h3></div><label class="map-scale">Skala warna<select id="map-scale">${option("log", "Logaritmik", WisnuMap.scale)}${option("linear", "Linear", WisnuMap.scale)}</select></label></div><div class="plot-host map-host" id="plot-map"><div class="chart-empty"><div class="empty-message">${svg("map")}${apiError ? "Gagal memuat data" : "Memuat peta…"}</div></div></div><p id="insight-map" class="insight">${apiError ? esc(apiError) : "Memuat data…"}</p><p class="map-credit">Batas wilayah: <a href="https://github.com/denyherianto/indonesia-geojson-topojson-maps-with-38-provinces" target="_blank" rel="noopener">denyherianto, GeoJSON 38 provinsi</a> (CC BY 4.0, disederhanakan).</p>`, "chart-card span")}${card(`<div class="section-heading"><h3>Daftar provinsi</h3><small>Klik untuk menyorot di peta</small></div><ol class="map-rank" id="map-rank"></ol>`, "span")}</div>`;
}
async function drawMap() {
  const side = filtersState.side,
    selected = filtersState.province,
    rank = D.rank(filtered(side, true)).filter(([, v]) => v > 0);
  if (!rank.length) return;
  document.getElementById("map-rank").innerHTML = rank
    .map(
      ([p, v]) =>
        `<li><button data-province="${esc(p)}" aria-pressed="${p === selected}"><span>${esc(p)}</span><b>${fmt(v)}</b></button></li>`,
    )
    .join("");
  const host = document.getElementById("plot-map");
  try {
    await WisnuMap.loadGeo();
  } catch (e) {
    host.textContent = "Peta gagal dimuat: " + e.message;
    return;
  }
  // Halaman bisa sudah diganti saat GeoJSON masih diunduh.
  if (!host.isConnected) return;
  const total = rank.reduce((a, x) => a + x[1], 0),
    index = rank.findIndex(([p]) => p === selected);
  let text = `Tertinggi: ${rank[0][0]} (${fmt(rank[0][1])} perjalanan). Terendah: ${rank.at(-1)[0]} (${fmt(rank.at(-1)[1])}).`;
  if (selected !== "all")
    text =
      index < 0
        ? `${selected}: data tidak tersedia pada filter ini.`
        : `${selected}: ${fmt(rank[index][1])} perjalanan, peringkat ${index + 1} dari ${rank.length}, ${((100 * rank[index][1]) / total).toFixed(1).replace(".", ",")}% dari total.`;
  host.replaceChildren();
  document.getElementById("insight-map").textContent = text;
  await Plotly.newPlot(
    host,
    WisnuMap.traces(rank, selected),
    {
      paper_bgcolor: "transparent",
      font: layout.font,
      separators: ",.",
      margin: { l: 0, r: 0, t: 0, b: 45 },
      dragmode: "pan",
      geo: {
        visible: false,
        projection: { type: "mercator" },
        lonaxis: { range: [94.5, 141.5] },
        lataxis: { range: [-11.5, 6.5] },
        bgcolor: "transparent",
      },
    },
    {
      responsive: true,
      displaylogo: false,
      scrollZoom: false,
      modeBarButtonsToRemove: ["lasso2d", "select2d"],
    },
  );
  host.on("plotly_click", (e) => selectProvince(e.points[0].location));
}
function selectProvince(name) {
  filtersState.province = filtersState.province === name ? "all" : name;
  const y = window.scrollY;
  // Tunda agar Plotly selesai memproses klik sebelum grafiknya diganti.
  setTimeout(() => {
    redraw();
    window.scrollTo({ top: y, behavior: "instant" });
  });
}
const layouts = {
  overview,
  map: mapPage,
  trends: () =>
    `<div class="page-grid">${intro("Tren perjalanan bulanan", "Pola bulanan yang tercatat; satu tahun belum membuktikan musim berulang.")}${fields(true)}${chart("trend", "Perkembangan bulanan", "01 / LINE CHART")}${chart("heat", "Intensitas per provinsi dan bulan", "06 / HEATMAP")}</div>`,
  asal: () => provincePage("asal"),
  tujuan: () => provincePage("tujuan"),
  compare: () =>
    `<div class="page-grid">${intro("Asal dan tujuan dalam satu perspektif", "Dua agregat perjalanan yang sama. Tidak mengidentifikasi rute perjalanan.")}${fields(true, false)}${chart("compare", "Perbandingan asal dan tujuan", "03 / GROUPED BAR")}${chart("scatter", "Hubungan volume asal dan tujuan", "07 / SCATTER PLOT")}</div>`,
  explorer: () =>
    `<div class="page-grid">${intro("Data workspace", "Ringkasan dan pratinjau dua dataset wisatawan nusantara dari server API.")}${workspace("span")}${card(`<div class="section-heading"><h3>Pratinjau dataset</h3><small id="table-count"></small></div><div class="explorer-tools"><select id="table-side">${option("asal", "Asal", filtersState.side)}${option("tujuan", "Tujuan", filtersState.side)}</select><input id="search" placeholder="Cari provinsi" value="${esc(search)}"><button class="secondary" data-export>Ekspor CSV</button></div><div class="table-wrap"><table><thead><tr><th>Tahun</th><th>Bulan</th><th>Provinsi</th><th>Perjalanan</th></tr></thead><tbody id="table-rows"></tbody></table></div><div class="filter-foot"><button data-prev>‹ Sebelumnya</button><span id="table-page"></span><button data-next>Berikutnya ›</button></div>`, "span")}</div>`,
  method: () =>
    `<div class="page-grid">${intro("Metodologi dan sumber", "Analisis perjalanan wisatawan nusantara menurut provinsi asal dan tujuan.")}${card('<h3>Pertanyaan analitis</h3><div class="method-text"><ol><li>Bagaimana perubahan perjalanan menurut bulan?</li><li>Provinsi mana yang menjadi asal perjalanan terbesar?</li><li>Provinsi mana yang menerima volume perjalanan tertinggi?</li><li>Bagaimana perbedaan agregat asal dan tujuan per provinsi?</li><li>Bagaimana konsentrasi serta variasi bulanan perjalanan?</li></ol></div>')}${card('<h3>Definisi dan batasan</h3><p class="method-text">Satuan: perjalanan, bukan wisatawan unik. Baris INDONESIA merupakan total nasional, tidak dihitung ulang. Tanda minus dan sel kosong berarti belum tersedia. Tidak ada matriks rute asal–tujuan. Tidak ada TPK, PAD, atau wisman pada kedua CSV.</p>')}${card('<h3>Sumber data</h3><p class="method-text">Jumlah Perjalanan Wisatawan Nusantara Menurut Provinsi Asal, 2026.csv dan Jumlah Perjalanan Wisatawan Nusantara Menurut Provinsi Tujuan, 2026.csv. Sumber instansi dan URL publikasi perlu dikonfirmasi oleh kelompok sebelum pengumpulan. File awal yang diperiksa: 38 provinsi, Januari–Oktober 2026. Repositori backend menyediakan CSV 2020–2026; cakupan data yang benar-benar tersedia ditentukan oleh respons server. Backend saat ini mengubah nilai kosong menjadi nol; statistik rata-rata dan cakupan dapat terpengaruh.</p>', "span")}</div>`,
};

const mq = matchMedia("(prefers-reduced-motion: reduce)");
let current = "",
  requested = "",
  generation = 0;
const opts = (duration, delay = 0) => ({
  duration,
  delay,
  easing: "cubic-bezier(.22,.8,.25,1)",
  fill: "backwards",
});
function updateNav(id) {
  nav.querySelectorAll("button").forEach((b) => {
    const active = b.dataset.page === id;
    b.classList.toggle("active", active);
    if (active) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
  const b = nav.querySelector(`[data-page="${id}"]`);
  if (b) {
    const indicator = nav.querySelector(".nav-indicator");
    indicator.style.transform =
      innerWidth <= 760
        ? `translateX(${b.offsetLeft}px)`
        : `translateY(${b.offsetTop}px)`;
  }
}
function animateIn() {
  if (mq.matches) return;
  view.querySelectorAll(".hero,.card,.page-intro").forEach((el, i) =>
    el.animate(
      [
        { opacity: 0, transform: "translateY(18px) scale(.97)" },
        { opacity: 1, transform: "none" },
      ],
      opts(460, Math.min(i * 45, 280)),
    ),
  );
}
function render(id) {
  current = id;
  view
    .querySelectorAll(".js-plotly-plot")
    .forEach((el) => window.Plotly?.purge(el));
  view.innerHTML = layouts[id]();
  document.getElementById("page-title").innerHTML =
    pages.find((p) => p[0] === id)[1] + " <span>.</span>";
  updateNav(id);
  animateIn();
  draw(id);
}
async function go(id, push = true) {
  if (!layouts[id] || id === requested) return;
  requested = id;
  const token = ++generation;
  if (current && !mq.matches) {
    const a = view.animate(
      [
        { opacity: 1, transform: "translateY(0)" },
        { opacity: 0, transform: "translateY(-9px)" },
      ],
      { duration: 170, fill: "forwards", easing: "ease-in" },
    );
    try {
      await a.finished;
    } catch {}
    if (token !== generation) {
      a.cancel();
      return;
    }
    a.cancel();
  }
  if (token !== generation) return;
  render(id);
  if (push && location.hash !== "#" + id) history.pushState(null, "", "#" + id);
  if (!mq.matches)
    view.animate(
      [
        { opacity: 0.35, transform: "translateY(8px)" },
        { opacity: 1, transform: "none" },
      ],
      opts(300),
    );
  window.scrollTo({ top: 0, behavior: "instant" });
}
window.addEventListener("hashchange", () =>
  go(location.hash.slice(1) || "overview", false),
);
window.addEventListener("popstate", () =>
  go(location.hash.slice(1) || "overview", false),
);
window.addEventListener("resize", () => updateNav(current));
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-page]");
  if (b) go(b.dataset.page);
});
document.querySelector(".brand").addEventListener("click", (e) => {
  e.preventDefault();
  go("overview");
});

const palette = [
  "#146e5c",
  "#88bdab",
  "#e9b18c",
  "#b4c9a1",
  "#527f8b",
  "#d5d4b4",
  "#a6d8c8",
  "#9389ac",
];
const layout = {
  paper_bgcolor: "transparent",
  plot_bgcolor: "transparent",
  font: { family: "Inter, sans-serif", size: 11, color: "#60766d" },
  margin: { l: 54, r: 15, t: 12, b: 45 },
  xaxis: { gridcolor: "#e9efeb", automargin: true },
  yaxis: { gridcolor: "#e9efeb", automargin: true },
  showlegend: false,
};
function plot(id, traces, extra, title, text) {
  const el = document.getElementById("plot-" + id);
  if (!el || !traces.length) return;
  el.replaceChildren();
  if (title) document.getElementById("title-" + id).textContent = title;
  document.getElementById("insight-" + id).textContent = text;
  Plotly.react(
    el,
    traces,
    { ...layout, ...extra },
    {
      responsive: true,
      displaylogo: false,
      modeBarButtonsToRemove: ["lasso2d", "select2d"],
    },
  ).catch(console.error);
}
function draw(id) {
  const st = document.querySelector(".status");
  if (rowsAll().length) {
    st.innerHTML = '<i style="background:#388c71"></i> Data API';
    st.title = "Terhubung langsung ke API FastAPI";
  } else if (apiError) {
    st.innerHTML = '<i style="background:#b96c48"></i> Gagal memuat API';
    st.title = apiError;
  } else {
    st.innerHTML = '<i style="background:#9bab9e"></i> Memuat data API…';
  }
  if (id === "explorer") {
    renderTable();
    return;
  }
  if (id === "method") return;
  if (id === "map") {
    drawMap().catch(console.error);
    return;
  }
  const s = ["asal", "tujuan"].includes(id) ? id : filtersState.side,
    r = filtered(s),
    rank = D.rank(r),
    t = series(r),
    peak = [...t].sort((a, b) => b[1] - a[1])[0],
    top = rank[0];
  if (r.length) {
    plot(
      "trend",
      [
        {
          type: "scatter",
          mode: "lines+markers",
          x: t.map((x) => x[0]),
          y: t.map((x) => x[1]),
          line: { color: palette[0], width: 3 },
          fill: "tozeroy",
          fillcolor: "#b9e6d555",
          hovertemplate: "%{x}<br>%{y:,} perjalanan<extra></extra>",
        },
      ],
      { yaxis: { ...layout.yaxis, tickformat: "~s", rangemode: "tozero" } },
      `Puncak perjalanan: ${peak[0]}`,
      `${fmt(peak[1])} perjalanan pada periode tertinggi dalam filter aktif.`,
    );
    let subset = rank.slice(0, 5),
      other = D.sum(r) - subset.reduce((a, x) => a + x[1], 0);
    if (other > 0) subset.push(["Lainnya", other]);
    plot(
      "share",
      [
        {
          type: "pie",
          hole: 0.68,
          labels: subset.map((x) => x[0]),
          values: subset.map((x) => x[1]),
          marker: { colors: palette },
          textinfo: "percent",
          hovertemplate: "%{label}<br>%{value:,} perjalanan<extra></extra>",
        },
      ],
      {
        margin: { l: 0, r: 0, t: 5, b: 15 },
        showlegend: true,
        legend: { orientation: "h", font: { size: 9 }, y: -0.15 },
      },
      `${top[0]} memimpin kontribusi`,
      `${((100 * top[1]) / D.sum(r) || 0).toFixed(1)}% dari perjalanan tercatat pada perspektif ${s}.`,
    );
    let rr = rank.slice(0, 10).reverse();
    plot(
      "rank",
      [
        {
          type: "bar",
          orientation: "h",
          y: rr.map((x) => x[0]),
          x: rr.map((x) => x[1]),
          marker: {
            color: rr.map((_, i) =>
              i === rr.length - 1 ? palette[0] : palette[1],
            ),
          },
          hovertemplate: "%{y}<br>%{x:,}<extra></extra>",
        },
      ],
      {
        margin: { l: 120, r: 10, t: 10, b: 35 },
        xaxis: { ...layout.xaxis, tickformat: "~s", rangemode: "tozero" },
      },
      `${top[0]} berada di peringkat pertama`,
      `${fmt(top[1])} perjalanan; grafik memperlihatkan maksimal 10 provinsi.`,
    );
    plot(
      "tree",
      [
        {
          type: "treemap",
          labels: rank.map((x) => x[0]),
          parents: rank.map(() => ""),
          values: rank.map((x) => x[1]),
          marker: { colors: rank.map((_, i) => palette[i % palette.length]) },
          hovertemplate: "%{label}<br>%{value:,}<extra></extra>",
        },
      ],
      { margin: { l: 2, r: 2, t: 2, b: 2 } },
      `Komposisi ${rank.length} provinsi`,
      "Luas kotak sebanding dengan jumlah perjalanan tercatat.",
    );
    let provinces = rank.slice(0, 10).map((x) => x[0]);
    plot(
      "box",
      provinces.map((p, i) => ({
        type: "box",
        name: p,
        x: r.filter((x) => x.province === p).map((x) => x.value),
        orientation: "h",
        marker: { color: palette[i % palette.length] },
        boxpoints: "outliers",
      })),
      {
        margin: { l: 120, r: 10, t: 10, b: 40 },
        xaxis: { ...layout.xaxis, tickformat: "~s" },
      },
      "Variasi perjalanan pada provinsi teratas",
      "Box plot memperlihatkan distribusi observasi bulanan hingga 10 provinsi; bukan distribusi individu.",
    );
    let keys = t.map((x) => x[0]),
      map = new Map(
        r.map((x) => [
          `${x.province}|${x.year}-${String(x.month).padStart(2, "0")}`,
          x.value,
        ]),
      );
    plot(
      "heat",
      [
        {
          type: "heatmap",
          x: keys,
          y: rank.map((x) => x[0]),
          z: rank.map(([p]) => keys.map((k) => map.get(p + "|" + k) ?? null)),
          colorscale: [
            [0, "#ecf3e9"],
            [1, "#146e5c"],
          ],
          hoverongaps: false,
          hovertemplate: "%{y}<br>%{x}<br>%{z:,}<extra></extra>",
        },
      ],
      {
        margin: { l: 120, r: 20, t: 5, b: 45 },
        height: Math.max(300, rank.length * 15),
        yaxis: { ...layout.yaxis, autorange: "reversed" },
        xaxis: { ...layout.xaxis, type: "category" },
      },
      "Intensitas perjalanan per provinsi",
      "Warna lebih gelap menunjukkan volume lebih besar. Sel kosong tidak berarti nol.",
    );
  }
  if (id === "compare") {
    let a = filtered("asal"),
      b = filtered("tujuan");
    const bm = new Map(
        b.map((x) => [[x.year, x.month, x.province].join("|"), x]),
      ),
      matched = a.filter((x) =>
        bm.has([x.year, x.month, x.province].join("|")),
      ),
      other = matched.map((x) =>
        bm.get([x.year, x.month, x.province].join("|")),
      ),
      ar = new Map(D.rank(matched)),
      br = new Map(D.rank(other)),
      ps = [...ar.keys()].sort(
        (p, q) =>
          Math.max(ar.get(q), br.get(q)) - Math.max(ar.get(p), br.get(p)),
      );
    if (ps.length) {
      let ten = ps.slice(0, 10);
      plot(
        "compare",
        [
          {
            type: "bar",
            name: "Asal",
            x: ten,
            y: ten.map((p) => ar.get(p)),
            marker: { color: palette[0] },
          },
          {
            type: "bar",
            name: "Tujuan",
            x: ten,
            y: ten.map((p) => br.get(p)),
            marker: { color: palette[2] },
          },
        ],
        {
          barmode: "group",
          showlegend: true,
          legend: { orientation: "h" },
          margin: { l: 50, r: 10, t: 10, b: 100 },
          yaxis: { ...layout.yaxis, tickformat: "~s" },
        },
        "Perbandingan pada observasi yang sama",
        `${matched.length} pasangan provinsi-periode tersedia; maksimal 10 provinsi ditampilkan.`,
      );
      let max = Math.max(...ps.flatMap((p) => [ar.get(p), br.get(p)]));
      plot(
        "scatter",
        [
          {
            type: "scatter",
            mode: "markers",
            x: ps.map((p) => ar.get(p)),
            y: ps.map((p) => br.get(p)),
            text: ps,
            marker: { color: palette[0], size: 9 },
            hovertemplate:
              "%{text}<br>Asal %{x:,}<br>Tujuan %{y:,}<extra></extra>",
          },
          {
            type: "scatter",
            mode: "lines",
            x: [0, max],
            y: [0, max],
            line: { color: "#a0aaa4", dash: "dot" },
            hoverinfo: "skip",
          },
        ],
        {
          xaxis: { title: "Asal", tickformat: "~s", rangemode: "tozero" },
          yaxis: { title: "Tujuan", tickformat: "~s", rangemode: "tozero" },
        },
        "Asal dan tujuan per provinsi",
        "Garis diagonal menunjukkan volume yang sama. Selisih bukan arus migrasi atau rute wisata.",
      );
    }
  }
}
function redraw() {
  const active = document.activeElement?.dataset?.filter;
  render(current);
  if (active)
    view
      .querySelector(`[data-filter="${active}"]`)
      ?.focus({ preventScroll: true });
}
function renderTable() {
  let all = filtered(filtersState.side).filter((r) =>
      r.province.toLowerCase().includes(search.toLowerCase()),
    ),
    pages = Math.max(1, Math.ceil(all.length / 15));
  tablePage = Math.max(0, Math.min(pages - 1, tablePage));
  document.getElementById("table-count").textContent =
    fmt(all.length) + " baris";
  document.getElementById("table-page").textContent =
    `${tablePage + 1} / ${pages}`;
  document.getElementById("table-rows").innerHTML =
    all
      .slice(tablePage * 15, tablePage * 15 + 15)
      .map(
        (r) =>
          `<tr><td>${r.year}</td><td>${D.months[r.month - 1]}</td><td>${esc(r.province)}</td><td>${fmt(r.value)}</td></tr>`,
      )
      .join("") ||
    `<tr><td colspan="4">${apiError ? esc(apiError) : "Memuat data…"}</td></tr>`;
  view.querySelector("[data-prev]").disabled = tablePage === 0;
  view.querySelector("[data-next]").disabled = tablePage === pages - 1;
}
function download(name, text) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([text], { type: "text/csv;charset=utf-8" }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 500);
}
view.addEventListener("change", (e) => {
  let k = e.target.dataset.filter;
  if (k) {
    filtersState[k] = ["from", "to"].includes(k)
      ? +e.target.value
      : e.target.value;
    if (filtersState.from > filtersState.to) {
      if (k === "from") filtersState.to = filtersState.from;
      else filtersState.from = filtersState.to;
    }
    redraw();
  } else if (e.target.id === "map-scale") {
    WisnuMap.scale = e.target.value;
    drawMap().catch(console.error);
  } else if (e.target.id === "table-side") {
    filtersState.side = e.target.value;
    tablePage = 0;
    renderTable();
  }
});
view.addEventListener("input", (e) => {
  if (e.target.id === "search") {
    search = e.target.value;
    tablePage = 0;
    renderTable();
  }
});
view.addEventListener("click", (e) => {
  let b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.province) selectProvince(b.dataset.province);
  if (b.hasAttribute("data-reset")) {
    filtersState = {
      year: "all",
      from: 1,
      to: 12,
      province: "all",
      side: "tujuan",
    };
    redraw();
  }
  if (b.hasAttribute("data-prev")) {
    tablePage--;
    renderTable();
  }
  if (b.hasAttribute("data-next")) {
    tablePage++;
    renderTable();
  }
  if (b.hasAttribute("data-export"))
    download(
      "wisnus_" + filtersState.side + ".csv",
      "tahun,bulan,provinsi,jumlah_perjalanan\n" +
        filtered(filtersState.side)
          .filter((r) =>
            r.province.toLowerCase().includes(search.toLowerCase()),
          )
          .map((r) =>
            [
              r.year,
              r.month,
              '"' + r.province.replaceAll('"', '""') + '"',
              r.value,
            ].join(","),
          )
          .join("\n"),
    );
});
const start = layouts[location.hash.slice(1)]
  ? location.hash.slice(1)
  : "overview";
requested = start;
render(start);
const reveal = document.getElementById("reveal");
if (mq.matches) reveal.remove();
else {
  reveal.addEventListener("animationend", () => reveal.remove(), {
    once: true,
  });
  setTimeout(() => reveal.remove(), 1400);
}
D.load()
  .then(() => {
    apiError = "";
    redraw();
  })
  .catch((e) => {
    apiError = e.message;
    redraw();
  });
