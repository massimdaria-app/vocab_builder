import { useState, useEffect, useCallback } from "react";
import { VOCABULARY as V } from "./vocabulary.js";

const CM = {
  "Business": { color: "#0ea5e9", icon: "💼" },
  "Economist": { color: "#f59e0b", icon: "📰" },
  "Advanced": { color: "#ef4444", icon: "🎯" },
  "Idiom": { color: "#8b5cf6", icon: "💬" },
  "Phrasal Verb": { color: "#10b981", icon: "🔗" },
  "Collocation": { color: "#f97316", icon: "🧩" },
  "Geopolitics": { color: "#ec4899", icon: "🌍" },
};

const SK = "flashcards-v6";
const f = "'DM Sans', sans-serif";

export default function App() {
  const [day, setDay] = useState(1);
  const [cards, setCards] = useState([]);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [mode, setMode] = useState("menu");
  const [prog, setProg] = useState({});
  const [qAns, setQAns] = useState(null);
  const [qOpts, setQOpts] = useState([]);
  const [score, setScore] = useState({ c: 0, t: 0 });
  const [fCat, setFCat] = useState("All");
  const [anim, setAnim] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SK);
      if (raw) {
        const p = JSON.parse(raw);
        setProg(p.progress || {});
        setDay(p.day || 1);
      }
    } catch (e) {}
    setReady(true);
  }, []);

  const save = useCallback((np, d) => {
    try {
      localStorage.setItem(SK, JSON.stringify({ progress: np, day: d }));
    } catch (e) {}
  }, []);

  const dc = V.filter(c => c.day === day);
  const fc = fCat === "All" ? dc : dc.filter(c => c.category === fCat);
  const td = 14;

  const mark = (w, l) => {
    const np = { ...prog, [w]: { l, t: Date.now() } };
    setProg(np);
    save(np, day);
  };

  const startLearn = () => { setCards(fc); setIdx(0); setFlipped(false); setMode("learn"); };
  const startReview = () => {
    const rc = dc.filter(c => prog[c.word] && prog[c.word].l < 3);
    setCards(rc.length ? rc : dc);
    setIdx(0); setFlipped(false); setMode("review");
  };

  const genOpts = (cl, i, field) => {
    const cor = cl[i];
    const pool = V.filter(c => c.word !== cor.word).sort(() => Math.random() - 0.5).slice(0, 3);
    setQOpts([...pool.map(c => c[field]), cor[field]].sort(() => Math.random() - 0.5));
  };

  const startQuiz = (qm) => {
    const sh = [...dc].sort(() => Math.random() - 0.5);
    setCards(sh); setIdx(0); setQAns(null); setScore({ c: 0, t: 0 });
    const field = qm === "quiz_def" ? "definition" : qm === "quiz_en_ru" ? "russian" : "word";
    genOpts(sh, 0, field);
    setMode(qm);
  };

  const getCA = (card) => mode === "quiz_def" ? card.definition : mode === "quiz_en_ru" ? card.russian : card.word;
  const getQ = (card) => mode === "quiz_ru_en" ? card.russian : card.word;
  const getQL = () => mode === "quiz_def" ? "Choose the correct definition:" : mode === "quiz_en_ru" ? "Выбери правильный перевод:" : "Выбери английское слово:";
  const getBadge = () => mode === "quiz_def"
    ? { l: "🎯 Definition Quiz", c: "#10b981", bg: "rgba(16,185,129,0.1)", b: "rgba(16,185,129,0.2)" }
    : mode === "quiz_en_ru"
    ? { l: "🇬🇧→🇷🇺 EN → RU", c: "#ec4899", bg: "rgba(236,72,153,0.1)", b: "rgba(236,72,153,0.2)" }
    : { l: "🇷🇺→🇬🇧 RU → EN", c: "#0ea5e9", bg: "rgba(14,165,233,0.1)", b: "rgba(14,165,233,0.2)" };

  const handleQA = (ans) => {
    const ok = getCA(cards[idx]) === ans;
    setQAns({ s: ans, ok });
    if (ok) mark(cards[idx].word, Math.min((prog[cards[idx].word]?.l || 0) + 1, 3));
    setScore(s => ({ c: s.c + (ok ? 1 : 0), t: s.t + 1 }));
  };

  const next = (dir = 1) => {
    setAnim(dir > 0 ? "sl" : "sr");
    setTimeout(() => {
      setFlipped(false); setQAns(null);
      const ni = idx + dir;
      if (ni >= 0 && ni < cards.length) {
        setIdx(ni);
        if (mode.startsWith("quiz")) {
          const field = mode === "quiz_def" ? "definition" : mode === "quiz_en_ru" ? "russian" : "word";
          genOpts(cards, ni, field);
        }
      }
      setAnim("");
    }, 220);
  };

  const ds = (d) => {
    const dc2 = V.filter(c => c.day === d);
    const m = dc2.filter(c => prog[c.word]?.l >= 3).length;
    const l = dc2.filter(c => prog[c.word] && prog[c.word].l < 3).length;
    return { total: dc2.length, m, l, n: dc2.length - m - l };
  };

  const ts = () => {
    const m = V.filter(c => prog[c.word]?.l >= 3).length;
    const l = V.filter(c => prog[c.word] && prog[c.word].l < 3).length;
    return { total: V.length, m, l, n: V.length - m - l };
  };

  if (!ready) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", fontFamily: f, background: "#0c0c0c", color: "#555" }}>
      <div style={{ fontSize: 20 }}>Loading...</div>
    </div>
  );

  const ll = (l) => l >= 3 ? "Mastered ✨" : l === 2 ? "Almost 🔥" : l === 1 ? "Learning 📖" : "New ✦";
  const lc = (l) => l >= 3 ? "#10b981" : l === 2 ? "#f59e0b" : l === 1 ? "#3b82f6" : "#525252";
  const isQ = mode.startsWith("quiz");

  return (
    <div style={{ fontFamily: f, minHeight: "100vh", background: "#0c0c0c", color: "#d4d4d4" }}>
      <style>{`
        @keyframes sl { from{transform:translateX(0);opacity:1}to{transform:translateX(-40px);opacity:0} }
        @keyframes sr { from{transform:translateX(0);opacity:1}to{transform:translateX(40px);opacity:0} }
        @keyframes fi { from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)} }
        @keyframes fp { from{transform:rotateY(90deg)}to{transform:rotateY(0)} }
        .sl{animation:sl .22s ease forwards}.sr{animation:sr .22s ease forwards}
        .fi{animation:fi .35s ease}.fp{animation:fp .3s ease}
        .hl{transition:all .15s ease;cursor:pointer}
        .hl:hover{transform:translateY(-1px);box-shadow:0 4px 20px rgba(0,0,0,.4)}
        *{box-sizing:border-box}
        ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-thumb{background:#262626;border-radius:2px}
        body{margin:0;background:#0c0c0c}
      `}</style>

      {/* HEADER */}
      <div style={{ padding: "16px 20px 14px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid #1a1a1a", background: "#0c0c0c", position: "sticky", top: 0, zIndex: 100 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {mode !== "menu" && (
            <button onClick={() => setMode("menu")} style={{ background: "#171717", border: "1px solid #262626", color: "#737373", borderRadius: 8, padding: "6px 10px", cursor: "pointer", fontSize: 13, fontFamily: f }}>←</button>
          )}
          <div>
            <div style={{ fontSize: 17, fontWeight: 700, color: "#e5e5e5", letterSpacing: "-.02em" }}>Vocab Builder</div>
            <div style={{ fontSize: 11, color: "#525252", marginTop: 1 }}>{ts().m}/{V.length} mastered · Economist / FT level</div>
          </div>
        </div>
        <button onClick={() => setMode("stats")} style={{ background: mode === "stats" ? "#1a1a1a" : "transparent", border: "1px solid #262626", color: "#737373", borderRadius: 8, padding: "6px 12px", cursor: "pointer", fontSize: 12, fontFamily: f }}>Stats</button>
      </div>

      <div style={{ maxWidth: 500, margin: "0 auto", padding: "14px 14px 40px" }}>

        {/* MENU */}
        {mode === "menu" && (
          <div className="fi">
            <div style={{ marginBottom: 18 }}>
              <div style={{ fontSize: 11, color: "#525252", marginBottom: 8, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".06em" }}>Day</div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {Array.from({ length: td }, (_, i) => i + 1).map(d => {
                  const s = ds(d);
                  const pct = Math.round((s.m / s.total) * 100);
                  const act = d === day;
                  return (
                    <button key={d} onClick={() => { setDay(d); save(prog, d); }} className="hl" style={{ width: 58, padding: "8px 0", borderRadius: 8, border: act ? "1px solid #404040" : "1px solid #1a1a1a", background: act ? "#1a1a1a" : "#111", color: act ? "#e5e5e5" : "#525252", cursor: "pointer", fontFamily: f, textAlign: "center", position: "relative", overflow: "hidden" }}>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{d}</div>
                      <div style={{ fontSize: 10, marginTop: 2, color: pct === 100 ? "#10b981" : "#404040" }}>{pct}%</div>
                      <div style={{ position: "absolute", bottom: 0, left: 0, height: 2, width: pct + "%", background: pct === 100 ? "#10b981" : "#404040", transition: "width .3s" }} />
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ background: "#111", border: "1px solid #1a1a1a", borderRadius: 12, padding: 16, marginBottom: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
                <span style={{ fontSize: 15, fontWeight: 600, color: "#e5e5e5" }}>Day {day}</span>
                <span style={{ fontSize: 12, color: "#525252" }}>{dc.length} words</span>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
                {Object.entries(CM).map(([cat, meta]) => {
                  const n = dc.filter(x => x.category === cat).length;
                  return n ? (
                    <span key={cat} style={{ fontSize: 11, padding: "3px 8px", borderRadius: 12, background: meta.color + "12", color: meta.color, border: "1px solid " + meta.color + "25" }}>{meta.icon} {n}</span>
                  ) : null;
                })}
              </div>
              {(() => { const s = ds(day); return (
                <div>
                  <div style={{ display: "flex", gap: 2, height: 4, borderRadius: 2, overflow: "hidden", background: "#1a1a1a" }}>
                    <div style={{ width: (s.m / s.total * 100) + "%", background: "#10b981", transition: "width .4s" }} />
                    <div style={{ width: (s.l / s.total * 100) + "%", background: "#f59e0b", transition: "width .4s" }} />
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6, fontSize: 11, color: "#525252" }}>
                    <span>✨ {s.m}</span><span>📖 {s.l}</span><span>✦ {s.n} new</span>
                  </div>
                </div>
              ); })()}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {[
                { label: "📚 Learn Cards", sub: "Flip & study", action: startLearn, c: "#e5e5e5", bg: "#171717", bc: "#262626" },
                { label: "🔄 Review Weak", sub: "Focus on gaps", action: startReview, c: "#f59e0b", bg: "#f59e0b08", bc: "#f59e0b25" },
              ].map((b, i) => (
                <button key={i} onClick={b.action} className="hl" style={{ width: "100%", padding: "14px 16px", borderRadius: 10, border: "1px solid " + b.bc, background: b.bg, color: b.c, cursor: "pointer", fontFamily: f, fontSize: 14, fontWeight: 600, textAlign: "left", display: "flex", justifyContent: "space-between" }}>
                  <span>{b.label}</span><span style={{ fontSize: 12, fontWeight: 400, opacity: .5 }}>{b.sub} →</span>
                </button>
              ))}

              <div style={{ marginTop: 6, fontSize: 11, color: "#404040", fontWeight: 600, textTransform: "uppercase", letterSpacing: ".06em" }}>Quiz</div>
              {[
                { label: "🎯 Definition", sub: "EN → EN definition", action: () => startQuiz("quiz_def"), c: "#10b981", bc: "#10b98125" },
                { label: "🇬🇧→🇷🇺 EN → Русский", sub: "Word → перевод", action: () => startQuiz("quiz_en_ru"), c: "#ec4899", bc: "#ec489925" },
                { label: "🇷🇺→🇬🇧 Русский → EN", sub: "Перевод → word", action: () => startQuiz("quiz_ru_en"), c: "#0ea5e9", bc: "#0ea5e925" },
              ].map((b, i) => (
                <button key={i} onClick={b.action} className="hl" style={{ width: "100%", padding: "12px 16px", borderRadius: 10, border: "1px solid " + b.bc, background: "transparent", color: b.c, cursor: "pointer", fontFamily: f, fontSize: 14, fontWeight: 600, textAlign: "left", display: "flex", justifyContent: "space-between" }}>
                  <span>{b.label}</span><span style={{ fontSize: 11, fontWeight: 400, opacity: .5 }}>{b.sub} →</span>
                </button>
              ))}
            </div>

            <div style={{ marginTop: 14 }}>
              <div style={{ fontSize: 11, color: "#404040", marginBottom: 6 }}>Filter:</div>
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                {["All", ...Object.keys(CM)].map(cat => (
                  <button key={cat} onClick={() => setFCat(cat)} style={{ padding: "4px 10px", borderRadius: 12, border: "1px solid", borderColor: fCat === cat ? "#404040" : "#1a1a1a", background: fCat === cat ? "#1a1a1a" : "transparent", color: fCat === cat ? "#d4d4d4" : "#525252", cursor: "pointer", fontSize: 11, fontFamily: f }}>
                    {cat === "All" ? "All" : CM[cat].icon + " " + cat}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* LEARN / REVIEW */}
        {(mode === "learn" || mode === "review") && cards.length > 0 && (
          <div className="fi">
            <div style={{ textAlign: "center", marginBottom: 14, color: "#525252", fontSize: 13 }}>{idx + 1}/{cards.length}</div>

            <div className={"hl " + anim + " " + (flipped ? "fp" : "")} onClick={() => setFlipped(!flipped)} style={{ background: flipped ? "#141414" : "#111", border: "1px solid", borderColor: flipped ? "#262626" : "#1a1a1a", borderRadius: 14, padding: 24, minHeight: 280, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", textAlign: "center", position: "relative", cursor: "pointer" }}>
              <div style={{ position: "absolute", top: 14, left: 14, fontSize: 10, padding: "3px 8px", borderRadius: 12, background: CM[cards[idx].category].color + "12", color: CM[cards[idx].category].color }}>{CM[cards[idx].category].icon} {cards[idx].category}</div>
              <div style={{ position: "absolute", top: 14, right: 14, fontSize: 10, padding: "3px 8px", borderRadius: 12, color: lc(prog[cards[idx].word]?.l || 0) }}>{ll(prog[cards[idx].word]?.l || 0)}</div>

              {!flipped ? (
                <>
                  <div style={{ fontSize: 26, fontWeight: 700, color: "#f5f5f5", marginBottom: 8 }}>{cards[idx].word}</div>
                  <div style={{ fontSize: 12, color: "#404040" }}>Tap to reveal</div>
                </>
              ) : (
                <>
                  <div style={{ fontSize: 20, fontWeight: 600, color: "#d4d4d4", marginBottom: 6 }}>{cards[idx].word}</div>
                  <div style={{ fontSize: 14, color: "#a3a3a3", lineHeight: 1.5, marginBottom: 8 }}>{cards[idx].definition}</div>
                  <div style={{ fontSize: 15, color: "#ec4899", fontWeight: 600, marginBottom: 12, padding: "6px 14px", background: "#ec489910", borderRadius: 8, border: "1px solid #ec489920" }}>{cards[idx].russian}</div>
                  <div style={{ fontSize: 13, color: "#737373", fontStyle: "italic", padding: "10px 14px", background: "#0a0a0a", borderRadius: 10, lineHeight: 1.5, width: "100%" }}>"{cards[idx].example}"</div>
                </>
              )}
            </div>

            {flipped && (
              <div className="fi" style={{ display: "flex", gap: 6, marginTop: 14 }}>
                {[{ l: "Again", v: 0, c: "#ef4444" }, { l: "Hard", v: 1, c: "#f59e0b" }, { l: "Good", v: 2, c: "#3b82f6" }, { l: "Easy", v: 3, c: "#10b981" }].map(b => (
                  <button key={b.v} onClick={() => { mark(cards[idx].word, b.v); idx < cards.length - 1 ? next(1) : setMode("menu"); }} style={{ flex: 1, padding: "10px 4px", borderRadius: 8, border: "1px solid " + b.c + "30", background: b.c + "10", color: b.c, cursor: "pointer", fontSize: 12, fontFamily: f, fontWeight: 600 }}>{b.l}</button>
                ))}
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 14 }}>
              <button onClick={() => idx > 0 && next(-1)} style={{ padding: "8px 16px", borderRadius: 8, border: "1px solid #1a1a1a", background: "transparent", color: idx > 0 ? "#737373" : "#262626", cursor: idx > 0 ? "pointer" : "default", fontFamily: f, fontSize: 13 }}>← Prev</button>
              <button onClick={() => idx < cards.length - 1 && next(1)} style={{ padding: "8px 16px", borderRadius: 8, border: "1px solid #1a1a1a", background: "transparent", color: idx < cards.length - 1 ? "#737373" : "#262626", cursor: idx < cards.length - 1 ? "pointer" : "default", fontFamily: f, fontSize: 13 }}>Next →</button>
            </div>
          </div>
        )}

        {/* QUIZ */}
        {isQ && cards.length > 0 && (
          <div className="fi">
            <div style={{ textAlign: "center", marginBottom: 10 }}>
              <span style={{ color: "#525252", fontSize: 13 }}>{idx + 1}/{cards.length}</span>
              <span style={{ marginLeft: 14, color: "#10b981", fontSize: 13, fontWeight: 600 }}>{score.c}/{score.t}</span>
            </div>

            {(() => { const bd = getBadge(); return (
              <div style={{ textAlign: "center", marginBottom: 10 }}>
                <span style={{ fontSize: 11, padding: "3px 10px", borderRadius: 12, background: bd.bg, color: bd.c, border: "1px solid " + bd.b }}>{bd.l}</span>
              </div>
            ); })()}

            <div className={anim} style={{ background: "#111", border: "1px solid #1a1a1a", borderRadius: 14, padding: 24, textAlign: "center", marginBottom: 14 }}>
              <div style={{ fontSize: 10, padding: "3px 8px", borderRadius: 12, background: CM[cards[idx].category].color + "12", color: CM[cards[idx].category].color, display: "inline-block", marginBottom: 14 }}>{CM[cards[idx].category].icon} {cards[idx].category}</div>
              <div style={{ fontSize: mode === "quiz_ru_en" ? 18 : 24, fontWeight: 700, color: "#f5f5f5", marginBottom: 6, lineHeight: 1.3 }}>{getQ(cards[idx])}</div>
              <div style={{ fontSize: 12, color: "#525252" }}>{getQL()}</div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {qOpts.map((opt, i) => {
                const cv = getCA(cards[idx]);
                const sel = qAns?.s === opt;
                const cor = opt === cv;
                let bg = "#111", bc = "#1a1a1a", tc = "#d4d4d4";
                if (qAns) {
                  if (cor) { bg = "#10b98110"; bc = "#10b981"; tc = "#10b981"; }
                  else if (sel) { bg = "#ef444410"; bc = "#ef4444"; tc = "#ef4444"; }
                }
                return (
                  <button key={i} onClick={() => !qAns && handleQA(opt)} style={{ padding: "12px 14px", borderRadius: 10, border: "1px solid " + bc, background: bg, color: tc, cursor: qAns ? "default" : "pointer", fontFamily: f, fontSize: 13, textAlign: "left", lineHeight: 1.5, transition: "all .15s" }}>{opt}</button>
                );
              })}
            </div>

            {qAns && (
              <div className="fi" style={{ marginTop: 14, padding: "14px", borderRadius: 10, background: "#0a0a0a", lineHeight: 1.5, border: "1px solid #1a1a1a" }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: "#d4d4d4", marginBottom: 3 }}>{cards[idx].word}</div>
                <div style={{ fontSize: 13, color: "#a3a3a3", marginBottom: 3 }}>{cards[idx].definition}</div>
                <div style={{ fontSize: 13, color: "#ec4899", marginBottom: 5 }}>{cards[idx].russian}</div>
                <div style={{ fontSize: 12, color: "#525252", fontStyle: "italic" }}>"{cards[idx].example}"</div>
              </div>
            )}

            {qAns && (
              <button className="fi hl" onClick={() => { idx < cards.length - 1 ? next(1) : setMode("menu"); }} style={{ width: "100%", marginTop: 14, padding: "12px", borderRadius: 10, border: "1px solid #262626", background: "#171717", color: "#e5e5e5", cursor: "pointer", fontFamily: f, fontSize: 14, fontWeight: 600 }}>
                {idx < cards.length - 1 ? "Next →" : "Finish! " + score.c + "/" + score.t + " 🎉"}
              </button>
            )}
          </div>
        )}

        {/* STATS */}
        {mode === "stats" && (
          <div className="fi">
            <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 18, color: "#e5e5e5" }}>Progress</div>
            <div style={{ background: "#111", border: "1px solid #1a1a1a", borderRadius: 12, padding: 18, marginBottom: 18 }}>
              {(() => { const s = ts(); return (
                <>
                  <div style={{ display: "flex", justifyContent: "space-around", marginBottom: 14 }}>
                    {[{ v: s.m, l: "Mastered", c: "#10b981" }, { v: s.l, l: "Learning", c: "#f59e0b" }, { v: s.n, l: "New", c: "#525252" }].map(x => (
                      <div key={x.l} style={{ textAlign: "center" }}>
                        <div style={{ fontSize: 28, fontWeight: 700, color: x.c }}>{x.v}</div>
                        <div style={{ fontSize: 11, color: "#525252" }}>{x.l}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{ height: 4, borderRadius: 2, overflow: "hidden", background: "#1a1a1a", display: "flex" }}>
                    <div style={{ width: (s.m / s.total * 100) + "%", background: "#10b981" }} />
                    <div style={{ width: (s.l / s.total * 100) + "%", background: "#f59e0b" }} />
                  </div>
                  <div style={{ textAlign: "center", marginTop: 8, fontSize: 13, color: "#737373" }}>{Math.round(s.m / s.total * 100)}% of {s.total}</div>
                </>
              ); })()}
            </div>

            <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 10, color: "#e5e5e5" }}>By Day</div>
            {Array.from({ length: td }, (_, i) => i + 1).map(d => {
              const s = ds(d);
              const p = Math.round(s.m / s.total * 100);
              return (
                <div key={d} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderBottom: "1px solid #141414" }}>
                  <div style={{ width: 50, fontSize: 13, fontWeight: 600, color: "#737373" }}>Day {d}</div>
                  <div style={{ flex: 1, height: 4, borderRadius: 2, overflow: "hidden", background: "#1a1a1a", display: "flex" }}>
                    <div style={{ width: (s.m / s.total * 100) + "%", background: "#10b981" }} />
                    <div style={{ width: (s.l / s.total * 100) + "%", background: "#f59e0b" }} />
                  </div>
                  <div style={{ width: 40, textAlign: "right", fontSize: 12, color: p === 100 ? "#10b981" : "#525252" }}>{p}%</div>
                </div>
              );
            })}

            <div style={{ fontSize: 14, fontWeight: 600, marginTop: 20, marginBottom: 10, color: "#e5e5e5" }}>By Category</div>
            {Object.entries(CM).map(([cat, meta]) => {
              const cc = V.filter(c => c.category === cat);
              const m = cc.filter(c => prog[c.word]?.l >= 3).length;
              return (
                <div key={cat} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: "1px solid #141414" }}>
                  <div style={{ width: 110, fontSize: 12, color: meta.color }}>{meta.icon} {cat}</div>
                  <div style={{ flex: 1, height: 4, borderRadius: 2, overflow: "hidden", background: "#1a1a1a" }}>
                    <div style={{ width: (m / cc.length * 100) + "%", background: meta.color, height: "100%" }} />
                  </div>
                  <div style={{ width: 50, textAlign: "right", fontSize: 11, color: "#525252" }}>{m}/{cc.length}</div>
                </div>
              );
            })}

            <button onClick={() => {
              if (confirm("Reset all progress?")) {
                setProg({});
                setDay(1);
                try { localStorage.removeItem(SK); } catch(e) {}
              }
            }} style={{ marginTop: 20, width: "100%", padding: "10px", borderRadius: 8, border: "1px solid #ef444425", background: "#ef444408", color: "#ef4444", cursor: "pointer", fontFamily: f, fontSize: 13 }}>
              Reset All Progress
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
