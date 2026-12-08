import { useCallback, useEffect, useMemo, useState } from "react";
import ImageScrollViewer from "./ImageScrollViewer";
import { Link } from "react-router-dom";

// Pareo product research - trends 2027 (2026-12-02, per the user): suggested
// colours with swatches, styles/prints, Amazon search evidence, which of our
// pareo models meet the trends, and conclusions. Data = GetPareoResearch
// (plans/pareo_research_2027.json + live sales/stock), photos = PareoImage.
const API_BASE = import.meta.env.VITE_API_BASE || "https://amzapi.mandalalifeart.com";
const LOCAL_API_BASE = "https://amzapi.mandalalifeart.com";
const KEY = import.meta.env.VITE_PROPOSAL_KEY || "";
const PAGE = "pareo-research";

async function saveNote(noteKey, text) {
  const r = await fetch(`${LOCAL_API_BASE}/SetPageNote?key=${encodeURIComponent(KEY)}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ page: PAGE, noteKey, text }),
  });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
}

// Remarks box (per the user 2026-12-02: "add an option to add remarks"): saves on blur.
function Remark({ noteKey, initial, placeholder, rows = 2 }) {
  const [text, setText] = useState(initial || "");
  const [state, setState] = useState("");
  return (
    <div>
      <textarea value={text} rows={rows} placeholder={placeholder}
        onChange={(e) => { setText(e.target.value); setState("unsaved"); }}
        onBlur={async () => {
          if (state !== "unsaved") return;
          try { await saveNote(noteKey, text); setState("saved ✓"); } catch (e) { setState("save failed: " + e.message); }
        }}
        style={{ width: "100%", boxSizing: "border-box", fontSize: 13, fontFamily: "inherit", padding: 6, border: "1px solid #ccc", borderRadius: 6 }} />
      {state && <div style={{ fontSize: 11, color: state.startsWith("save failed") ? "#b00020" : "#777" }}>{state}</div>}
    </div>
  );
}

// Colour correction per model: tick the right colour families; the verdict is recomputed.
function ColourEditor({ m, onSaved }) {
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(m.colours || []);
  if (!open) {
    return <button onClick={() => setOpen(true)} style={{ fontSize: 11, marginLeft: 6, cursor: "pointer", border: "1px solid #bbb", borderRadius: 10, background: "#fff", padding: "1px 7px" }}>✎ colours</button>;
  }
  return (
    <div style={{ border: "1px solid #ddd", borderRadius: 6, padding: 6, margin: "6px 0", background: "#fafafa" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {Object.keys(FAMILY_HEX).map((f) => (
          <label key={f} style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 3 }}>
            <input type="checkbox" checked={sel.includes(f)} onChange={(e) => setSel(e.target.checked ? [...sel, f] : sel.filter((x) => x !== f))} />
            <Chip family={f} />{f}
          </label>
        ))}
      </div>
      <div style={{ marginTop: 6, display: "flex", gap: 6 }}>
        <button onClick={async () => { try { await saveNote(`colours|${m.sku}`, sel.join(",")); setOpen(false); onSaved(); } catch (e) { alert(e.message); } }}>Save</button>
        {m.coloursEdited && <button onClick={async () => { await saveNote(`colours|${m.sku}`, ""); setOpen(false); onSaved(); }}>Back to automatic</button>}
        <button onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </div>
  );
}

const FAMILY_HEX = {
  aqua: "#85CED1", blue: "#3D6FB6", white: "#F7F5EF", black: "#1E1E1E", pink: "#E0528F", orange: "#F0712C",
  coral: "#E8775E", red: "#9E2A2F", earth: "#B8714F", green: "#7DA05A", lavender: "#B7A5D3", yellow: "#F2C230",
};
const VERDICT = {
  strong: { label: "Meets 2027 trends", bg: "#e6f4ea", color: "#1e7b34" },
  partial: { label: "Partly", bg: "#fff6e0", color: "#9a6700" },
  weak: { label: "Not on trend", bg: "#fdecea", color: "#b3261e" },
};

const card = { textAlign: "left", background: "#fff", border: "1px solid #ddd", borderRadius: "8px", padding: "16px", marginBottom: "16px" };
const cell = { border: "1px solid #ddd", padding: "6px 8px", fontSize: "13px", verticalAlign: "top" };
const num = { ...cell, textAlign: "right", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" };
const head = { ...cell, background: "#f4f4f4", fontWeight: 700 };

function textOn(hex) {
  const n = parseInt(hex.slice(1), 16);
  const l = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return l > 0.6 ? "#222" : "#fff";
}

function Chip({ family }) {
  const hex = FAMILY_HEX[family] || "#ccc";
  return (
    <span title={family} style={{ display: "inline-block", width: 18, height: 18, borderRadius: 9, background: hex,
      border: "1px solid #999", marginRight: 4, verticalAlign: "middle" }} />
  );
}

export default function PareoResearchPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [hideEol, setHideEol] = useState(true);
  const [view, setView] = useState(null);
  const closeView = useCallback(() => setView(null), []);

  const load = () =>
    fetch(`${API_BASE}/GetPareoResearch?t=${Date.now()}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => (j.error ? setError(j.error) : setData(j)))
      .catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);
  // every design image (bag table + groups) in page order, for the scroll viewer
  const allImages = useMemo(() => (data?.designs || []).flatMap((g) => [
    ...((g.table?.images || []).map((im, ri) => im && { src: im, caption: g.table.rows[ri]?.[1] || "" }).filter(Boolean)),
    ...(g.items || []).map((it) => ({ src: it.image, caption: it.caption })),
  ]), [data]);
  const openView = (srcUrl) => setView(Math.max(0, allImages.findIndex((x) => x.src === srcUrl)));
  const hideImage = async (img, cap) => {
    if (!window.confirm(`Remove "${cap}" from this page?`)) return;
    try { await saveNote(`hide|${img}`, "1"); load(); } catch (e) { alert(e.message); }
  };

  const models = useMemo(() => {
    let m = data?.models || [];
    if (hideEol) m = m.filter((x) => !x.endOfLife);
    if (filter !== "all") m = m.filter((x) => x.verdict === filter);
    return m;
  }, [data, filter, hideEol]);
  const counts = useMemo(() => {
    const c = { strong: 0, partial: 0, weak: 0 };
    (data?.models || []).filter((x) => !hideEol || !x.endOfLife).forEach((x) => (c[x.verdict] += 1));
    return c;
  }, [data, hideEol]);

  return (
    <div style={{ textAlign: "left", padding: "10px", fontFamily: "Arial, sans-serif", background: "#fafafa", minHeight: "100vh", maxWidth: "1200px", margin: "0 auto" }}>
      <div style={{ marginBottom: "10px" }}>
        <Link to="/">← Home</Link> · <Link to="/product-research">Product research</Link>
      </div>
      <h2 style={{ textAlign: "center", marginBottom: 4 }}>🏖️ Pareo research — trends 2027</h2>
      {data && <div style={{ textAlign: "center", color: "#777", fontSize: 12, marginBottom: 12 }}>Research {data.updated} · sales and stock are live</div>}
      {error && <div style={{ ...card, color: "#b00020" }}>{error}</div>}
      {!data && !error && <div>Loading…</div>}

      {data && (
        <>
          <div style={{ ...card, borderLeft: "5px solid #3D6FB6" }}>
            <h3 style={{ marginTop: 0 }}>📝 My remarks</h3>
            <Remark noteKey="general" initial={data.notes?.general} rows={4} placeholder="General remarks on this research (saved automatically when you click outside the box)" />
          </div>

          {(data.designs || []).length > 0 && (
            <div style={{ ...card, borderLeft: "5px solid #c2185b" }}>
              <h3 style={{ marginTop: 0 }}>🎨 New designs 2027 – pareos + matching bags</h3>
              <div style={{ fontSize: 12, color: "#777", marginBottom: 8 }}>Mockups made with the user, updated {data.designs_updated}. Click an image to open it full size.</div>
              {data.designs.map((g) => (
                <details key={g.title} open style={{ marginBottom: 14 }}>
                  <summary style={{ cursor: "pointer", fontWeight: 700, fontSize: 15, margin: "6px 0" }}>{g.title}</summary>
                  {g.intro && <p style={{ fontSize: 14, margin: "6px 0 10px", lineHeight: 1.5 }}>{g.intro}</p>}
                  {g.table && (
                    <div style={{ overflowX: "auto", marginBottom: 12 }}>
                      <table style={{ borderCollapse: "collapse", width: "100%", fontSize: 13 }}>
                        <thead>
                          <tr>
                            {g.table.images && <th style={{ textAlign: "left", padding: "6px 8px", background: "#f1f3f7", borderBottom: "2px solid #d9dee8" }}>Image</th>}
                            {g.table.columns.map((c) => <th key={c} style={{ textAlign: "left", padding: "6px 8px", background: "#f1f3f7", borderBottom: "2px solid #d9dee8", whiteSpace: "nowrap" }}>{c}</th>)}
                          </tr>
                        </thead>
                        <tbody>
                          {g.table.rows.map((r, ri) => (
                            <tr key={r[1]} style={{ opacity: r[2] === "0" ? 0.55 : 1 }}>
                              {g.table.images && (
                                <td style={{ padding: "6px 8px", borderBottom: "1px solid #e8ebf1", verticalAlign: "top" }}>
                                  {g.table.images[ri] && (
                                    <div style={{ position: "relative", width: 110 }}>
                                      <img src={g.table.images[ri]} alt={r[1]} loading="lazy" onClick={() => openView(g.table.images[ri])}
                                        style={{ width: 110, height: 82, objectFit: "cover", borderRadius: 6, display: "block", cursor: "zoom-in" }} />
                                      <button title="Remove this image" onClick={() => hideImage(g.table.images[ri], r[1])}
                                        style={{ position: "absolute", top: 2, right: 2, width: 20, height: 20, padding: 0, borderRadius: "50%", border: "none", background: "rgba(0,0,0,.55)", color: "#fff", cursor: "pointer", fontSize: 12, lineHeight: "20px" }}>✕</button>
                                    </div>
                                  )}
                                </td>
                              )}
                              {r.map((v, i) => (
                                <td key={i} style={{ padding: "6px 8px", borderBottom: "1px solid #e8ebf1", verticalAlign: "top", fontWeight: i === 1 ? 600 : 400,
                                  whiteSpace: i === 2 ? "nowrap" : undefined }}>{v}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {(g.sections || []).map((s) => (
                    <div key={s.title} style={{ margin: "8px 0 10px" }}>
                      <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 2 }}>{s.title}</div>
                      <ul style={{ margin: "2px 0 0", paddingLeft: 18, fontSize: 13, lineHeight: 1.5 }}>
                        {s.bullets.map((b) => <li key={b} style={{ marginBottom: 3 }}>{b}</li>)}
                      </ul>
                    </div>
                  ))}
                  {(g.notes || []).length > 0 && (
                    <ul style={{ margin: "4px 0 10px", paddingLeft: 18, fontSize: 13, lineHeight: 1.45 }}>
                      {g.notes.map((n) => <li key={n}>{n}</li>)}
                    </ul>
                  )}
                  {(g.links || []).length > 0 && (
                    <div style={{ fontSize: 13, margin: "0 0 10px" }}>
                      {g.links.map((l) => <div key={l.url}>🔗 <a href={l.url} target="_blank" rel="noreferrer">{l.label}</a></div>)}
                    </div>
                  )}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 10 }}>
                    {g.items.map((it) => (
                      <div key={it.image} style={{ position: "relative" }}>
                        <img src={it.image} alt={it.caption} loading="lazy" onClick={() => openView(it.image)}
                          style={{ width: "100%", height: 150, objectFit: "cover", borderRadius: 6, background: "#eee", display: "block", cursor: "zoom-in" }} />
                        <div style={{ fontSize: 12, marginTop: 3 }}>{it.caption}</div>
                        <button title="Remove this image" onClick={() => hideImage(it.image, it.caption)} style={{ position: "absolute", top: 4, right: 4, width: 24, height: 24, padding: 0, borderRadius: "50%", border: "none", background: "rgba(0,0,0,.55)", color: "#fff", cursor: "pointer", fontSize: 14, lineHeight: "24px" }}>✕</button>
                      </div>
                    ))}
                  </div>
                </details>
              ))}
            </div>
          )}

          <div style={{ ...card, borderLeft: "5px solid #1e7b34" }}>
            <h3 style={{ marginTop: 0 }}>Conclusions</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 10 }}>
              {data.conclusions.map((c, i) =>
                typeof c === "string" ? (
                  <div key={i} style={{ fontSize: 14, lineHeight: 1.45 }}>{i + 1}. {c}</div>
                ) : (
                  <div key={i} style={{ border: "1px solid #e3e8f0", borderRadius: 8, padding: "10px 12px", background: "#fff" }}>
                    <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{c.icon} {c.title}</div>
                    {c.detail && <div style={{ fontSize: 13, color: "#444", lineHeight: 1.45, marginBottom: 6 }}>{c.detail}</div>}
                    {c.action && <div style={{ fontSize: 13, background: "#eef7ef", color: "#1e5b2e", borderRadius: 6, padding: "4px 8px" }}>👉 {c.action}</div>}
                  </div>
                )
              )}
            </div>
          </div>

          <div style={card}>
            <h3 style={{ marginTop: 0 }}>🎨 Suggested colours for 2027</h3>
            <div style={{ fontSize: 12, color: "#666", marginBottom: 10 }}>
              Swatches are screen colours. Only Aqua Splash is an exact Pantone value; the others are close approximations. Match to the supplier's shade card.
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
              {data.colours.map((c) => (
                <div key={c.name} style={{ border: "1px solid #ddd", borderRadius: 8, overflow: "hidden", background: "#fff" }}>
                  <div style={{ height: 110, background: c.hex, color: textOn(c.hex), display: "flex", alignItems: "flex-end", padding: 10, boxSizing: "border-box" }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 16 }}>{c.name}</div>
                      <div style={{ fontSize: 12, opacity: 0.85 }}>{c.hex}{c.exact ? " · Pantone 14-4812" : " · approx."}</div>
                    </div>
                  </div>
                  <div style={{ padding: 10, fontSize: 12, lineHeight: 1.4 }}>
                    <div>{c.source}</div>
                    <div style={{ color: "#555", marginTop: 4 }}>🔎 {c.search}</div>
                    <div style={{ color: "#555", marginTop: 4 }}>
                      Our models: {(data.models || []).filter((m) => !m.endOfLife && (m.colours || []).includes(c.family)).length}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={card}>
            <h3 style={{ marginTop: 0 }}>👗 Styles & prints</h3>
            <div style={{ overflowX: "auto" }}>
              <table style={{ borderCollapse: "collapse", width: "100%", minWidth: 640 }}>
                <thead>
                  <tr><th style={head}>Trend</th><th style={head}>Evidence</th><th style={head}>Source</th><th style={head}>For us</th></tr>
                </thead>
                <tbody>
                  {data.styles.map((s) => (
                    <tr key={s.name}>
                      <td style={{ ...cell, fontWeight: 700 }}>{s.name}</td>
                      <td style={cell}>{s.evidence}</td>
                      <td style={cell}>{s.forecast ? "Forecast" : "Amazon searches"}</td>
                      <td style={cell}>{s.us}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div style={card}>
            <h3 style={{ marginTop: 0 }}>🔎 What Amazon US buyers search</h3>
            <div style={{ fontSize: 12, color: "#666", marginBottom: 8 }}>{data.search.source}. {data.search.score_note}; lower rank = more searches.</div>
            <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
              <table style={{ borderCollapse: "collapse", minWidth: 320, flex: "1 1 320px" }}>
                <thead>
                  <tr><th style={head}>Word in search</th><th style={head}>Score</th><th style={head}>Terms</th><th style={head}>Best rank</th></tr>
                </thead>
                <tbody>
                  {data.search.words.map(([w, s, n, b]) => {
                    const max = data.search.words[0][1];
                    return (
                      <tr key={w}>
                        <td style={cell}>{w}</td>
                        <td style={{ ...cell, minWidth: 140 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <div style={{ width: `${Math.max((s / max) * 100, 1)}px`, height: 10, background: "#3D6FB6", borderRadius: 2 }} />
                            <span style={{ fontSize: 12 }}>{s}</span>
                          </div>
                        </td>
                        <td style={num}>{n}</td>
                        <td style={num}>{b ? `#${b.toLocaleString()}` : "–"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <table style={{ borderCollapse: "collapse", minWidth: 260, flex: "0 1 300px", alignSelf: "flex-start" }}>
                <thead>
                  <tr><th style={head}>Top sarong / pareo searches</th><th style={head}>Rank</th></tr>
                </thead>
                <tbody>
                  {data.search.top_terms.map(([t, r]) => (
                    <tr key={t}><td style={cell}>{t}</td><td style={num}>#{r.toLocaleString()}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div style={card}>
            <h3 style={{ marginTop: 0 }}>🧺 Our pareo models vs the 2027 trends</h3>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", marginBottom: 10, fontSize: 13 }}>
              {["all", "strong", "partial", "weak"].map((v) => (
                <button key={v} onClick={() => setFilter(v)}
                  style={{ padding: "4px 10px", borderRadius: 14, border: "1px solid #bbb", cursor: "pointer",
                    background: filter === v ? "#333" : "#fff", color: filter === v ? "#fff" : "#333" }}>
                  {v === "all" ? "All" : `${VERDICT[v].label} (${counts[v]})`}
                </button>
              ))}
              <label><input type="checkbox" checked={hideEol} onChange={(e) => setHideEol(e.target.checked)} /> hide end-of-life</label>
            </div>
            <div style={{ fontSize: 12, color: "#666", marginBottom: 10 }}>
              Meets = blue/aqua (2027 colour of the year) or white/black (top searched colours), or palette colour + trend print.
              Units = all Amazon marketplaces; stock = FBA/AWD/LG in USA, DE, UK, AU, JP. Big image = the fabric swatch (real colours); small image = Amazon main image. Colours read from the swatches.
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: 12 }}>
              {models.map((m) => {
                const v = VERDICT[m.verdict];
                return (
                  <div key={m.sku} style={{ border: "1px solid #ddd", borderRadius: 8, overflow: "hidden", background: "#fff", display: "flex", flexDirection: "column" }}>
                    {m.hasImage ? (
                      <div style={{ position: "relative" }}>
                        <img src={`${API_BASE}/PareoImage?sku=${encodeURIComponent(m.sku)}&kind=swatch`} alt={`${m.sku} fabric`} loading="lazy"
                          style={{ width: "100%", height: 240, objectFit: "cover", background: "#eee", display: "block" }} />
                        {m.hasMain && (
                          <img src={`${API_BASE}/PareoImage?sku=${encodeURIComponent(m.sku)}&kind=main`} alt={`${m.sku} main`} loading="lazy"
                            title="Amazon main image"
                            style={{ position: "absolute", right: 6, bottom: 6, width: 70, height: 90, objectFit: "cover", border: "2px solid #fff", borderRadius: 4, boxShadow: "0 1px 4px rgba(0,0,0,.4)" }} />
                        )}
                      </div>
                    ) : (
                      <div style={{ height: 240, background: "#eee", display: "flex", alignItems: "center", justifyContent: "center", color: "#888" }}>no photo</div>
                    )}
                    <div style={{ padding: 10, fontSize: 13, lineHeight: 1.4, flex: 1 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 6, alignItems: "baseline" }}>
                        <Link to={`/product?sku=${encodeURIComponent(m.sku)}`} style={{ fontWeight: 700 }}>{m.sku}</Link>
                        <span style={{ background: v.bg, color: v.color, borderRadius: 10, padding: "1px 8px", fontSize: 11, whiteSpace: "nowrap" }}>{v.label}</span>
                      </div>
                      <div style={{ color: "#666", fontSize: 12 }}>{m.type}{m.endOfLife ? " · end of life" : ""}</div>
                      <div style={{ margin: "6px 0" }}>
                        {(m.colours || []).map((c) => <Chip key={c} family={c} />)}
                        <span style={{ fontSize: 12, color: "#444" }}>{m.coloursEdited ? (m.colours || []).join(", ") + " (your correction)" : m.note}</span>
                        <ColourEditor m={m} onSaved={load} />
                      </div>
                      {m.reasons.length > 0 && (
                        <ul style={{ margin: "4px 0", paddingLeft: 16, fontSize: 12, color: "#1e5b2e" }}>
                          {m.reasons.map((r) => <li key={r}>{r}</li>)}
                        </ul>
                      )}
                      <div style={{ marginTop: 6 }}>
                        <Remark noteKey={`note|${m.sku}`} initial={m.remark} placeholder="Remark…" />
                      </div>
                      <div style={{ display: "flex", gap: 12, fontSize: 12, marginTop: 6, color: "#333" }}>
                        <span>{data.years[0]}: <b>{m.unitsThisYear.toLocaleString()}</b></span>
                        <span>{data.years[1]}: {m.unitsLastYear.toLocaleString()}</span>
                        <span>stock: {m.stock.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div style={{ ...card, fontSize: 12, color: "#555" }}>
            <b>Sources:</b> Pantone Colour of the Year 2027 (pantone.com, Time, WWD) · WGSN/Coloro S/S 27 key colours (wgsn.com, FashionUnited, WWD) ·
            Pantone SS27 trend colours · resort/swim 2027 forecasts (Fashion Gone Rogue, C2 Fashion Studio, Pinecrest Fabrics, Club Moda, Art Pattern Studio) ·
            resort 2026 guides (Bow & Arrow, Linea Textil) · Amazon Brand Analytics search terms (our account). Notes: AmzBot/plans/beachwear-trends-2027.md.
          </div>
        </>
      )}
      {view !== null && <ImageScrollViewer images={allImages} start={view} onClose={closeView} />}
    </div>
  );
}
