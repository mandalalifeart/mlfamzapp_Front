import { useCallback, useEffect, useState } from "react";
import ImageScrollViewer from "./ImageScrollViewer";
import { Link } from "react-router-dom";

// Travel backgammon (per the user 2026-12-08: "create a page for backgammon and upload all images there").
// Static page: designs, sketches, block artwork and the product notes. Images live in
// public/research/backgammon/ (+ 2 older ones in public/research/).
const B = "/research/backgammon/";
const LOCAL_API_BASE = "https://amzapi.mandalalifeart.com";
const KEY = import.meta.env.VITE_PROPOSAL_KEY || "";
const PAGE = "backgammon";

const SPECS = [
  "Roll-up board 46 x 30 cm (18 x 12\"), quilted hand block-printed cotton, 2 cm printed border + striped piping, 2 cm centre bar (folds there).",
  "24 points: base 3.33 cm, height 10.5 cm, 5 cm gap in the middle; alternating plain (thin outline) / filled with a block-print motif.",
  "Rule from 8 Dec 2026: the playing field stays EMPTY – design only the triangles and the border.",
  "Magnetic: flexible magnetic-receptive sheet, 2 pcs 20 x 26 cm under the halves (PVC-sealed), checkers Ø 25 mm with a 10x2 mm magnet; no batting on top of the sheet.",
  "Set: 30 checkers, 2 dice 12 mm, drawstring pouch 18 x 22 cm, 2 ties 2 x 50 cm; packed ~32 x 9 x 9 cm, ~700-800 g.",
  "Market: roll-ups sell under $30, hard/magnetic sets ~$40-48 (WE Games magnetic $47.99) → magnetic roll-up target ~$39.99.",
];

// Prompts for Gemini print generation (per the user 2026-12-08)
const PROMPTS = [
  "Ancient wall painting of floral pattern in city palace at jaipur india historical indian art of textured background",
  "create a backgamon board, that will be printed on fabric 46x30cm , print is done with bkocks , i want the motif and colors to be : Ancient wall painting of floral pattern in city palace at jaipur india",
];

const GROUPS = [
  {
    title: "⭐ Design 1 – chosen",
    note: "Indigo + antique gold, star-lattice triangles, a 12-point star mandala in each half (made before the empty-field rule).",
    items: [
      ["design1_board.jpg", "Design 1 – board"],
      ["design1_mandala.jpg", "Design 1 – mandala (clear)"],
      ["mandala_block_sheet.png", "Mandala block artwork sheet"],
    ],
    files: [
      ["design1_sizes_sketch.pdf", "📐 Sizes sketch (PDF)"],
      ["design1_mandala_block_sheet.pdf", "🪵 Mandala block sheet (PDF)"],
      ["design1_mandala_block_9cm_600dpi.png", "🪵 Mandala block artwork 9 cm, 600 dpi (PNG)"],
    ],
  },
  {
    title: "🆕 Your designs",
    note: "Boards you made / sent.",
    files: [
      ["backgammon_navy_tulip_turkish_border.svg", "✏️ NEW Turkish border – layered SVG for Illustrator"],
      ["backgammon_navy_tulip_turkish_border_300dpi.png", "🖼 NEW Turkish border – 300 dpi PNG"],
      ["backgammon_navy_tulip_turkish_border_strip.png", "Border strip tile"],
      ["backgammon_navy_tulip_turkish_border_corner.png", "Border corner rosette"],
      ["backgammon_navy_tulip.svg", "✏️ Print artwork – layered SVG for Illustrator (460 x 300 mm)"],
      ["backgammon_navy_tulip_300dpi.png", "🖼 Print artwork – 300 dpi PNG for Photoshop"],
      ["backgammon_navy_tulip_motif.png", "🌷 Tulip motif alone (transparent PNG)"],
    ],
    items: [
      ["user_mughal_rose.jpg", "Mughal flower triangles – rose field, indigo/ivory/sage/yellow points (9 Dec)"],
      ["user_mughal_sage.jpg", "Mughal flower triangles – sage field, coral/yellow points (9 Dec)"],
      ["user_ivory_mughal_no_arch.jpg", "Ivory Mughal – arches removed, top row blue/beige, bottom row blue/yellow (9 Dec)"],
      ["user_ivory_mughal_arch.jpg", "Ivory Mughal – original with arch + vase"],
      ["user_ivory_turquoise_tulip.jpg", "Ivory + turquoise Iznik tulips, tulip vine bar + border, quilted ivory pouch (9 Dec)"],
      ["user_jaipur_palace_ivory.jpg", "Jaipur City Palace – ivory field version (9 Dec)"],
      ["user_jaipur_palace_navy.jpg", "⭐ Jaipur City Palace – navy, ivory + indigo triangles, floral bar, red floral border (9 Dec)"],
      ["user_jaipur_palace_colorways_6_10.jpg", "Jaipur City Palace collection – colourways 6–10 (turquoise, emerald, crimson, pistachio, amber)"],
      ["user_mihrab_vase_terracotta.jpg", "Mihrab vase in each half – terracotta"],
      ["user_mihrab_vase_rose.jpg", "Mihrab vase in each half – rose"],
      ["user_mihrab_vase_sage.jpg", "Mihrab vase in each half – sage"],
      ["user_mihrab_vase_saffron.jpg", "Mihrab vase in each half – saffron + cobalt"],
      ["user_mihrab_vase_ivory.jpg", "Mihrab vase in each half – ivory"],
      ["user_jaipur_palace_5_colorways.jpg", "Jaipur City Palace collection – 5 colourways (terracotta, rose, sage, saffron, ivory)"],
      ["navy_tulip_turkish_border_v2.jpg", "Navy tulip board – Turkish border v2: big tulip + carnation, 2.8 cm border"],
      ["navy_tulip_turkish_border_v1.jpg", "Navy tulip board – Turkish border v1 (too small)"],
      ["backgammon_navy_tulip_300dpi.png", "Print artwork (from your design) – flat, exact sizes"],
      ["user_design_navy_tulip_plain.jpg", "Navy + gold, empty field: Iznik tulip/carnation triangles alternating with plain gold-outline triangles, velvet pouch (9 Dec)"],
      ["user_design_navy_tulip_mandala.jpg", "Navy + gold: lattice triangles alternating with Iznik tulip/carnation triangles, a coloured mandala in each half, velvet pouch with tassels (9 Dec)"],
    ],
  },
  {
    title: "🌷 Designs 9-15 – Mughal / Rajasthani, empty field",
    note: "Only triangles + border designed (the current direction).",
    items: [
      ["design9_board.jpg", "D9 – saffron/coral rosettes on navy"],
      ["design10_board.jpg", "D10 – green stems + rust flowers on ivory"],
      ["design11_board.jpg", "D11 – pink Mughal flowers + sage on navy"],
      ["design12_board.jpg", "D12 – orange/green plants on beige"],
      ["design13_board.jpg", "D13 – tree-of-life, mustard/green on cream"],
      ["design14_board.jpg", "D14 – red carnation fresco on cream (Jaipur)"],
      ["design15_board.jpg", "D15 – gold lilies on navy"],
    ],
  },
  {
    title: "🕌 Designs 2-8 – Ottoman Iznik",
    note: "Without the centre medallion (first) and with it.",
    items: [2, 3, 4, 5, 6, 7, 8].flatMap((n) => [
      [`design${n}_board_nomandala.jpg`, `D${n} – empty field`],
      [`design${n}_board.jpg`, `D${n} – with medallion`],
    ]),
  },
  {
    title: "🔺 Triangle (point) studies",
    note: "Your triangle shape filled with Iznik elements (saz flower, tulips, rosettes, blue stems) – for the patterned points.",
    items: [
      ["triangle_iznik_D.png", "Triangle D – fewer, bigger flowers, big saz at the bottom, clear of the border"],
      ["triangle_iznik_B.png", "Triangle B – intertwining stems, tulips + rosettes"],
      ["triangle_iznik_A.png", "Triangle A – tulip spray"],
      ["triangle_iznik_A.jpg", "First try A (too wide)"],
      ["triangle_iznik_B.jpg", "First try B (too wide)"],
    ],
  },
  {
    title: "💡 Inspiration you sent",
    note: "Reference images only - our designs are original, never copy them 1:1 (some are stock images).",
    items: [
      ["inspiration/liked_board.jpg", "Board you liked (base for the 'mandala in each half')"],
      ["inspiration/mandala_marked.jpg", "Mandala - your marked parts"],
      ["inspiration/triangle_shape.jpg", "Your triangle shape"],
      ["inspiration/iznik_spray_elements.jpg", "Iznik elements for the triangle"],
      ...[1, 2, 3, 4, 5, 6, 7].map((n) => [`inspiration/iznik_${n}.jpg`, `Ottoman Iznik ${n} → design D${n + 1}`]),
      ...[1, 2, 3, 4, 5, 6, 7].map((n) => [`inspiration/mughal_${n}.jpg`, `Mughal / Rajasthani ${n} → design D${n + 8}`]),
    ],
  },
  {
    title: "📐 Sketches with sizes",
    items: [
      ["backgammon_sketch_v2.png", "Sketch v2 – rosette in each half"],
      ["backgammon_sketch.png", "Sketch v1 – one centre mandala"],
    ],
    files: [
      ["backgammon_sketch_v2.pdf", "Sketch v2 (PDF)"],
      ["backgammon_sketch.pdf", "Sketch v1 (PDF)"],
    ],
  },
  {
    title: "🔸 Mandala studies",
    items: [
      ["mandala_clear_2.jpg", "Clear redraw (chosen)"],
      ["mandala_clear_1.jpg", "Clear redraw – alt"],
      ["mandala_block_A.jpg", "Block version A – buti flowers"],
      ["mandala_block_B.jpg", "Block version B – dabu dots"],
      ["mandala_block_C.jpg", "Block version C – two-tone"],
    ],
  },
  {
    title: "🧪 Earlier mockups",
    items: [
      ["bg_mock_two_mandala_2.jpg", "Mandala in each half – small"],
      ["bg_mock_two_mandala_1.jpg", "Mandala in each half – big"],
      ["bg_mock_v2_1.jpg", "From sketch v2 – gold border"],
      ["bg_mock_v2_2.jpg", "From sketch v2 – lattice border"],
      ["bg_mock_1.jpg", "First try 1"],
      ["bg_mock_2.jpg", "First try 2 – one big mandala"],
      ["bg_mock_3.jpg", "First try 3 – rolled"],
      ["/research/bg_rollup_blockprint.png", "Idea – block-print roll-up"],
      ["/research/bg_wood_mandala.png", "Idea – wooden board"],
    ],
  },
];

const src = (f) => (f.startsWith("/") ? f : B + f);
const fitStyle = (f) => (f.startsWith("inspiration/") ? "contain" : "cover");
const mini = { fontSize: 11, padding: "2px 6px", borderRadius: 5, border: "1px solid #ccd3df", background: "#fff", cursor: "pointer", margin: 0, width: "auto", color: "#1f2d45" };
const card = { textAlign: "left", background: "#fff", border: "1px solid #ddd", borderRadius: 8, padding: 16, marginBottom: 16 };

export default function BackgammonPage() {
  const [hidden, setHidden] = useState({});
  const [place, setPlace] = useState({});   // file -> "chosen" | "earlier" (per the user 2026-12-09)
  const [view, setView] = useState(null);  // index into allImages
  useEffect(() => {
    fetch(`${LOCAL_API_BASE}/GetPageNotes?page=${PAGE}`).then((r) => r.json()).then((d) => {
      const h = {}, pl = {};
      Object.entries(d.notes || {}).forEach(([k, v]) => {
        if (k.startsWith("hide|")) h[k.slice(5)] = true;
        if (k.startsWith("move|") && v?.text) pl[k.slice(5)] = v.text;
      });
      setHidden(h); setPlace(pl);
    }).catch(() => {});
  }, []);
  const moveTo = async (f, where) => {
    try {
      const r = await fetch(`${LOCAL_API_BASE}/SetPageNote?key=${encodeURIComponent(KEY)}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ page: PAGE, noteKey: `move|${f}`, text: where || "" }),
      });
      const j = await r.json();
      if (j.error) throw new Error(j.error);
      setPlace((pl) => ({ ...pl, [f]: where || undefined }));
    } catch (e) { alert(e.message); }
  };
  const remove = async (f, cap) => {
    if (!window.confirm(`Remove "${cap}" from this page?`)) return;
    try {
      const r = await fetch(`${LOCAL_API_BASE}/SetPageNote?key=${encodeURIComponent(KEY)}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ page: PAGE, noteKey: `hide|${f}`, text: "1" }),
      });
      const j = await r.json();
      if (j.error) throw new Error(j.error);
      setHidden((h) => ({ ...h, [f]: true }));
    } catch (e) { alert(e.message); }
  };
  const EARLIER = "🧪 Earlier mockups";
  const all = GROUPS.flatMap((g) => g.items.map((it) => [g.title, it]));
  const seen = new Set();
  const uniq = all.filter(([, [f]]) => !hidden[f] && !seen.has(f) && seen.add(f));
  const chosen = { title: "⭐ Chosen", note: "Designs you moved here with ⭐.", items: uniq.filter(([, [f]]) => place[f] === "chosen").map(([, it]) => it) };
  const groups = [chosen, ...GROUPS.map((g) => ({
    ...g,
    items: [
      ...uniq.filter(([t, [f]]) => t === g.title && !place[f]).map(([, it]) => it),
      ...(g.title === EARLIER ? uniq.filter(([, [f]]) => place[f] === "earlier").map(([, it]) => it) : []),
    ],
  }))];
  const allImages = groups.flatMap((g) => g.items.map(([f, cap]) => ({ src: src(f), caption: cap })));
  const indexOf = (f) => allImages.findIndex((x) => x.src === src(f));
  const close = useCallback(() => setView(null), []);
  return (
    <div style={{ maxWidth: 1200, margin: "0 auto", padding: 12, fontFamily: "Arial, sans-serif", textAlign: "left" }}>
      <h2 style={{ marginBottom: 4 }}>🎲 Travel backgammon – designs</h2>
      <div style={{ fontSize: 13, color: "#666", marginBottom: 12 }}>
        Magnetic roll-up board in hand block-printed cotton · <Link to="/product-research">Product research →</Link>
      </div>
      <div style={card}>
        <h3 style={{ marginTop: 0 }}>Spec & notes</h3>
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, lineHeight: 1.5 }}>
          {SPECS.map((s) => <li key={s}>{s}</li>)}
        </ul>
      </div>
      <div style={card}>
        <h3 style={{ marginTop: 0 }}>✍️ Gemini prompts for prints</h3>
        {PROMPTS.map((t) => (
          <div key={t} style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 6 }}>
            <code style={{ flex: 1, background: "#f4f6fa", padding: "6px 8px", borderRadius: 6, fontSize: 13, whiteSpace: "pre-wrap" }}>{t}</code>
            <button onClick={() => navigator.clipboard?.writeText(t)} style={{ fontSize: 12, padding: "4px 8px", cursor: "pointer" }}>Copy</button>
          </div>
        ))}
      </div>
      {groups.filter((g) => g.items.length || g.files).map((g) => (
        <div key={g.title} style={card}>
          <h3 style={{ marginTop: 0, marginBottom: 4 }}>{g.title}</h3>
          {g.note && <div style={{ fontSize: 13, color: "#555", marginBottom: 8 }}>{g.note}</div>}
          {g.files && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 10, fontSize: 14 }}>
              {g.files.map(([f, l]) => <a key={f} href={src(f)} target="_blank" rel="noreferrer">{l}</a>)}
            </div>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 10 }}>
            {g.items.map(([f, cap]) => (
              <div key={f} style={{ position: "relative" }}>
                <img src={src(f)} alt={cap} loading="lazy" onClick={() => setView(indexOf(f))}
                  style={{ width: "100%", height: 180, objectFit: fitStyle(f), borderRadius: 6, background: "#eee", display: "block", cursor: "zoom-in" }} />
                <div style={{ fontSize: 12, marginTop: 3 }}>{cap}</div>
                <div style={{ display: "flex", gap: 6, marginTop: 3 }}>
                  {place[f] !== "chosen" && <button onClick={() => moveTo(f, "chosen")} style={mini}>⭐ Move to chosen</button>}
                  {place[f] !== "earlier" && g.title !== EARLIER && <button onClick={() => moveTo(f, "earlier")} style={mini}>↓ Move to earlier</button>}
                  {place[f] && <button onClick={() => moveTo(f, "")} style={mini}>↩ Back</button>}
                </div>
                <button title="Remove this image" onClick={() => remove(f, cap)}
                  style={{ position: "absolute", top: 4, right: 4, width: 26, height: 26, padding: 0, borderRadius: "50%", border: "none", background: "rgba(0,0,0,.55)", color: "#fff", cursor: "pointer", fontSize: 14, lineHeight: "26px" }}>✕</button>
              </div>
            ))}
          </div>
        </div>
      ))}
      {view !== null && view >= 0 && <ImageScrollViewer images={allImages} start={view} onClose={close} />}
    </div>
  );
}
