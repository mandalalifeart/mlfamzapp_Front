import { useEffect, useMemo, useState } from "react";

// Suppliers & contacts (per the user 2026-12-04: "lets maintain supplier lists", "keep all contacts there").
// One card per supplier / forwarder / warehouse / service, with tags and contact people.
const LOCAL_API_BASE = "https://amzapi.mandalalifeart.com";
const KEY = import.meta.env.VITE_PROPOSAL_KEY || "";
const KINDS = ["supplier", "forwarder", "warehouse", "service", "candidate", "inspiration"];
const STATUSES = ["active", "testing", "candidate", "stopped"];
const TEXT_FIELDS = [
  ["country", "Country"], ["city", "City"], ["products", "Products"], ["website", "Website"], ["address", "Address"],
  ["moq", "MOQ"], ["payment_terms", "Payment terms"], ["lead_time", "Lead time"],
];
const EMPTY_CONTACT = { name: "", role: "", phone: "", whatsapp: "", email: "", note: "" };

async function save(body) {
  const r = await fetch(`${LOCAL_API_BASE}/SetSupplier?key=${encodeURIComponent(KEY)}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const d = await r.json();
  if (!r.ok || d.error) throw new Error(d.error || `HTTP ${r.status}`);
}

const input = { width: "100%", boxSizing: "border-box", fontSize: "14px", padding: "6px", borderRadius: "6px", border: "1px solid #ccd3df", margin: 0 };
const small = { fontSize: "12px", padding: "3px 8px", borderRadius: "6px", border: "1px solid #ccd3df", background: "#fff", cursor: "pointer", width: "auto", margin: 0, color: "#1f2d45" };
const tagStyle = { fontSize: "11px", background: "#eef3fb", color: "#1f5fbf", borderRadius: "4px", padding: "1px 6px", marginRight: "4px", display: "inline-block", marginBottom: "2px" };
const statusColor = { active: "#1e8e3e", testing: "#b06000", candidate: "#5b3fa6", stopped: "#7a8699" };

function Editor({ s, onDone }) {
  const [f, setF] = useState({
    ...s, tags: (s.tags || []).join(", "), contacts: (s.contacts || []).length ? s.contacts : [{ ...EMPTY_CONTACT }],
  });
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const setC = (i, k, v) => setF((x) => ({ ...x, contacts: x.contacts.map((c, j) => (j === i ? { ...c, [k]: v } : c)) }));
  const submit = async () => {
    setBusy(true);
    try {
      const contacts = f.contacts.filter((c) => Object.values(c).some((v) => String(v || "").trim()));
      await save({ ...f, contacts, tags: f.tags.split(",").map((t) => t.trim()).filter(Boolean) });
      await onDone();
    } catch (e) {
      alert(e.message);
    }
    setBusy(false);
  };
  return (
    <div style={{ display: "grid", gap: "8px", marginTop: "8px" }}>
      <input style={input} value={f.name || ""} onChange={(e) => set("name", e.target.value)} placeholder="Name" />
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
        <select value={f.kind || "supplier"} onChange={(e) => set("kind", e.target.value)} style={{ ...input, width: "auto" }}>
          {KINDS.map((k) => <option key={k}>{k}</option>)}
        </select>
        <select value={f.status || "active"} onChange={(e) => set("status", e.target.value)} style={{ ...input, width: "auto" }}>
          {STATUSES.map((k) => <option key={k}>{k}</option>)}
        </select>
      </div>
      <input style={input} value={f.tags} onChange={(e) => set("tags", e.target.value)} placeholder="Tags, comma separated (e.g. block print, jaipur)" />
      {TEXT_FIELDS.map(([k, label]) => (
        <input key={k} style={input} value={f[k] || ""} onChange={(e) => set(k, e.target.value)} placeholder={label} />
      ))}
      <div style={{ fontWeight: 600, fontSize: "13px" }}>Contacts</div>
      {f.contacts.map((c, i) => (
        <div key={i} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "6px", padding: "6px", border: "1px dashed #ccd3df", borderRadius: "6px" }}>
          {Object.keys(EMPTY_CONTACT).map((k) => (
            <input key={k} style={input} value={c[k] || ""} onChange={(e) => setC(i, k, e.target.value)} placeholder={k} />
          ))}
        </div>
      ))}
      <button style={small} onClick={() => set("contacts", [...f.contacts, { ...EMPTY_CONTACT }])}>+ contact</button>
      <textarea style={input} rows={3} value={f.notes || ""} onChange={(e) => set("notes", e.target.value)} placeholder="Notes" />
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
        <button style={small} disabled={busy} onClick={submit}>Save</button>
        <button style={small} disabled={busy} onClick={onDone}>Cancel</button>
        {s.id && (
          <button style={{ ...small, color: "#c0392b" }} disabled={busy}
            onClick={async () => { if (window.confirm(`Delete ${s.name}?`)) { await save({ id: s.id, delete: true }); await onDone(); } }}>
            Delete
          </button>
        )}
      </div>
    </div>
  );
}

function Card({ s, reload, activeTag, setTag }) {
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(false);
  return (
    <div style={{ border: "1px solid #e3e8f0", borderRadius: "10px", padding: "10px 12px", marginBottom: "8px", background: s.status === "stopped" ? "#f6f8fb" : "#fff", textAlign: "left" }}>
      <div onClick={() => setOpen((v) => !v)} style={{ cursor: "pointer" }}>
        <span style={{ fontWeight: 600 }}>{s.name}</span>
        <span style={{ fontSize: "12px", color: "#7a8699", marginLeft: "8px" }}>{s.kind}{s.city || s.country ? ` · ${[s.city, s.country].filter(Boolean).join(", ")}` : ""}</span>
        <span style={{ fontSize: "11px", color: statusColor[s.status] || "#7a8699", marginLeft: "8px" }}>● {s.status}</span>
      </div>
      <div style={{ marginTop: "4px" }}>
        {(s.tags || []).map((t) => (
          <span key={t} onClick={() => setTag(activeTag === t ? "" : t)} style={{ ...tagStyle, cursor: "pointer", outline: activeTag === t ? "1px solid #1f5fbf" : "none" }}>{t}</span>
        ))}
      </div>
      {s.products && <div style={{ fontSize: "13px", color: "#3c4a60", marginTop: "4px" }}>{s.products}</div>}
      {open && !edit && (
        <div style={{ marginTop: "8px", fontSize: "14px" }}>
          {(s.contacts || []).map((c, i) => (
            <div key={i} style={{ marginBottom: "4px" }}>
              <b>{c.name}</b>{c.role ? ` (${c.role})` : ""}
              {c.email && <> · <a href={`mailto:${c.email}`}>{c.email}</a></>}
              {c.phone && <> · <a href={`tel:${c.phone}`}>{c.phone}</a></>}
              {c.whatsapp && <> · <a href={`https://wa.me/${c.whatsapp.replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer">WhatsApp</a></>}
              {c.note && <span style={{ color: "#7a8699" }}> · {c.note}</span>}
            </div>
          ))}
          {TEXT_FIELDS.filter(([k]) => s[k] && !["country", "city", "products"].includes(k)).map(([k, label]) => (
            <div key={k}><span style={{ color: "#7a8699" }}>{label}:</span>{" "}
              {k === "website" ? <a href={s[k].startsWith("http") ? s[k] : `https://${s[k]}`} target="_blank" rel="noreferrer">{s[k]}</a> : s[k]}
            </div>
          ))}
          {(s.links || []).map((l, i) => <div key={i}><a href={l.url} target="_blank" rel="noreferrer">{l.label || l.url}</a></div>)}
          {s.notes && <div style={{ whiteSpace: "pre-wrap", marginTop: "6px", color: "#3c4a60" }}>{s.notes}</div>}
          <button style={{ ...small, marginTop: "8px" }} onClick={() => setEdit(true)}>Edit</button>
        </div>
      )}
      {edit && <Editor s={s} onDone={async () => { setEdit(false); await reload(); }} />}
    </div>
  );
}

export default function SuppliersPage() {
  const [items, setItems] = useState(null);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [tag, setTag] = useState("");
  const [kind, setKind] = useState("");
  const [adding, setAdding] = useState(false);
  const reload = async () => {
    try {
      const r = await fetch(`${LOCAL_API_BASE}/GetSuppliers`);
      const d = await r.json();
      if (d.error) throw new Error(d.error);
      setItems(d.items);
    } catch (e) {
      setErr(e.message);
    }
  };
  useEffect(() => { reload(); }, []);
  const allTags = useMemo(() => [...new Set((items || []).flatMap((s) => s.tags || []))].sort(), [items]);
  const shown = (items || []).filter((s) => {
    if (tag && !(s.tags || []).includes(tag)) return false;
    if (kind && s.kind !== kind) return false;
    if (!q.trim()) return true;
    return JSON.stringify(s).toLowerCase().includes(q.trim().toLowerCase());
  });
  return (
    <div style={{ maxWidth: "860px", margin: "0 auto", padding: "16px" }}>
      <h2 style={{ marginTop: 0 }}>Suppliers &amp; contacts</h2>
      {err && <div style={{ color: "#c0392b" }}>{err}</div>}
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "8px" }}>
        <input style={{ ...input, flex: "1 1 200px" }} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, contact, email, notes…" />
        <select value={kind} onChange={(e) => setKind(e.target.value)} style={{ ...input, width: "auto" }}>
          <option value="">all kinds</option>
          {KINDS.map((k) => <option key={k}>{k}</option>)}
        </select>
        <button style={small} onClick={() => setAdding((v) => !v)}>{adding ? "Close" : "+ Add"}</button>
      </div>
      <div style={{ marginBottom: "10px" }}>
        {allTags.map((t) => (
          <span key={t} onClick={() => setTag(tag === t ? "" : t)} style={{ ...tagStyle, cursor: "pointer", outline: tag === t ? "1px solid #1f5fbf" : "none" }}>{t}</span>
        ))}
      </div>
      {adding && (
        <div style={{ border: "1px solid #e3e8f0", borderRadius: "10px", padding: "10px 12px", marginBottom: "10px" }}>
          <Editor s={{ kind: "supplier", status: "active", tags: [], contacts: [] }} onDone={async () => { setAdding(false); await reload(); }} />
        </div>
      )}
      {items === null ? <div>Loading…</div> : (
        <>
          {shown.filter((s) => s.kind !== "inspiration").map((s) => <Card key={s.id} s={s} reload={reload} activeTag={tag} setTag={setTag} />)}
          {shown.some((s) => s.kind === "inspiration") && (
            <>
              <h3 style={{ marginTop: "24px" }}>💡 Inspiration</h3>
              <div style={{ fontSize: "13px", color: "#7a8699", marginBottom: "8px" }}>Brands and pages we like for designs and ideas - not suppliers.</div>
              {shown.filter((s) => s.kind === "inspiration").map((s) => <Card key={s.id} s={s} reload={reload} activeTag={tag} setTag={setTag} />)}
            </>
          )}
        </>
      )}
    </div>
  );
}
