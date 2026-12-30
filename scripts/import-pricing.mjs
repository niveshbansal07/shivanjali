/**
 * Pricing Catalogue Validator & CSV Importer — Shivanjali Wellness
 *
 * Uses Node.js built-in modules ONLY (zero external npm dependencies).
 *
 * Usage:
 *   node scripts/import-pricing.mjs --validate
 *       Validate existing data/services.json, data/packages.json, data/memberships.json.
 *
 *   node scripts/import-pricing.mjs --input <csv-dir> [--validate | --dry-run]
 *       Parse & validate exported UTF-8 CSV sheets (services.csv, packages.csv,
 *       memberships.csv, offers.csv). Writes data/*.json ONLY when all checks pass
 *       and neither --validate nor --dry-run is set.
 *
 * Limitation:
 *   Binary .xlsx files cannot be parsed directly without third-party dependencies.
 *   Export Excel workbook tabs as CSV UTF-8 (.csv) into a staging directory
 *   before running --input. Never fabricates missing prices or durations.
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "..", "data");

const CANONICAL_CATEGORIES = new Map([
  ["ladies-salon", { id: "ladies-salon", name: "Ladies Salon", url: "/ladies-salon/" }],
  ["mens-salon", { id: "mens-salon", name: "Men's Salon", url: "/mens-salon/" }],
  ["hair-treatment", { id: "hair-treatment", name: "Hair Treatment", url: "/hair-treatment/" }],
  ["makeup", { id: "makeup", name: "Makeup Services", url: "/makeup/" }],
  ["bridal-makeup", { id: "bridal-makeup", name: "Bridal Makeup", url: "/bridal-makeup/" }],
  ["facial", { id: "facial", name: "Facial Services", url: "/facial/" }],
  ["skin-treatment", { id: "skin-treatment", name: "Skin Treatment", url: "/skin-treatment/" }],
  ["spa-wellness", { id: "spa-wellness", name: "Spa & Wellness", url: "/spa-wellness/" }],
  ["kids-salon", { id: "kids-salon", name: "Kids Salon & Spa", url: "/services/#kids-salon" }],
]);

const CATEGORY_ALIASES = new Map([
  ["ladies salon", "ladies-salon"],
  ["ladies", "ladies-salon"],
  ["beauty treat", "ladies-salon"],
  ["salon for her", "ladies-salon"],
  ["men's salon", "mens-salon"],
  ["mens salon", "mens-salon"],
  ["men's", "mens-salon"],
  ["salon for him", "mens-salon"],
  ["hair treatment", "hair-treatment"],
  ["hair treatments", "hair-treatment"],
  ["hair services", "hair-treatment"],
  ["scalp & hair treat", "hair-treatment"],
  ["makeup", "makeup"],
  ["makeup services", "makeup"],
  ["make-up treat", "makeup"],
  ["bridal makeup", "bridal-makeup"],
  ["facial", "facial"],
  ["facial services", "facial"],
  ["skin treatment", "skin-treatment"],
  ["skin treatments", "skin-treatment"],
  ["spa & wellness", "spa-wellness"],
  ["spa and wellness", "spa-wellness"],
  ["traditional ayurvedic therapy", "spa-wellness"],
  ["little angels spa & salon", "kids-salon"],
  ["kids salon", "kids-salon"],
]);

const VALID_STATUSES = new Set(["active", "inactive", "seasonal", "unavailable"]);

function normalizeCategory(raw) {
  if (typeof raw !== "string") return null;
  const cleaned = raw.trim().toLowerCase();
  if (CANONICAL_CATEGORIES.has(cleaned)) return cleaned;
  return CATEGORY_ALIASES.get(cleaned) || null;
}

function parseStrictPrice(raw, label, errors) {
  if (raw === null || raw === undefined) {
    errors.push(`${label}: missing required price.`);
    return null;
  }
  const str = String(raw).trim();
  if (!str) {
    errors.push(`${label}: empty price value.`);
    return null;
  }
  // Allow optional INR symbol or commas in CSV numeric input, reject text like "TBD" or negative numbers
  const numericText = str.replace(/^[₹\s]+/u, "").replace(/,/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(numericText)) {
    errors.push(`${label}: invalid numeric price "${str}".`);
    return null;
  }
  const value = Number(numericText);
  if (!Number.isFinite(value) || value <= 0) {
    errors.push(`${label}: price must be greater than 0 (received "${str}").`);
    return null;
  }
  return value;
}

function parseOptionalDuration(raw, label, errors) {
  if (raw === null || raw === undefined) return null;
  const str = String(raw).trim();
  if (!str) return null; // Optional — never assume a duration
  if (/^not clearly specified$/i.test(str)) return null; // Marked unclear in source workbook
  const match = str.match(/^(\d+)(?:\s*(?:min|mins|minutes))?$/i);
  if (!match) {
    errors.push(`${label}: invalid optional duration "${str}" (expected integer minutes, e.g. 45).`);
    return null;
  }
  const mins = Number(match[1]);
  if (!Number.isInteger(mins) || mins <= 0) {
    errors.push(`${label}: duration must be a positive integer (received "${str}").`);
    return null;
  }
  return mins;
}

function parseStatus(raw, label, errors) {
  if (raw === null || raw === undefined || String(raw).trim() === "") {
    errors.push(`${label}: missing availability/status.`);
    return null;
  }
  const val = String(raw).trim().toLowerCase();
  if (!VALID_STATUSES.has(val)) {
    errors.push(`${label}: invalid status "${raw}" (expected active, inactive, seasonal, or unavailable).`);
    return null;
  }
  return val;
}

function parseIsoDate(raw, label, errors) {
  const str = String(raw || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    errors.push(`${label}: invalid date "${str}" (expected YYYY-MM-DD).`);
    return null;
  }
  const date = new Date(`${str}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== str) {
    errors.push(`${label}: nonexistent calendar date "${str}".`);
    return null;
  }
  return str;
}

/**
 * Dependency-free RFC 4180 UTF-8 CSV parser.
 * Strips optional UTF-8 BOM and preserves Unicode characters.
 */
function parseCsv(content) {
  const text = content.replace(/^\uFEFF/, "");
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      i += 1;
    } else if (ch === "\n" || ch === "\r") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  // Filter trailing completely blank lines
  return rows.filter((r) => r.some((cell) => cell.trim() !== ""));
}

function readCsvSheet(filePath, requiredColumns, errors) {
  if (!fs.existsSync(filePath)) {
    errors.push(`Missing CSV sheet: ${path.basename(filePath)}`);
    return [];
  }

  const raw = fs.readFileSync(filePath, "utf8");
  const rows = parseCsv(raw);
  if (rows.length === 0) {
    errors.push(`${path.basename(filePath)}: empty CSV file (header row required).`);
    return [];
  }

  const headers = rows[0].map((h) => h.trim());
  const headerIndex = new Map();
  headers.forEach((h, idx) => {
    if (h) headerIndex.set(h.toLowerCase(), idx);
  });

  for (const col of requiredColumns) {
    if (!headerIndex.has(col.toLowerCase())) {
      errors.push(`${path.basename(filePath)}: missing mandatory column "${col}".`);
    }
  }

  if (errors.length > 0 && requiredColumns.some((c) => !headerIndex.has(c.toLowerCase()))) {
    return [];
  }

  const records = [];
  for (let r = 1; r < rows.length; r += 1) {
    const line = rows[r];
    const obj = { __rowNumber: r + 1 };
    headers.forEach((h, idx) => {
      if (h) obj[h.toLowerCase()] = (line[idx] ?? "").trim();
    });
    records.push(obj);
  }
  return records;
}

function importFromCsvDir(inputDir, writeFiles) {
  if (!fs.existsSync(inputDir)) {
    console.error(`[ERROR] Input path does not exist: ${inputDir}`);
    process.exitCode = 1;
    return;
  }

  if (fs.statSync(inputDir).isFile() && inputDir.toLowerCase().endsWith(".xlsx")) {
    console.error(
      "[ERROR] Binary .xlsx files cannot be parsed directly without third-party npm packages.\n" +
        "Export the workbook tabs (services.csv, packages.csv, memberships.csv, offers.csv) as CSV UTF-8 into a folder and pass --input <folder>."
    );
    process.exitCode = 1;
    return;
  }

  const errors = [];

  const serviceRows = readCsvSheet(
    path.join(inputDir, "services.csv"),
    ["Service ID", "Service Name", "Category", "Price", "Availability/status"],
    errors
  );
  const packageRows = readCsvSheet(
    path.join(inputDir, "packages.csv"),
    ["Package ID", "Package Name", "Included Services", "Price", "Availability/status"],
    errors
  );
  const membershipRows = readCsvSheet(
    path.join(inputDir, "memberships.csv"),
    ["Membership ID", "Membership Name", "Price", "Benefits", "Validity", "Terms/conditions", "Availability/status"],
    errors
  );
  const offerRows = readCsvSheet(
    path.join(inputDir, "offers.csv"),
    ["Offer ID", "Offer Name", "Applicable Services/Packages", "Discount/value", "Start Date", "End Date", "Terms/conditions", "Availability/status"],
    errors
  );

  // 1. Transform & validate Services
  const serviceIds = new Set();
  const usedCategoryIds = new Set();
  const services = [];

  for (const row of serviceRows) {
    const label = `services.csv row ${row.__rowNumber}`;
    const id = row["service id"];
    const name = row["service name"];
    if (!id) errors.push(`${label}: missing Service ID.`);
    if (!name) errors.push(`${label}: missing Service Name.`);
    if (id) {
      const key = id.toLowerCase();
      if (serviceIds.has(key)) errors.push(`${label}: duplicate Service ID "${id}".`);
      serviceIds.add(key);
    }

    const categoryId = normalizeCategory(row["category"]);
    if (!categoryId) {
      errors.push(`${label}: unknown Category "${row["category"] || ""}".`);
    } else {
      usedCategoryIds.add(categoryId);
    }

    const price = parseStrictPrice(row["price"], label, errors);
    const durationMinutes = parseOptionalDuration(row["duration"], label, errors);
    const status = parseStatus(row["availability/status"], label, errors);

    services.push({
      id,
      name,
      categoryId,
      description: row["description"] || null,
      durationMinutes,
      price,
      status,
      isActive: status === "active" || status === "seasonal",
    });
  }

  // 2. Transform & validate Packages
  const packageIds = new Set();
  const packages = [];

  for (const row of packageRows) {
    const label = `packages.csv row ${row.__rowNumber}`;
    const id = row["package id"];
    const name = row["package name"];
    if (!id) errors.push(`${label}: missing Package ID.`);
    if (!name) errors.push(`${label}: missing Package Name.`);
    if (id) {
      const key = id.toLowerCase();
      if (packageIds.has(key)) errors.push(`${label}: duplicate Package ID "${id}".`);
      packageIds.add(key);
    }

    const includedRaw = row["included services"] || "";
    const includedServices = includedRaw
      .split("|")
      .map((s) => s.trim())
      .filter(Boolean);
    if (includedServices.length === 0) {
      errors.push(`${label}: Included Services must list at least one Service ID.`);
    } else {
      for (const refId of includedServices) {
        if (!serviceIds.has(refId.toLowerCase())) {
          errors.push(`${label}: Included Service ID "${refId}" does not exist in services.csv.`);
        }
      }
    }

    const price = parseStrictPrice(row["price"], label, errors);
    const status = parseStatus(row["availability/status"], label, errors);

    packages.push({
      id,
      name,
      includedServices,
      price,
      validity: row["validity"] || null,
      terms: row["terms/conditions"] || null,
      status,
      isActive: status === "active" || status === "seasonal",
    });
  }

  // 3. Transform & validate Memberships
  const membershipIds = new Set();
  const memberships = [];

  for (const row of membershipRows) {
    const label = `memberships.csv row ${row.__rowNumber}`;
    const id = row["membership id"];
    const name = row["membership name"];
    if (!id) errors.push(`${label}: missing Membership ID.`);
    if (!name) errors.push(`${label}: missing Membership Name.`);
    if (id) {
      const key = id.toLowerCase();
      if (membershipIds.has(key)) errors.push(`${label}: duplicate Membership ID "${id}".`);
      membershipIds.add(key);
    }

    const price = parseStrictPrice(row["price"], label, errors);
    const benefits = (row["benefits"] || "")
      .split("|")
      .map((b) => b.trim())
      .filter(Boolean);
    if (benefits.length === 0) {
      errors.push(`${label}: Benefits column cannot be empty.`);
    }
    const validity = row["validity"];
    if (!validity) errors.push(`${label}: Validity is required.`);
    const terms = row["terms/conditions"];
    if (!terms) errors.push(`${label}: Terms/conditions is required.`);
    const status = parseStatus(row["availability/status"], label, errors);

    memberships.push({
      id,
      name,
      price,
      benefits,
      validity,
      terms,
      status,
      isActive: status === "active" || status === "seasonal",
    });
  }

  // 4. Transform & validate Offers
  const offerIds = new Set();
  const offers = [];

  for (const row of offerRows) {
    const label = `offers.csv row ${row.__rowNumber}`;
    const id = row["offer id"];
    const name = row["offer name"];
    if (!id) errors.push(`${label}: missing Offer ID.`);
    if (!name) errors.push(`${label}: missing Offer Name.`);
    if (id) {
      const key = id.toLowerCase();
      if (offerIds.has(key)) errors.push(`${label}: duplicate Offer ID "${id}".`);
      offerIds.add(key);
    }

    const applicableRaw = row["applicable services/packages"] || "";
    const applicableTargets = applicableRaw
      .split("|")
      .map((s) => s.trim())
      .filter(Boolean);
    if (applicableTargets.length === 0) {
      errors.push(`${label}: Applicable Services/Packages cannot be empty.`);
    } else {
      for (const target of applicableTargets) {
        const key = target.toLowerCase();
        if (key !== "all" && !serviceIds.has(key) && !packageIds.has(key)) {
          errors.push(
            `${label}: Applicable target "${target}" not found in services.csv or packages.csv.`
          );
        }
      }
    }

    const discountValue = row["discount/value"];
    if (!discountValue) errors.push(`${label}: Discount/value is required.`);
    const startDate = parseIsoDate(row["start date"], `${label} Start Date`, errors);
    const endDate = parseIsoDate(row["end date"], `${label} End Date`, errors);
    if (startDate && endDate && endDate < startDate) {
      errors.push(`${label}: End Date (${endDate}) cannot precede Start Date (${startDate}).`);
    }
    const terms = row["terms/conditions"];
    if (!terms) errors.push(`${label}: Terms/conditions is required.`);
    const status = parseStatus(row["availability/status"], label, errors);

    offers.push({
      id,
      name,
      applicableTargets,
      discountValue,
      startDate,
      endDate,
      terms,
      status,
      isActive: status === "active" || status === "seasonal",
    });
  }

  if (errors.length > 0) {
    console.error(`[FAILED] ${errors.length} validation error(s) found. No files were overwritten.`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exitCode = 1;
    return;
  }

  const today = new Date().toISOString().slice(0, 10);
  const categories = Array.from(usedCategoryIds).map((id) => CANONICAL_CATEGORIES.get(id));

  const servicesPayload = {
    status: "IMPORTED",
    currency: "INR",
    currencySymbol: "₹",
    lastUpdated: today,
    categories,
    items: services,
  };
  const packagesPayload = {
    status: "IMPORTED",
    currency: "INR",
    currencySymbol: "₹",
    lastUpdated: today,
    items: packages,
    offers,
  };
  const membershipsPayload = {
    status: "IMPORTED",
    currency: "INR",
    currencySymbol: "₹",
    lastUpdated: today,
    tiers: memberships,
    giftCards: [],
  };

  if (!writeFiles) {
    console.log(
      `[DRY-RUN OK] Validated ${services.length} services, ${packages.length} packages, ${memberships.length} memberships, ${offers.length} offers. No files modified.`
    );
    return;
  }

  writeJsonAtomically(path.join(DATA_DIR, "services.json"), servicesPayload);
  writeJsonAtomically(path.join(DATA_DIR, "packages.json"), packagesPayload);
  writeJsonAtomically(path.join(DATA_DIR, "memberships.json"), membershipsPayload);
  console.log(
    `[IMPORTED] Wrote services.json (${services.length}), packages.json (${packages.length} + ${offers.length} offers), memberships.json (${memberships.length}).`
  );
}

function writeJsonAtomically(targetPath, payload) {
  const serialized = `${JSON.stringify(payload, null, 2)}\n`;
  JSON.parse(serialized);
  const tmpPath = `${targetPath}.tmp`;
  fs.writeFileSync(tmpPath, serialized, "utf8");
  fs.renameSync(tmpPath, targetPath);
}

function validateExistingJsonFiles() {
  const errors = [];
  const files = {
    "services.json": ["status", "currency", "currencySymbol", "categories", "items"],
    "packages.json": ["status", "currency", "currencySymbol", "items", "offers"],
    "memberships.json": ["status", "currency", "currencySymbol", "tiers", "giftCards"],
  };

  const loaded = {};
  for (const [filename, keys] of Object.entries(files)) {
    const filePath = path.join(DATA_DIR, filename);
    if (!fs.existsSync(filePath)) {
      errors.push(`Missing data file: data/${filename}`);
      continue;
    }
    let parsed;
    try {
      parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
    } catch (err) {
      errors.push(`Invalid JSON in data/${filename}: ${err.message}`);
      continue;
    }
    for (const k of keys) {
      if (!(k in parsed)) {
        errors.push(`data/${filename} missing required key "${k}".`);
      }
    }
    loaded[filename] = parsed;
    console.log(`[OK] ${filename} | status=${parsed.status} | currency=${parsed.currency}`);
  }

  // Validate populated item contracts if any rows exist
  const svc = loaded["services.json"];
  const serviceIds = new Set();
  if (svc && Array.isArray(svc.items)) {
    svc.items.forEach((item, idx) => {
      const label = `services.json items[${idx}]`;
      if (!item.id) errors.push(`${label}: missing id.`);
      else {
        const key = String(item.id).toLowerCase();
        if (serviceIds.has(key)) errors.push(`${label}: duplicate id "${item.id}".`);
        serviceIds.add(key);
      }
      if (!item.name) errors.push(`${label}: missing name.`);
      if (!normalizeCategory(item.categoryId)) {
        errors.push(`${label}: invalid categoryId "${item.categoryId}".`);
      }
      if (item.price === null && (item.priceNote || (typeof item.priceLabel === "string" && item.priceLabel.trim()))) {
        // Variable prices and discount-only offers have no fixed amount.
      } else if (typeof item.price !== "number" || !Number.isFinite(item.price) || item.price <= 0) {
        errors.push(`${label}: invalid numeric price "${item.price}".`);
      }
      if (
        item.durationMinutes !== null &&
        item.durationMinutes !== undefined &&
        (!Number.isInteger(item.durationMinutes) || item.durationMinutes <= 0)
      ) {
        errors.push(`${label}: invalid durationMinutes "${item.durationMinutes}".`);
      }
    });
  }

  const pkg = loaded["packages.json"];
  const packageIds = new Set();
  if (pkg && Array.isArray(pkg.items)) {
    pkg.items.forEach((item, idx) => {
      const label = `packages.json items[${idx}]`;
      if (!item.id) errors.push(`${label}: missing id.`);
      else {
        const key = String(item.id).toLowerCase();
        if (packageIds.has(key)) errors.push(`${label}: duplicate id "${item.id}".`);
        packageIds.add(key);
      }
      if (!item.name) errors.push(`${label}: missing name.`);
      if (typeof item.price !== "number" || !Number.isFinite(item.price) || item.price <= 0) {
        errors.push(`${label}: invalid numeric price "${item.price}".`);
      }
    });
  }

  const mem = loaded["memberships.json"];
  const memIds = new Set();
  if (mem && Array.isArray(mem.tiers)) {
    mem.tiers.forEach((item, idx) => {
      const label = `memberships.json tiers[${idx}]`;
      if (!item.id) errors.push(`${label}: missing id.`);
      else {
        const key = String(item.id).toLowerCase();
        if (memIds.has(key)) errors.push(`${label}: duplicate id "${item.id}".`);
        memIds.add(key);
      }
      if (!item.name) errors.push(`${label}: missing name.`);
      if (item.price === null) {
        if (!item.priceLabel || !String(item.priceLabel).trim()) {
          errors.push(`${label}: missing priceLabel when numeric price is null.`);
        }
      } else if (typeof item.price !== "number" || !Number.isFinite(item.price) || item.price <= 0) {
        errors.push(`${label}: invalid numeric price "${item.price}".`);
      }
    });
  }

  if (mem && Array.isArray(mem.giftCards)) {
    mem.giftCards.forEach((gc, idx) => {
      const label = `memberships.json giftCards[${idx}]`;
      if (!gc.id) errors.push(`${label}: missing id.`);
      if (!gc.name) errors.push(`${label}: missing name.`);
    });
  }

  if (errors.length > 0) {
    for (const err of errors) console.error(`[ERROR] ${err}`);
    process.exitCode = 1;
  }
}

function decodeXmlEntities(text) {
  return text
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function readZipEntries(filePath) {
  const buf = fs.readFileSync(filePath);
  let eocdOffset = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i -= 1) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) throw new Error("Invalid ZIP/XLSX archive (EOCD signature not found).");

  const totalEntries = buf.readUInt16LE(eocdOffset + 10);
  let cdOffset = buf.readUInt32LE(eocdOffset + 16);
  const entries = new Map();

  for (let n = 0; n < totalEntries; n += 1) {
    if (buf.readUInt32LE(cdOffset) !== 0x02014b50) break;
    const method = buf.readUInt16LE(cdOffset + 10);
    const compSize = buf.readUInt32LE(cdOffset + 20);
    const nameLen = buf.readUInt16LE(cdOffset + 28);
    const extraLen = buf.readUInt16LE(cdOffset + 30);
    const commentLen = buf.readUInt16LE(cdOffset + 32);
    const localOffset = buf.readUInt32LE(cdOffset + 42);
    const name = buf.subarray(cdOffset + 46, cdOffset + 46 + nameLen).toString("utf8");

    entries.set(name, () => {
      if (buf.readUInt32LE(localOffset) !== 0x04034b50) {
        throw new Error(`Invalid local header for ${name}`);
      }
      const lNameLen = buf.readUInt16LE(localOffset + 26);
      const lExtraLen = buf.readUInt16LE(localOffset + 28);
      const dataStart = localOffset + 30 + lNameLen + lExtraLen;
      const slice = buf.subarray(dataStart, dataStart + compSize);
      if (method === 0) return slice.toString("utf8");
      if (method === 8) return zlib.inflateRawSync(slice).toString("utf8");
      throw new Error(`Unsupported ZIP compression method ${method} for ${name}`);
    });

    cdOffset += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

function parseSharedStrings(xml) {
  const strings = [];
  const siRegex = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
  let match;
  while ((match = siRegex.exec(xml)) !== null) {
    const inner = match[1];
    const parts = [];
    const tRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
    let tMatch;
    while ((tMatch = tRegex.exec(inner)) !== null) {
      parts.push(decodeXmlEntities(tMatch[1]));
    }
    strings.push(parts.join(""));
  }
  return strings;
}

function parseWorksheetRows(xml, sharedStrings) {
  const rows = [];
  const rowRegex = /<row\b([^>]*)>([\s\S]*?)<\/row>/g;
  let rMatch;
  while ((rMatch = rowRegex.exec(xml)) !== null) {
    const rowAttrs = rMatch[1];
    const rNumMatch = rowAttrs.match(/\br="(\d+)"/);
    const rowNum = rNumMatch ? Number(rNumMatch[1]) : rows.length + 1;
    const cells = { __rowNumber: rowNum };
    const cellRegex = /<c\b((?:[^>"/]|"[^"]*"|\/(?!>))*)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let cMatch;
    while ((cMatch = cellRegex.exec(rMatch[2])) !== null) {
      const attrs = cMatch[1];
      const body = cMatch[2] || "";
      const refMatch = attrs.match(/\br="([A-Z]+)\d+"/);
      if (!refMatch) continue;
      const col = refMatch[1];
      const typeMatch = attrs.match(/\bt="([^"]+)"/);
      const cellType = typeMatch ? typeMatch[1] : "";
      let value = "";
      if (cellType === "s") {
        const vMatch = body.match(/<v>([^<]*)<\/v>/);
        if (vMatch) value = sharedStrings[Number(vMatch[1])] ?? "";
      } else if (cellType === "inlineStr") {
        const tParts = [];
        const itRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
        let it;
        while ((it = itRegex.exec(body)) !== null) tParts.push(decodeXmlEntities(it[1]));
        value = tParts.join("");
      } else {
        const vMatch = body.match(/<v>([^<]*)<\/v>/);
        if (vMatch) value = decodeXmlEntities(vMatch[1]);
      }
      cells[col] = String(value).trim();
    }
    const hasValue = Object.entries(cells).some(([k, v]) => k !== "__rowNumber" && v !== "");
    if (hasValue) rows.push(cells);
  }
  return rows;
}

function slugifyId(prefix, parts) {
  const raw = parts
    .filter(Boolean)
    .join("-")
    .toLowerCase()
    .replace(/[–—/()&,]+/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${prefix}-${raw}`;
}

function mapWorkbookCategory(mainCat, subcategory) {
  const cat = mainCat.trim();
  const sub = subcategory.trim().toLowerCase();
  if (cat === "Beauty Treat" || cat === "Salon For Her") return "ladies-salon";
  if (cat === "Salon For Him") return "mens-salon";
  if (cat === "Scalp & Hair Treat") return "hair-treatment";
  if (cat === "Traditional Ayurvedic Therapy") return "spa-wellness";
  if (cat === "Little Angels Spa & Salon") return "kids-salon";
  if (cat === "Restoring Your Skin") {
    if (sub === "signature facial treatment" || sub === "regular facial package") {
      return "skin-treatment";
    }
    return "facial";
  }
  if (cat === "Make-Up Treat") return "__makeup_split__";
  if (cat === "Packages") return "__packages__";
  return null;
}

function importFromXlsx(xlsxPath, writeFiles) {
  if (!fs.existsSync(xlsxPath)) {
    console.error(`[ERROR] Excel file does not exist: ${xlsxPath}`);
    process.exitCode = 1;
    return;
  }

  let entries;
  try {
    entries = readZipEntries(xlsxPath);
  } catch (err) {
    console.error(`[ERROR] Failed reading XLSX: ${err.message}`);
    process.exitCode = 1;
    return;
  }

  const readEntry = (name) => {
    const loader = entries.get(name);
    return loader ? loader() : null;
  };

  const sharedStringsXml = readEntry("xl/sharedStrings.xml");
  const sheet1Xml = readEntry("xl/worksheets/sheet1.xml");
  if (!sheet1Xml) {
    console.error("[ERROR] Workbook missing xl/worksheets/sheet1.xml.");
    process.exitCode = 1;
    return;
  }

  const sharedStrings = sharedStringsXml ? parseSharedStrings(sharedStringsXml) : [];
  const allRows = parseWorksheetRows(sheet1Xml, sharedStrings);
  const headerIdx = allRows.findIndex((r) => r.A === "Main Category" && r.C === "Service Name");
  if (headerIdx === -1) {
    console.error("[ERROR] Could not find expected column headers (Main Category / Service Name) in sheet1.xml.");
    process.exitCode = 1;
    return;
  }

  const errors = [];
  const dataRows = allRows.slice(headerIdx + 1);
  const services = [];
  const packages = [];
  const usedServiceIds = new Set();
  const usedPackageIds = new Set();
  const usedCategoryIds = new Set();

  for (const row of dataRows) {
    const label = `main.xlsx row ${row.__rowNumber}`;
    const mainCategory = row.A || "";
    const subcategory = row.B || "";
    const name = row.C || "";
    const variant = row.D || null;
    const rawDuration = row.E || "";
    const rawPrice = row.F || "";
    const priceBasis = row.G || "Per service";
    const notes = row.H || null;

    if (!mainCategory || !name) {
      errors.push(`${label}: missing Main Category or Service Name.`);
      continue;
    }

    const price = parseStrictPrice(rawPrice, label, errors);
    const durationMinutes = parseOptionalDuration(rawDuration, label, errors);
    let mapped = mapWorkbookCategory(mainCategory, subcategory);

    if (!mapped) {
      errors.push(`${label}: unmapped Main Category "${mainCategory}".`);
      continue;
    }

    if (mapped === "__packages__") {
      let pkgId = slugifyId("pkg", [name]);
      if (usedPackageIds.has(pkgId)) pkgId = `${pkgId}-${row.__rowNumber}`;
      usedPackageIds.add(pkgId);
      const includedServices = notes
        ? notes
            .split(";")
            .map((s) => s.trim().replace(/\.$/, ""))
            .filter(Boolean)
        : [];
      packages.push({
        id: pkgId,
        name,
        sourceCategory: mainCategory,
        subcategory: subcategory || null,
        includedServices,
        price,
        priceBasis,
        validity: null,
        terms: null,
        notes,
        status: "active",
        isActive: true,
      });
      continue;
    }

    if (mapped === "__makeup_split__") {
      const lowerName = name.toLowerCase();
      mapped =
        lowerName.includes("bridal") || lowerName.includes("engagement") || lowerName.includes("reception")
          ? "bridal-makeup"
          : "makeup";
    }

    usedCategoryIds.add(mapped);

    let svcId = slugifyId("svc", [mapped, subcategory, name, variant || (durationMinutes ? `${durationMinutes}m` : "")]);
    if (usedServiceIds.has(svcId)) {
      svcId = `${svcId}-r${row.__rowNumber}`;
    }
    usedServiceIds.add(svcId);

    services.push({
      id: svcId,
      name,
      categoryId: mapped,
      sourceCategory: mainCategory,
      subcategory: subcategory || null,
      variant,
      durationMinutes,
      durationLabel: rawDuration || null,
      price,
      priceBasis,
      description: notes,
      status: "active",
      isActive: true,
    });
  }

  if (errors.length > 0) {
    console.error(`[FAILED] ${errors.length} validation error(s) in XLSX. No files modified.`);
    for (const err of errors) console.error(`  - ${err}`);
    process.exitCode = 1;
    return;
  }

  const today = new Date().toISOString().slice(0, 10);
  const categoryOrder = [
    "ladies-salon",
    "mens-salon",
    "hair-treatment",
    "makeup",
    "bridal-makeup",
    "facial",
    "skin-treatment",
    "spa-wellness",
    "kids-salon",
  ];
  const categories = categoryOrder
    .filter((id) => usedCategoryIds.has(id))
    .map((id) => CANONICAL_CATEGORIES.get(id));

  const servicesPayload = {
    status: "IMPORTED",
    source: path.basename(xlsxPath),
    currency: "INR",
    currencySymbol: "₹",
    lastUpdated: today,
    categories,
    items: services,
  };

  let existingPackagesOffers = [];
  const pkgPath = path.join(DATA_DIR, "packages.json");
  if (fs.existsSync(pkgPath)) {
    try {
      const prevPkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
      if (Array.isArray(prevPkg.offers)) existingPackagesOffers = prevPkg.offers;
    } catch (_) {
      // ignore
    }
  }

  const packagesPayload = {
    status: "IMPORTED",
    source: path.basename(xlsxPath),
    currency: "INR",
    currencySymbol: "₹",
    lastUpdated: today,
    items: packages,
    offers: existingPackagesOffers,
  };

  if (!writeFiles) {
    console.log(
      `[DRY-RUN OK] Parsed ${xlsxPath}: ${services.length} services across ${categories.length} categories + ${packages.length} packages. No files modified.`
    );
    return;
  }

  writeJsonAtomically(path.join(DATA_DIR, "services.json"), servicesPayload);
  writeJsonAtomically(pkgPath, packagesPayload);
  console.log(
    `[IMPORTED] Wrote data/services.json (${services.length} services) and data/packages.json (${packages.length} packages) from ${path.basename(xlsxPath)}.`
  );
}

const args = process.argv.slice(2);
const xlsxFlagIndex = args.indexOf("--xlsx");
const inputFlagIndex = args.indexOf("--input");
const validateOnly = args.includes("--validate") || args.includes("--dry-run");

if (xlsxFlagIndex !== -1) {
  const xlsxPath = args[xlsxFlagIndex + 1];
  if (!xlsxPath) {
    console.error("[ERROR] --xlsx requires a path to the .xlsx workbook.");
    process.exitCode = 1;
  } else {
    importFromXlsx(path.resolve(xlsxPath), !validateOnly);
  }
} else if (inputFlagIndex !== -1) {
  const inputPath = args[inputFlagIndex + 1];
  if (!inputPath) {
    console.error("[ERROR] --input requires a directory path.");
    process.exitCode = 1;
  } else {
    importFromCsvDir(path.resolve(inputPath), !validateOnly);
  }
} else if (args.includes("--validate")) {
  validateExistingJsonFiles();
} else {
  console.log(
    "Pricing importer & validator ready (zero dependencies).\n" +
      "  Validate existing JSON: node scripts/import-pricing.mjs --validate\n" +
      "  Dry-run XLSX import:    node scripts/import-pricing.mjs --xlsx <file.xlsx> --validate\n" +
      "  Import XLSX to JSON:    node scripts/import-pricing.mjs --xlsx <file.xlsx>\n" +
      "  Dry-run CSV import:     node scripts/import-pricing.mjs --input <csv-dir> --validate\n" +
      "  Import CSV to JSON:     node scripts/import-pricing.mjs --input <csv-dir>"
  );
}
