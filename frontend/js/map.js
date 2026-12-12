"use strict";
window.WisnuMap = (() => {
  const url = "assets/indonesia-38-provinsi.geojson";
  let geo = null,
    pending = null,
    scale = "log";

  function loadGeo() {
    if (!pending)
      pending = fetch(url)
        .then((r) => {
          if (!r.ok) throw Error("GeoJSON HTTP " + r.status);
          return r.json();
        })
        .then((g) => (geo = g))
        .catch((e) => {
          pending = null;
          throw e;
        });
    return pending;
  }

  const short = (n) =>
    new Intl.NumberFormat("id-ID", {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(n);

  // Skala log: warna dihitung dari log10, label colorbar tetap angka asli.
  function colorValues(values) {
    const log = scale === "log",
      z = log ? values.map(Math.log10) : values,
      min = Math.min(...z),
      max = Math.max(...z),
      ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => min + t * (max - min));
    return {
      z,
      colorbar: {
        tickvals: ticks,
        ticktext: ticks.map((t) => short(log ? 10 ** t : t)),
      },
    };
  }

  // Plotly selalu mengunduh peta dunia dari cdn.plot.ly untuk trace geo,
  // walau batas wilayahnya sudah dari GeoJSON. Isi cache-nya dengan topologi
  // kosong agar peta tidak bergantung pada server luar.
  function skipWorldBasemap() {
    const assets = (window.PlotlyGeoAssets ||= { topojson: {} });
    assets.topojson.world_110m ||= {
      type: "Topology",
      arcs: [],
      objects: {},
    };
  }

  function traces(rank, selected) {
    skipWorldBasemap();
    const ranked = rank.filter(([, v]) => v > 0),
      names = geo.features.map((f) => f.properties.provinsi),
      has = new Set(ranked.map(([p]) => p)),
      total = ranked.reduce((a, [, v]) => a + v, 0),
      { z, colorbar } = colorValues(ranked.map(([, v]) => v)),
      base = {
        type: "choropleth",
        geojson: geo,
        featureidkey: "properties.provinsi",
      },
      line = { color: "#ffffff", width: 0.7 },
      flat = (color) => ({
        colorscale: [
          [0, color],
          [1, color],
        ],
        showscale: false,
      });
    const result = [
      {
        ...base,
        ...flat("#dfe3df"),
        locations: names.filter((p) => !has.has(p)),
        z: names.filter((p) => !has.has(p)).map(() => 0),
        marker: { line },
        hovertemplate:
          "<b>%{location}</b><br>Data tidak tersedia<extra></extra>",
      },
      {
        ...base,
        locations: ranked.map(([p]) => p),
        z,
        customdata: ranked.map(([, v], i) => [v, i + 1, (100 * v) / total]),
        colorscale: [
          [0, "#e6f2e4"],
          [0.5, "#64ab94"],
          [1, "#0b4236"],
        ],
        marker: { line },
        colorbar: {
          ...colorbar,
          orientation: "h",
          thickness: 10,
          len: 0.7,
          y: 0,
          yanchor: "top",
        },
        hovertemplate:
          "<b>%{location}</b><br>%{customdata[0]:,} perjalanan<br>Peringkat %{customdata[1]}<br>%{customdata[2]:.1f}% dari total<extra></extra>",
      },
    ];
    if (names.includes(selected))
      result.push({
        ...base,
        ...flat("rgba(0,0,0,0)"),
        locations: [selected],
        z: [0],
        marker: { line: { color: "#f08a4b", width: 3 } },
        hoverinfo: "skip",
      });
    return result;
  }

  return {
    loadGeo,
    traces,
    get geo() {
      return geo;
    },
    get scale() {
      return scale;
    },
    set scale(v) {
      scale = v === "linear" ? "linear" : "log";
    },
  };
})();
