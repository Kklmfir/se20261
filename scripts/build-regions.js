#!/usr/bin/env node
/* ============================================================
   Let Me Cook — region data generator
   ------------------------------------------------------------
   Rebuilds assets/js/regions.js from public sources:

     provinces + regencies  Kemendagri, via the emsifa mirror
                            https://www.emsifa.com/api-wilayah-indonesia/api
     districts + postal     https://github.com/pentagonal/Indonesia-Postal-Code

   Usage
     node scripts/build-regions.js

   The output is committed so the app needs no network at runtime and
   no third-party API is called per keystroke.
   ============================================================ */
"use strict";

const fs = require("fs");
const path = require("path");

const EMSIFA = "https://www.emsifa.com/api-wilayah-indonesia/api";
const POSTAL =
  "https://raw.githubusercontent.com/pentagonal/Indonesia-Postal-Code/master/Json/postal_array.json";
const OUT = path.join(__dirname, "..", "assets", "js", "regions.js");

/* ---------------------------------------------------------- helpers */
function titleCase(name) {
  return String(name)
    .toLowerCase()
    .split(/\s+/)
    .map(function (w) {
      return w === "dki" || w === "di" ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(" ");
}

/* The postal dataset spells some regencies differently from Kemendagri.
   Keyed by the normalised postal name -> normalised regency name. */
const ALIASES = {
  BANJARBARU: "KOTA BARU",
  BANYUASIN: "BANYU ASIN",
  "BAU BAU": "BAU BAU",
  KARANGASEM: "KARANG ASEM",
  "KEPULAUAN SIAU TAGULANDANG BIARO": "SIAU TAGULANDANG BIARO",
  KOTABARU: "KOTA BARU",
  "LIMA PULUH KOTO": "LIMA PULUH KOTA",
  "MUKO MUKO": "MUKO MUKO",
  "PADANG SIDEMPUAN": "PADANG SIDEMPUAN",
  "PANGKAJENE KEPULAUAN": "PANGKAJENE DAN KEPULAUAN",
  "SIDENRENG RAPPANG RAPANG": "SIDENRENG RAPPANG",
  SUNGAIPENUH: "SUNGAI PENUH",
  SELAYAR: "KEPULAUAN SELAYAR",
  "TULANG BAWANG": "TULANG BAWANG",
  /* The dataset does not split Kabupaten and Kota Bekasi; both carry the
     same districts, so the list is attached to each. */
  BEKASI: "BEKASI",
};

function normalise(name) {
  return String(name || "")
    .toUpperCase()
    .replace(/\(.*?\)/g, " ")
    .replace(/\b(KABUPATEN|KAB|KOTA|ADM|ADMINISTRASI)\b/g, " ")
    .replace(/[^A-Z0-9 ]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .join(" ");
}

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("GET " + url + " -> " + res.status);
  return res.json();
}

/* ------------------------------------------------------------- main */
async function main() {
  console.log("Fetching provinces…");
  const provincesRaw = await getJson(EMSIFA + "/provinces.json");
  const provinces = provincesRaw.map(function (p) {
    return { id: String(p.id), name: titleCase(p.name) };
  });

  console.log("Fetching regencies…");
  const regencies = [];
  for (const p of provincesRaw) {
    const rows = await getJson(EMSIFA + "/regencies/" + p.id + ".json");
    for (const r of rows) {
      regencies.push({ id: String(r.id), p: String(p.id), name: titleCase(r.name) });
    }
  }

  console.log("Fetching postal codes (13 MB)…");
  const postalRows = await getJson(POSTAL);

  /* normalised regency name -> every regency that matches it */
  const byName = new Map();
  for (const r of regencies) {
    const key = normalise(r.name);
    if (!byName.has(key)) byName.set(key, []);
    byName.get(key).push(r);
  }

  /* regency id -> { district: Set(postal code) } */
  const data = new Map();
  let skipped = 0;

  for (const row of postalRows) {
    const key = normalise(row.city);
    const matches = byName.get(ALIASES[key] || key);
    if (!matches) {
      skipped += 1;
      continue;
    }
    const district = titleCase(normalise(row.sub_district));
    for (const reg of matches) {
      if (!data.has(reg.id)) data.set(reg.id, new Map());
      const districts = data.get(reg.id);
      if (!districts.has(district)) districts.set(district, new Set());
      districts.get(district).add(String(row.postal_code));
    }
  }

  const postal = {};
  for (const [regId, districts] of data) {
    postal[regId] = {};
    for (const [district, codes] of districts) {
      postal[regId][district] = Array.from(codes).sort();
    }
  }

  const payload = { provinces: provinces, regencies: regencies, postal: postal };
  const json = JSON.stringify(payload, null, 0);

  const header = `/* ============================================================
   Let Me Cook — Indonesian region data
   ------------------------------------------------------------
   GENERATED FILE. Do not edit by hand.

   Contents
     provinces : ${provinces.length} provinces
     regencies : ${regencies.length} regencies (kabupaten / kota),
                 each carrying its province id in \`p\`
     postal    : regency id -> district (kecamatan) -> postal codes

   Sources
     Kemendagri wilayah, via the emsifa mirror:
       ${EMSIFA}
     Postal codes:
       ${POSTAL}

   Why local: every lookup must work offline and without a network
   round-trip per keystroke. ~239 KB raw, ~67 KB gzipped.

   Regenerate with:  node scripts/build-regions.js
   ============================================================ */
window.LMC_REGIONS = `;

  fs.writeFileSync(OUT, header + json + ";\n", "utf8");

  const districts = Object.values(postal).reduce(function (n, d) {
    return n + Object.keys(d).length;
  }, 0);

  console.log("Wrote " + path.relative(process.cwd(), OUT));
  console.log("  provinces " + provinces.length + " | regencies " + regencies.length);
  console.log("  regencies with postal data " + Object.keys(postal).length);
  console.log("  districts " + districts + " | postal rows skipped " + skipped);
}

main().catch(function (err) {
  console.error("Failed:", err.message);
  process.exit(1);
});