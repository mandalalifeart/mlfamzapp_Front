import { useEffect, useState } from "react";
import CollapsibleSection from "./CollapsibleSection";

// Collapsed-by-default section on /sales and /report-view: a single table
// of this month's organic sales vs PPC performance per marketplace. USA and
// EU are expandable parent rows (USA -> Canada/Mexico, EU -> its individual
// EU countries); UK stays a standalone row (not part of the "eu" bucket).
// Each row is its own GetMarketplaceSalesSummary call, fetched lazily only
// when a parent is expanded.
const LOCAL_API_BASE = "https://amzapi.mandalalifeart.com";

const TOP_LEVEL = [
  {
    code: "usa",
    label: "USA",
    children: [
      { code: "ca", label: "Canada" },
      { code: "mex", label: "Mexico" },
    ],
  },
  {
    code: "eu",
    label: "EU",
    children: [
      { code: "de", label: "Germany" },
      { code: "fr", label: "France" },
      { code: "it", label: "Italy" },
      { code: "es", label: "Spain" },
      { code: "nl", label: "Netherlands" },
      { code: "se", label: "Sweden" },
      { code: "pl", label: "Poland" },
      { code: "be", label: "Belgium" },
      { code: "ie", label: "Ireland" },
    ],
  },
  { code: "uk", label: "UK", children: [] },
];

const CURRENCY_SYMBOLS = { USD: "$", EUR: "€", GBP: "£", CAD: "C$", MXN: "MX$", SEK: "kr", PLN: "zł" };

function formatMoney(value, currency) {
  const symbol = CURRENCY_SYMBOLS[currency] || currency || "";
  return `${symbol}${Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatPercent(value) {
  return value === null || value === undefined ? "n/a" : `${value.toFixed(1)}%`;
}

// Period choice (per the user 2026-12-01): this month / last month / this
// year / last year. One GetMarketplaceSalesSummary call per marketplace
// returns every year's monthly values, so switching the period is computed
// here without refetching. ACOS / TACOS for a multi-month period are the
// ratio of the summed amounts, not an average of monthly percentages.
export const PERIODS = [
  { key: "this_month", label: "This month" },
  { key: "last_month", label: "Last month" },
  { key: "this_year", label: "This year" },
  { key: "last_year", label: "Last year" },
];

function periodCells(currentYear, currentMonth, period) {
  // [[year, monthIndex0], ...]
  const m = currentMonth || 1;
  if (period === "this_month") return [[currentYear, m - 1]];
  if (period === "last_month") return m === 1 ? [[currentYear - 1, 11]] : [[currentYear, m - 2]];
  if (period === "this_year") return Array.from({ length: m }, (_, i) => [currentYear, i]);
  return Array.from({ length: 12 }, (_, i) => [currentYear - 1, i]);
}

function sumMetric(metric, cells) {
  const rows = metric?.yearRows || [];
  let total = 0;
  let any = false;
  for (const [year, mi] of cells) {
    const row = rows.find((r) => r.year === year);
    const v = row?.months?.[mi];
    if (v !== null && v !== undefined) {
      total += Number(v);
      any = true;
    }
  }
  return any ? total : 0;
}

export function periodLabel(period, currentYear, currentMonth) {
  const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const cells = periodCells(currentYear, currentMonth, period);
  const [y0, m0] = cells[0];
  const [y1, m1] = cells[cells.length - 1];
  return cells.length === 1 ? `${names[m0]} ${y0}` : `${names[m0]}-${names[m1]} ${y1}`;
}

async function fetchMarketplaceRaw(code) {
  const response = await fetch(`${LOCAL_API_BASE}/GetMarketplaceSalesSummary`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ marketplaces: [code] }),
  });
  const json = await response.json();
  if (!response.ok || json.status !== "success") throw new Error(json.error || "Failed to load");
  return json;
}

function rowForPeriod(json, period) {
  if (!json) return null;
  const currentYear = new Date().getFullYear();
  const cells = periodCells(currentYear, json.currentMonth, period);
  const sales = sumMetric(json.sales, cells);
  const ppcSales = sumMetric(json.ppcSales, cells);
  const ppcSpend = sumMetric(json.ppcSpend, cells);
  return {
    currency: json.salesCurrency,
    sales,
    ppcSales,
    ppcSpend,
    acos: ppcSales ? (ppcSpend / ppcSales) * 100 : null,
    tacos: sales ? (ppcSpend / sales) * 100 : null,
  };
}

function DataCells({ row }) {
  if (!row) {
    return (
      <>
        <td style={cellStyle("right")}>-</td>
        <td style={cellStyle("right")}>-</td>
        <td style={cellStyle("right")}>-</td>
        <td style={cellStyle("right")}>-</td>
        <td style={cellStyle("right")}>-</td>
      </>
    );
  }
  return (
    <>
      <td style={cellStyle("right")}>{formatMoney(row.sales, row.currency)}</td>
      <td style={cellStyle("right")}>{formatMoney(row.ppcSales, row.currency)}</td>
      <td style={cellStyle("right")}>{formatMoney(row.ppcSpend, row.currency)}</td>
      <td style={cellStyle("right")}>{formatPercent(row.acos)}</td>
      <td style={cellStyle("right")}>{formatPercent(row.tacos)}</td>
    </>
  );
}

function cellStyle(align = "left", extra = {}) {
  return { border: "1px solid #eee", padding: "8px 10px", textAlign: align, fontSize: "13px", ...extra };
}

function MarketplaceRows({ entry, period }) {
  const [expanded, setExpanded] = useState(false);
  const [rowData, setRowData] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);

  const hasChildren = entry.children.length > 0;

  async function loadAll() {
    if (loaded || loading) return;
    setLoading(true);
    setError("");
    try {
      const codes = [entry.code, ...entry.children.map((c) => c.code)];
      const results = await Promise.all(codes.map((code) => fetchMarketplaceRaw(code)));
      const next = {};
      codes.forEach((code, i) => {
        next[code] = results[i];
      });
      setRowData(next);
      setLoaded(true);
    } catch (err) {
      setError(err.message || "Failed to load");
    } finally {
      setLoading(false);
    }
  }

  function toggleExpand() {
    if (!hasChildren) return;
    setExpanded((e) => !e);
    if (!expanded) loadAll();
  }

  // Every row (expandable or not) needs its own top-level totals loaded
  // once, regardless of whether it's expanded - children only fetch when
  // the same loadAll() call runs on expand.
  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <tr>
        <td
          style={cellStyle("left", { fontWeight: 700, cursor: hasChildren ? "pointer" : "default" })}
          onClick={toggleExpand}
        >
          {hasChildren && <span style={{ display: "inline-block", width: "14px" }}>{expanded ? "▾" : "▸"}</span>}
          {entry.label}
        </td>
        <DataCells row={rowForPeriod(rowData[entry.code], period)} />
      </tr>
      {error && (
        <tr>
          <td colSpan={6} style={{ ...cellStyle("left"), color: "#b00020" }}>
            {error}
          </td>
        </tr>
      )}
      {expanded &&
        entry.children.map((child) => (
          <tr key={child.code}>
            <td style={cellStyle("left", { paddingLeft: "34px", color: "#555" })}>{child.label}</td>
            <DataCells row={rowForPeriod(rowData[child.code], period)} />
          </tr>
        ))}
    </>
  );
}

export default function AdsCountryBreakdown() {
  const [period, setPeriod] = useState("this_month");
  const now = new Date();
  const label = periodLabel(period, now.getFullYear(), now.getMonth() + 1);
  const btn = (active) => ({
    padding: "5px 12px",
    borderRadius: "14px",
    border: "1px solid " + (active ? "#2f5d8a" : "#ccc"),
    background: active ? "#2f5d8a" : "#fff",
    color: active ? "#fff" : "#333",
    cursor: "pointer",
    fontSize: "13px",
  });
  return (
    <CollapsibleSection title="Ads Status by Marketplace" defaultOpen={false}>
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center", marginBottom: "10px" }}>
        {PERIODS.map((p) => (
          <div key={p.key} role="button" tabIndex={0} style={btn(period === p.key)} onClick={() => setPeriod(p.key)}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setPeriod(p.key); } }}>
            {p.label}
          </div>
        ))}
        <span style={{ color: "#666", fontSize: "13px", marginLeft: "6px" }}>{label}{period === "this_month" || period === "this_year" ? " (to date)" : ""}</span>
      </div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={{ ...cellStyle("left"), background: "#f4f4f4" }}>Marketplace</th>
              <th style={{ ...cellStyle("right"), background: "#f4f4f4" }}>Sales</th>
              <th style={{ ...cellStyle("right"), background: "#f4f4f4" }}>PPC Sales</th>
              <th style={{ ...cellStyle("right"), background: "#f4f4f4" }}>PPC Cost</th>
              <th style={{ ...cellStyle("right"), background: "#f4f4f4" }}>ACOS</th>
              <th style={{ ...cellStyle("right"), background: "#f4f4f4" }}>PPC Cost / Sales (TACoS)</th>
            </tr>
          </thead>
          <tbody>
            {TOP_LEVEL.map((entry) => (
              <MarketplaceRows key={entry.code} entry={entry} period={period} />
            ))}
          </tbody>
        </table>
      </div>
    </CollapsibleSection>
  );
}
