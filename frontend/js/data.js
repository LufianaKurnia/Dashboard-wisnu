"use strict";
window.WisnuData = (() => {
  const months = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];
  const store = { asal: [], tujuan: [] };
  const sum = (r) => r.reduce((a, x) => a + x.value, 0);
  const rank = (r) =>
    Object.entries(
      r.reduce(
        (o, x) => ((o[x.province] = (o[x.province] || 0) + x.value), o),
        Object.create(null),
      ),
    ).sort((a, b) => b[1] - a[1]);
  function validate(records) {
    if (!Array.isArray(records))
      throw Error("Respons API harus berupa records array.");
    const seen = new Set();
    return records.map((r) => {
      if (
        !Number.isInteger(r.year) ||
        r.year < 1900 ||
        r.year > 2100 ||
        !Number.isInteger(r.month) ||
        r.month < 1 ||
        r.month > 12 ||
        typeof r.province !== "string" ||
        !r.province.trim() ||
        r.province.trim().toUpperCase() === "INDONESIA" ||
        !Number.isSafeInteger(r.value) ||
        r.value < 0
      )
        throw Error("Record API tidak valid.");
      const province = r.province.trim().toUpperCase(),
        key = [r.year, r.month, province].join("|");
      if (seen.has(key)) throw Error("Record API duplikat.");
      seen.add(key);
      return { ...r, province };
    });
  }
  const base = "https://dashboard-wisnu.vercel.app";
  async function request(path, options = {}) {
    const r = await fetch(base + path, {
      ...options,
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok)
      throw Error(
        "API HTTP " +
          r.status +
          (r.status === 500 ? " — periksa koneksi database backend." : ""),
      );
    return r.json();
  }
  function adaptDashboard(response) {
    if (!response || !Array.isArray(response.data))
      throw Error("Respons /api/dashboard tidak memiliki array data.");
    const groups = { asal: [], tujuan: [] };
    for (const r of response.data) {
      if (
        typeof r.provinsi !== "string" ||
        !r.provinsi.trim() ||
        !Number.isInteger(r.tahun) ||
        !Number.isInteger(r.bulan) ||
        r.bulan < 1 ||
        r.bulan > 12
      )
        throw Error("Dimensi record API tidak valid.");
      const province = r.provinsi.trim().toUpperCase();
      if (province === "INDONESIA") continue;
      for (const side of ["asal", "tujuan"]) {
        const key = "jumlah_perjalanan_" + side;
        if (!Object.prototype.hasOwnProperty.call(r, key))
          throw Error("Kolom API tidak ditemukan: " + key);
        const value = r[key];
        if (value === null) continue;
        groups[side].push({ year: r.tahun, month: r.bulan, province, value });
      }
    }
    return { asal: validate(groups.asal), tujuan: validate(groups.tujuan) };
  }
  async function load() {
    const response = await request("/api/dashboard");
    const { asal, tujuan } = adaptDashboard(response);
    store.asal = asal;
    store.tujuan = tujuan;
  }

  return {
    months,
    store,
    sum,
    rank,
    validate,
    adaptDashboard,
    request,
    load,
    get base() {
      return base;
    },
  };
})();
