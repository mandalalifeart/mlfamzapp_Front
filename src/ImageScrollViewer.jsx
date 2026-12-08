import { useEffect, useRef } from "react";

// Full-screen viewer (per the user 2026-12-08): opens at the clicked image and lets you scroll
// through ALL images of the page. Click the dark background / ✕ / Esc to close.
export default function ImageScrollViewer({ images, start = 0, onClose }) {
  const refs = useRef([]);
  useEffect(() => {
    const el = refs.current[start];
    if (el) el.scrollIntoView({ block: "start" });
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [start, onClose]);
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.92)", zIndex: 1000, overflowY: "auto", padding: "12px 12px 60px" }}>
      <button onClick={onClose} title="Close (Esc)"
        style={{ position: "fixed", top: 10, right: 14, zIndex: 1001, width: 40, height: 40, borderRadius: "50%", border: "none", background: "rgba(255,255,255,.9)", fontSize: 20, cursor: "pointer", padding: 0 }}>✕</button>
      {images.map((im, i) => (
        <div key={im.src + i} ref={(el) => (refs.current[i] = el)} style={{ maxWidth: 1100, margin: "0 auto 28px", textAlign: "center" }}>
          <img src={im.src} alt={im.caption || ""} onClick={(e) => e.stopPropagation()} loading="lazy"
            style={{ maxWidth: "100%", maxHeight: "88vh", borderRadius: 6, display: "block", margin: "0 auto" }} />
          {im.caption && <div style={{ color: "#ddd", fontSize: 14, marginTop: 6 }}>{i + 1}/{images.length} · {im.caption}</div>}
        </div>
      ))}
    </div>
  );
}
