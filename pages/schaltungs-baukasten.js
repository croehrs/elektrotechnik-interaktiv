// Schaltungs-Baukasten: Wechselstromschaltung selbst zusammenstecken und das Zeigerdiagramm live sehen.
//
//   · Bauen     — R, L, C per Drag & Drop (oder Antippen) in die Schaltung, max. 4 Bauteile.
//                 Struktur: Serie von Blöcken, ein Block = Parallelzweige, ein Zweig = Bauteile in Serie.
//                 Damit gehen z. B. Serien-RLC, R ∥ C, C ∥ (R + L), R + (L ∥ C).
//   · Anschauen — alle Teilzeiger, Z, φ, rotierende Zeiger mit u(t), i(t), Frequenz-Schieber.
//   · Zeichnen  — die Zeiger selbst ins Raster zeichnen und kontrollieren lassen (wie im Zeiger-Baukasten).
//   · Zielaufgaben — «Bau eine Schaltung, bei der …» mit automatischer Kontrolle.
//
// Konvention wie in der Vorlesung: u(t) = Re{û·e^{jωt}}, Z_L = jωL, Z_C = 1/(jωC), φ = φ_u − φ_i.
// Werte: L in mH, C in µF, ω in 1/s. Bei ω = 1000 1/s gilt ωL [Ω] = L [mH] und 1/(ωC) [Ω] = 1000/C [µF].

(function () {
  // ---------- Komplexe Zahlen ----------
  const cx = (re, im = 0) => ({ re, im });
  const cadd = (a, b) => cx(a.re + b.re, a.im + b.im);
  const csub = (a, b) => cx(a.re - b.re, a.im - b.im);
  const cmul = (a, b) => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
  const cdiv = (a, b) => { const d = b.re * b.re + b.im * b.im; return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); };
  const cabs = (a) => Math.hypot(a.re, a.im);
  const carg = (a) => Math.atan2(a.im, a.re);
  const cinv = (a) => cdiv(cx(1), a);
  const crot = (a, th) => cmul(a, cx(Math.cos(th), Math.sin(th)));
  const deg = (r) => (r * 180) / Math.PI;
  const wrap180 = (a) => { const x = ((a + 180) % 360 + 360) % 360 - 180; return x === -180 ? 180 : x; };
  const EPS = 1e-9;

  // ---------- Formatierung ----------
  const nfmt = (v, d = 2) => {
    const k = Math.pow(10, d);
    let r = Math.round(v * k) / k;
    if (Object.is(r, -0)) r = 0;
    return String(r).replace('-', '−');
  };
  function cfmt(z, d = 2) {
    const k = Math.pow(10, d);
    const a = Math.round(z.re * k) / k, b = Math.round(z.im * k) / k;
    const bs = Math.abs(b) === 1 ? '' : nfmt(Math.abs(b), d);
    if (Math.abs(b) < 1e-12) return nfmt(a, d);
    if (Math.abs(a) < 1e-12) return (b < 0 ? '−' : '') + 'j' + bs;
    return nfmt(a, d) + (b < 0 ? ' − ' : ' + ') + 'j' + bs;
  }
  const ctex = (z) => cfmt(z).replace(/−/g, '-');
  const qHTML = (q) => `<span class="zb-q"><span class="zb-u">${q.base}</span>${q.sub ? `<sub>${q.sub}</sub>` : ''}</span>`;
  const qTEX = (q) => `\\underline{\\hat{${q.base === 'û' ? 'u' : '\\imath'}}}${q.sub ? `_{${q.sub}}` : ''}`;
  const colorVar = { amber: 'var(--c1)', cyan: 'var(--c2)', violet: 'var(--c3)', green: 'var(--c4)', red: 'var(--c5)', fg: 'var(--fg)', mute: 'var(--fg-mute)' };
  const EL_COL = ['amber', 'violet', 'cyan', 'red'];

  // ---------- Bauteile ----------
  const C_WERTE = [50, 100, 125, 200, 250, 500, 1000, 2000]; // µF → bei ω = 1000: 20, 10, 8, 5, 4, 2, 1, 0.5 Ω
  const TYP = {
    R: { name: 'Widerstand', min: 0.5, max: 20, step: 0.5, def: 2, fmt: (v) => nfmt(v) + ' Ω' },
    L: { name: 'Spule', min: 0.5, max: 20, step: 0.5, def: 2, fmt: (v) => nfmt(v) + ' mH' },
    C: { name: 'Kondensator', def: 1000, fmt: (v) => v + ' µF' },
  };
  function zEl(e, w) {
    if (e.type === 'R') return cx(e.val);
    if (e.type === 'L') return cx(0, w * e.val * 1e-3);
    return cx(0, -1 / (w * e.val * 1e-6));
  }
  const MAX_EL = 4;
  const W_MIN = 100, W_MAX = 5000;

  // ---------- Schaltplan-Symbole (SVG, Farben über CSS-Variablen) ----------
  const S = {
    R: (x, y) => `<rect x="${x - 16}" y="${y - 7}" width="32" height="14" fill="var(--bg)" stroke="currentColor" stroke-width="2"/>`,
    C: (x, y) => `<rect x="${x - 6}" y="${y - 15}" width="12" height="30" fill="var(--bg)"/><line x1="${x - 4}" y1="${y - 13}" x2="${x - 4}" y2="${y + 13}" stroke="currentColor" stroke-width="3"/><line x1="${x + 4}" y1="${y - 13}" x2="${x + 4}" y2="${y + 13}" stroke="currentColor" stroke-width="3"/>`,
    L: (x, y) => {
      let d = `M${x - 18},${y}`;
      for (let i = 0; i < 4; i++) d += ' a4.5,5 0 0 1 9,0';
      return `<rect x="${x - 19}" y="${y - 7}" width="38" height="9" fill="var(--bg)"/><path d="${d}" fill="none" stroke="currentColor" stroke-width="2"/>`;
    },
    srcU: (x, y) => `<circle cx="${x}" cy="${y}" r="14" fill="var(--bg)" stroke="currentColor" stroke-width="2"/><path d="M${x - 8},${y} q4,-8 8,0 t8,0" fill="none" stroke="currentColor" stroke-width="1.8"/>`,
    srcI: (x, y) => `<circle cx="${x}" cy="${y}" r="14" fill="var(--bg)" stroke="currentColor" stroke-width="2"/><line x1="${x}" y1="${y + 9}" x2="${x}" y2="${y - 7}" stroke="currentColor" stroke-width="2"/><polygon points="${x},${y - 10} ${x - 4},${y - 3} ${x + 4},${y - 3}" fill="currentColor"/>`,
  };
  const symMini = (t) => `<svg viewBox="0 0 48 24" width="44" height="22" style="color:var(--fg)"><line x1="0" y1="12" x2="48" y2="12" stroke="currentColor" stroke-width="2"/>${S[t](24, 12)}</svg>`;

  // ---------- CSS ----------
  function injectCSS() {
    if (document.getElementById('sb-style')) return;
    const css = `
.sb-palette{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}
.sb-part{display:inline-flex;align-items:center;gap:8px;background:var(--panel-2);border:1px solid var(--line-2);border-radius:9px;padding:6px 12px 6px 8px;font:600 13px var(--sans);color:var(--fg);cursor:grab;touch-action:none;user-select:none}
.sb-part:hover{border-color:var(--c2)}
.sb-part.disabled{opacity:.4;cursor:not-allowed}
.sb-trash{margin-left:auto;display:inline-flex;align-items:center;gap:6px;border:1.5px dashed var(--line-2);border-radius:9px;padding:7px 12px;font:600 12.5px var(--sans);color:var(--fg-mute)}
.sb-trash.hot{border-color:var(--bad);color:var(--bad)}
.sb-templates{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:2px 0 10px}
.sb-templates .btn{font-size:12.5px;padding:6px 10px}
.sb-schem{background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:8px;overflow-x:auto}
.sb-svg{display:block;color:var(--fg);max-width:100%;height:auto;touch-action:none}
.sb-t{font:13px var(--sans);fill:currentColor}
.sb-v{font:11px var(--mono);fill:var(--fg-mute)}
.sb-drop{fill:transparent;stroke:none}
.sb-dragging .sb-drop{fill:var(--c2);fill-opacity:.10;stroke:var(--c2);stroke-dasharray:4 3;stroke-width:1.2}
.sb-dragging .sb-drop.hot{fill-opacity:.35}
.sb-droptxt{font:600 12px var(--sans);fill:var(--c2);opacity:0;pointer-events:none}
.sb-dragging .sb-droptxt{opacity:.9}
.sb-el{cursor:grab}
.sb-el:hover .sb-hit{fill:var(--c2);fill-opacity:.08}
.sb-hit{fill:transparent}
.sb-ghost{position:fixed;z-index:999;pointer-events:none;background:var(--panel);border:1.5px solid var(--c2);border-radius:8px;padding:4px 8px;font:700 13px var(--sans);color:var(--fg);box-shadow:0 6px 18px rgba(0,0,0,.35);transform:translate(-50%,-120%)}
.sb-cols{display:grid;grid-template-columns:1.3fr 1fr;gap:14px;align-items:start;margin-top:12px}
@media (max-width:900px){.sb-cols{grid-template-columns:1fr}}
.sb-card{background:var(--bg);border:1px solid var(--line);border-radius:9px;padding:10px 12px}
.sb-card h4{margin:0 0 8px;font:700 13px var(--sans);color:var(--fg-dim);text-transform:uppercase;letter-spacing:.05em}
.sb-elrow{display:grid;grid-template-columns:54px 1fr 112px 26px;gap:8px;align-items:center;margin:6px 0}
.sb-elrow .sb-name{font:700 13.5px var(--sans);display:flex;gap:6px;align-items:center}
.sb-elrow .sb-val{font:12px var(--mono);color:var(--fg-dim);text-align:right}
.sb-elrow button{background:none;border:1px solid var(--line-2);color:var(--fg-mute);border-radius:6px;cursor:pointer;height:24px}
.sb-elrow button:hover{color:var(--bad);border-color:var(--bad)}
.sb-dot{width:10px;height:10px;border-radius:50%;display:inline-block}
.sb-seg{display:inline-flex;border:1px solid var(--line-2);border-radius:8px;overflow:hidden}
.sb-seg button{font:600 12.5px var(--sans);background:var(--panel-2);color:var(--fg-dim);border:0;padding:6px 11px;cursor:pointer}
.sb-seg button.active{background:var(--c2);color:#04202b}
.sb-msg{border-left:4px solid var(--warn);background:var(--panel-2);border-radius:6px;padding:8px 12px;font-size:13.5px;margin-top:10px}
.sb-toggles{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.sb-toggles label{display:inline-flex;gap:5px;align-items:center;font:600 12.5px var(--sans);color:var(--fg-dim);background:var(--panel-2);border:1px solid var(--line-2);border-radius:7px;padding:5px 9px;cursor:pointer}
.sb-toggles select{font:12.5px var(--sans);background:var(--panel-2);color:var(--fg);border:1px solid var(--line-2);border-radius:6px;padding:4px 6px}
.sb-table{width:100%;border-collapse:collapse;font:12.5px var(--mono);margin-top:6px}
.sb-table td,.sb-table th{padding:4px 6px;border-bottom:1px solid var(--line);text-align:left}
.sb-table th{font:600 11.5px var(--sans);color:var(--fg-mute)}
.sb-goals{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px;margin-top:10px}
.sb-goal{background:var(--panel);border:1px solid var(--line);border-left:4px solid var(--line-2);border-radius:9px;padding:10px 12px;font-size:13.5px}
.sb-goal.ok{border-left-color:var(--ok)}
.sb-goal .sb-gh{display:flex;justify-content:space-between;gap:8px;font-weight:700;margin-bottom:4px}
.sb-goal .sb-gstat{font:600 12px var(--mono);color:var(--fg-mute);white-space:nowrap}
.sb-goal.ok .sb-gstat{color:var(--ok)}
.sb-goal .sb-gnow{font:12px var(--mono);color:var(--fg-dim);margin-top:6px}
.sb-goal details{margin-top:6px;color:var(--fg-dim)}
.sb-goal summary{cursor:pointer;font-weight:600;color:var(--c2)}
/* gleiche Bausteine wie im Zeiger-Baukasten (falls dessen Seite noch nicht geladen wurde) */
.zb-chips{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.zb-chip{font-family:var(--sans);font-size:13px;font-weight:600;background:var(--panel-2);color:var(--fg);border:2px solid var(--line-2);padding:5px 11px;border-radius:999px;cursor:pointer;display:inline-flex;gap:6px;align-items:center}
.zb-chip .zb-dot{width:9px;height:9px;border-radius:50%}
.zb-chip.sel{box-shadow:0 0 0 2px var(--fg) inset}
.zb-chip.done::after{content:'✓';font-size:11px;color:var(--fg-mute)}
.zb-chip.opt{border-style:dashed}
.zb-q{white-space:nowrap}.zb-u{text-decoration:underline}
.zb-q sub{font-size:.72em}
.zb-canvas{touch-action:none}
.zb-live{font:12px var(--mono);color:var(--fg-dim);min-height:18px;margin-top:6px}
.zb-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.zb-fb{margin-top:12px;display:flex;flex-direction:column;gap:8px}
.zb-item{border:1px solid var(--line);border-left:4px solid var(--line-2);border-radius:8px;padding:9px 12px;background:var(--bg);font-size:13.5px}
.zb-item.ok{border-left-color:var(--ok)}.zb-item.bad{border-left-color:var(--bad)}.zb-item.half{border-left-color:var(--warn)}.zb-item.info{border-left-color:var(--c2)}
.zb-item .zb-h{font-weight:700;margin-bottom:3px}
.zb-item .zb-why{color:var(--fg-dim);margin-top:4px}
.zb-item .formula{margin:6px 0 0}
.zb-score{font:600 14px var(--sans)}
details.sb-calc{margin-top:10px}
details.sb-calc summary{cursor:pointer;font:600 13px var(--sans);color:var(--c2)}
`;
    document.head.appendChild(el('style', { id: 'sb-style' }, css));
  }

  // ---------- Vorlagen ----------
  const VORLAGEN = [
    { name: 'Serien-RLC', note: 'wie FS 22, A4a', src: 'I', amp: 1, w: 1000, circ: [[[['R', 1]]], [[['L', 2]]], [[['C', 1000]]]] },
    { name: 'R ∥ C', note: 'wie HS 22, A4b', src: 'U', amp: 1, w: 1000, circ: [[[['R', 0.5]], [['C', 1000]]]] },
    { name: 'C ∥ (R₁ + R₂ + L)', note: 'wie FS 21, A4e', src: 'U', amp: 6, w: 1000, circ: [[[['C', 1000]], [['R', 1], ['R', 2], ['L', 3]]]] },
    { name: 'R + (L ∥ C)', note: '', src: 'U', amp: 10, w: 1000, circ: [[[['R', 2]]], [[['L', 1]], [['C', 500]]]] },
    { name: 'Leer', note: '', src: 'U', amp: 10, w: 1000, circ: [] },
  ];

  // ---------- Zielaufgaben ----------
  // check(res, ctx) → { ok, now }  (ctx: Zugriff auf Bauteile und Lösung bei anderem ω)
  const ZIELE = [
    {
      t: 'Strom eilt um 45° nach',
      text: 'Baue eine Schaltung, bei der î₀ der Spannung û₀ um genau 45° nacheilt (φ = +45°).',
      hint: 'Nacheilender Strom heisst induktiv. Bei 45° sind Real- und Imaginärteil von Z gleich gross: R in Serie mit L und ωL = R.',
      check: (r) => { const p = r.phi; return { ok: p !== null && Math.abs(p - 45) < 1.5, now: p === null ? 'φ nicht definiert' : `φ = ${nfmt(p, 1)}°` }; },
    },
    {
      t: 'Strom eilt um 45° vor',
      text: 'Jetzt umgekehrt: î₀ soll der Spannung um 45° voreilen (φ = −45°).',
      hint: 'Voreilender Strom heisst kapazitiv: R in Serie mit C und 1/(ωC) = R. Oder parallel: R ∥ C mit ωC = 1/R.',
      check: (r) => { const p = r.phi; return { ok: p !== null && Math.abs(p + 45) < 1.5, now: p === null ? 'φ nicht definiert' : `φ = ${nfmt(p, 1)}°` }; },
    },
    {
      t: 'Resonanz: rein ohmsch',
      text: 'Baue eine Schaltung mit mindestens einem L und einem C, die bei der eingestellten Frequenz rein ohmsch ist (φ = 0).',
      hint: 'Serienschwingkreis: Die Blindwiderstände heben sich auf, wenn ωL = 1/(ωC), also bei ω₀ = 1/√(LC). Stell den ω-Schieber dorthin oder passe L und C an.',
      check: (r, c) => {
        const has = c.has('L') && c.has('C');
        const p = r.phi;
        return { ok: has && p !== null && Math.abs(p) < 0.5, now: !has ? 'noch kein L und C' : p === null ? 'φ nicht definiert' : `φ = ${nfmt(p, 1)}°` };
      },
    },
    {
      t: 'Spannungsüberhöhung',
      text: 'An einem Bauteil soll eine grössere Spannung liegen als die Quellenspannung: |û_X| > |û₀|.',
      hint: 'Serien-RLC nahe der Resonanz mit kleinem R: Strom ist gross, û_L und û_C heben sich gegenseitig auf, sind einzeln aber viel grösser als û₀.',
      check: (r) => {
        const u0 = cabs(r.u0); let mx = 0;
        for (const k in r.els) mx = Math.max(mx, cabs(r.els[k].u));
        return { ok: mx > 1.05 * u0 && u0 > EPS, now: `max |û_X| = ${nfmt(mx)} V, |û₀| = ${nfmt(u0)} V` };
      },
    },
    {
      t: 'Stromüberhöhung',
      text: 'In einem Zweig soll mehr Strom fliessen als aus der Quelle kommt: |î_X| > |î₀|.',
      hint: 'L ∥ C nahe der Resonanz: î_L und î_C sind fast entgegengesetzt und heben sich in der Summe auf. Zwischen L und C pendelt ein grosser Strom.',
      check: (r) => {
        const i0 = cabs(r.i0); let mx = 0;
        for (const k in r.els) mx = Math.max(mx, cabs(r.els[k].i));
        return { ok: mx > 1.05 * i0 + 1e-6, now: `max |î_X| = ${nfmt(mx)} A, |î₀| = ${nfmt(i0)} A` };
      },
    },
    {
      t: 'Z = (4 − 3j) Ω',
      text: 'Baue eine Schaltung mit der Gesamtimpedanz Z = (4 − 3j) Ω.',
      hint: 'Realteil 4 Ω: ein Widerstand. Imaginärteil −3 Ω: kapazitiv, z. B. ωL − 1/(ωC) = −3 Ω. Bei ω = 1000 1/s: C = 250 µF gibt 4 Ω, dazu L = 1 mH (1 Ω).',
      check: (r) => { const Z = r.Z; return { ok: !!Z && cabs(csub(Z, cx(4, -3))) < 0.06, now: Z ? `Z = (${cfmt(Z)}) Ω` : 'Z nicht definiert' }; },
    },
    {
      t: 'Erst kapazitiv, dann induktiv',
      text: 'Baue eine Schaltung, die bei tiefen Frequenzen (ω = 100 1/s) kapazitiv und bei hohen Frequenzen (ω = 5000 1/s) induktiv ist.',
      hint: 'Bei tiefen Frequenzen ist 1/(ωC) gross, bei hohen ωL. In Serie dominiert also erst C, dann L. (Parallel ist es genau umgekehrt!)',
      check: (r, c) => {
        const lo = c.solveAt(W_MIN), hi = c.solveAt(W_MAX);
        const pl = lo.phi, ph = hi.phi;
        const ok = pl !== null && ph !== null && pl < -5 && ph > 5;
        return { ok, now: `φ(100) = ${pl === null ? '–' : nfmt(pl, 1) + '°'}, φ(5000) = ${ph === null ? '–' : nfmt(ph, 1) + '°'}` };
      },
    },
  ];

  // ---------- Seite ----------
  window.PAGES = window.PAGES || [];
  window.PAGES.push({
    id: 'schaltungs-baukasten',
    category: 'Wechselstrom',
    order: 6.6,
    num: '4.1c',
    week: 'Woche 10 / 11',
    formelsammlung: 'Kap. 6 „Wechselstrom", S. 13–14',
    navTitle: 'Schaltungs-Baukasten',
    title: 'Schaltungs-Baukasten: Schaltung bauen, Zeiger verstehen',
    subtitle: 'Steck dir aus R, L und C eine eigene Schaltung zusammen, dreh an Werten und Frequenz und schau zu, wie sich die Zeiger drehen und strecken. Dann zeichnest du sie selbst.',
    teaser: 'R, L, C per Drag & Drop zusammenstecken — Zeigerdiagramm, u(t), i(t) live, selbst zeichnen und Zielaufgaben.',

    render(container) {
      injectCSS();

      container.appendChild(el('div', { class: 'callout info' }, [
        el('span', { class: 'callout-label' }, 'Worum es geht'),
        el('p', {}, 'Im Zeiger-Baukasten (4.1b) zeichnest du Zeiger zu fixen Prüfungsschaltungen. Hier baust du die Schaltung selbst: Was passiert mit dem Zeigerdiagramm, wenn du einen Kondensator parallel schaltest? Wenn du die Frequenz erhöhst? Wenn R kleiner wird? Wer das ein paarmal ausprobiert hat, zeichnet Zeigerdiagramme nicht mehr auswendig, sondern versteht sie.'),
      ]));

      // ================= 1) Bauen =================
      container.appendChild(el('h2', {}, [el('span', { class: 'h2-num' }, '1 ·'), 'Schaltung bauen']));
      container.appendChild(el('p', {}, [
        el('strong', {}, 'Ziehe ein Bauteil'), ' auf einen der gestrichelten Plätze: auf die Leitung = ', el('strong', {}, 'in Serie'),
        ', unter ein Bauteil = ', el('strong', {}, 'parallel'), '. Antippen hängt es hinten in Serie an. Bauteile in der Schaltung kannst du verschieben oder auf den Papierkorb ziehen. Höchstens vier Bauteile.',
      ]));

      const panel = el('div', { class: 'sim-panel' });
      container.appendChild(panel);

      const palette = el('div', { class: 'sb-palette' });
      panel.appendChild(palette);
      const templates = el('div', { class: 'sb-templates' });
      panel.appendChild(templates);
      const schem = el('div', { class: 'sb-schem' });
      panel.appendChild(schem);
      const msg = el('div', { class: 'sb-msg', style: 'display:none' });
      panel.appendChild(msg);

      const cols = el('div', { class: 'sb-cols' });
      panel.appendChild(cols);
      const elCard = el('div', { class: 'sb-card' });
      const srcCard = el('div', { class: 'sb-card' });
      cols.appendChild(elCard); cols.appendChild(srcCard);

      // ---------- Zustand ----------
      const st = {
        els: {}, circ: [], nextId: 1,
        src: 'U', amp: 10, w: 1000,
        mode: 'view', showU: true, showI: true, chain: true, rot: false, theta: 0, extra: '',
        drawn: {}, sel: null, drag: null, showSol: false, showChain: false,
        dnd: null, version: 0,
      };

      // ---------- Struktur ----------
      const flat = () => st.circ.flat(2);
      const count = () => flat().length;
      function newEl(type, val) {
        const id = st.nextId++;
        st.els[id] = { type, val: val ?? TYP[type].def };
        return id;
      }
      function normalize() {
        const out = [];
        for (const blk of st.circ) {
          const brs = blk.filter((br) => br.length > 0);
          if (!brs.length) continue;
          if (brs.length === 1) { for (const id of brs[0]) out.push([[id]]); } // Serie im einzigen Zweig = Serie von Blöcken
          else out.push(brs);
        }
        st.circ = out;
        for (const id of Object.keys(st.els)) if (!flat().includes(+id)) delete st.els[id];
      }
      function removeId(id) {
        st.circ = st.circ.map((blk) => blk.map((br) => br.filter((x) => x !== id)));
      }
      function place(id, target) {
        // target: {k:'s', pos} | {k:'p', blk} | {k:'b', blk, br}
        if (target.k === 's') st.circ.splice(target.pos, 0, [[id]]);
        else if (target.k === 'p') st.circ[target.blk].push([id]);
        else if (target.k === 'b') st.circ[target.blk][target.br].push(id);
      }
      function changed() {
        normalize();
        st.version++;
        st.drawn = {}; st.sel = null; st.showSol = false; st.showChain = false;
        fb.innerHTML = '';
        renderSchematic(); renderElList(); refreshDraw(); renderCalc();
      }

      // ---------- Namen und Farben ----------
      function names() {
        const ids = flat();
        const total = { R: 0, L: 0, C: 0 }, seen = { R: 0, L: 0, C: 0 };
        ids.forEach((id) => { total[st.els[id].type]++; });
        // Farbe nach Typ (R gelb, L violett, C cyan), ein zweites Bauteil gleichen Typs bekommt eine freie Farbe
        const pref = { R: 'amber', L: 'violet', C: 'cyan' };
        const used = new Set(['R', 'L', 'C'].filter((t) => total[t] > 0).map((t) => pref[t]));
        const map = {};
        ids.forEach((id) => {
          const t = st.els[id].type;
          seen[t]++;
          let color = pref[t];
          if (seen[t] > 1) { color = EL_COL.find((c) => !used.has(c)) || 'red'; used.add(color); }
          map[id] = { name: total[t] > 1 ? t + seen[t] : t, sub: total[t] > 1 ? t + seen[t] : t, color };
        });
        return map;
      }
      const svgName = (n) => n.length > 1 ? `${n[0]}<tspan font-size="10" dy="3">${n.slice(1)}</tspan>` : n;

      // ---------- Netzwerk lösen ----------
      function solveAt(w) {
        const ids = flat();
        const fail = (m) => ({ ok: false, msg: m, phi: null, els: {}, u0: cx(0), i0: cx(0), Z: null });
        if (!ids.length) return fail('Zieh zuerst ein paar Bauteile in die Schaltung.');
        const blocks = st.circ.map((blk) => {
          const branches = blk.map((br) => ({ ids: br, Z: br.reduce((s, id) => cadd(s, zEl(st.els[id], w)), cx(0)) }));
          const short = branches.some((b) => cabs(b.Z) < EPS);
          let Z = null, open = false;
          if (short) Z = cx(0);
          else {
            let Y = cx(0);
            branches.forEach((b) => { Y = cadd(Y, cinv(b.Z)); });
            if (cabs(Y) < 1e-9) open = true; else Z = cinv(Y);
          }
          return { branches, Z, short, open };
        });
        const opens = blocks.filter((b) => b.open);
        let Z = null, u0, i0;
        if (!opens.length) Z = blocks.reduce((s, b) => cadd(s, b.Z), cx(0));
        if (st.src === 'U') {
          u0 = cx(st.amp);
          if (opens.length > 1) return fail('Zwei Parallelschwingkreise sind genau in Resonanz: Der Strom ist nicht bestimmt. Ändere ω oder einen Wert.');
          if (opens.length === 1) i0 = cx(0);
          else {
            if (cabs(Z) < 1e-9) return fail('Kurzschluss: Z = 0 (Serienresonanz ohne Widerstand), der Strom wäre unendlich gross. Ändere ω, L oder C oder füge einen Widerstand hinzu.');
            i0 = cdiv(u0, Z);
          }
        } else {
          i0 = cx(st.amp);
          if (opens.length) return fail('Leerlauf: Ein Parallelschwingkreis ist genau in Resonanz (Z = ∞). Die ideale Stromquelle kann keinen Strom hineintreiben. Ändere ω oder einen Wert.');
          u0 = cmul(Z, i0);
        }
        for (const b of blocks) {
          if (b.open) {
            let s = cx(0);
            blocks.forEach((o) => { if (o !== b) s = cadd(s, cmul(o.Z, i0)); });
            b.u = csub(u0, s);
          } else b.u = cmul(b.Z, i0);
          if (b.branches.length === 1) b.branches[0].i = i0;
          else if (b.short) {
            const sh = b.branches.filter((x) => cabs(x.Z) < EPS);
            b.branches.forEach((x) => { x.i = cabs(x.Z) < EPS ? cdiv(i0, cx(sh.length)) : cx(0); });
          } else b.branches.forEach((x) => { x.i = cdiv(b.u, x.Z); });
        }
        const els = {};
        blocks.forEach((b) => b.branches.forEach((br) => br.ids.forEach((id) => {
          const Ze = zEl(st.els[id], w);
          els[id] = { Z: Ze, i: br.i, u: cmul(Ze, br.i) };
        })));
        const phi = cabs(i0) > EPS && cabs(u0) > EPS ? wrap180(deg(carg(u0) - carg(i0))) : null;
        return { ok: true, Z, u0, i0, blocks, els, phi, open: opens.length === 1 };
      }
      const solve = () => solveAt(st.w);

      // ---------- Grössen (für Diagramm und Zeichnen) ----------
      function quantities(res) {
        const nm = names();
        const all = {};
        all.u0 = { key: 'u0', base: 'û', sub: '0', v: res.u0, color: 'green', unit: 'V', kind: 'u' };
        all.i0 = { key: 'i0', base: 'î', sub: '0', v: res.i0, color: 'fg', unit: 'A', kind: 'i' };
        for (const id of flat()) {
          const n = nm[id];
          all['u' + id] = { key: 'u' + id, base: 'û', sub: n.sub, v: res.els[id].u, color: n.color, unit: 'V', kind: 'u', el: id };
          all['i' + id] = { key: 'i' + id, base: 'î', sub: n.sub, v: res.els[id].i, color: n.color, unit: 'A', kind: 'i', el: id };
        }
        // Was in der Prüfung verlangt würde: keine doppelten Grössen (Serie: gleicher Strom, parallel: gleiche Spannung)
        const given = st.src === 'U' ? 'u0' : 'i0';
        const total = st.src === 'U' ? 'i0' : 'u0';
        const req = [], opt = [], rel = [];
        const kvl = [];
        st.circ.forEach((blk) => {
          if (blk.length === 1) { kvl.push('u' + blk[0][0]); return; }
          const single = blk.find((br) => br.length === 1);
          if (single) kvl.push('u' + single[0]);
          else blk[0].forEach((id) => kvl.push('u' + id));
          const kcl = blk.map((br) => 'i' + br[0]);
          kcl.forEach((k) => req.push(k));
          rel.push({ name: 'Knotenregel', parts: kcl, total: 'i0' });
          blk.forEach((br) => {
            if (br.length > 1) {
              br.forEach((id) => { if (!kvl.includes('u' + id)) opt.push('u' + id); });
              // Zweigspannung = Spannung am Einzelbauteil daneben (bzw. û₀, wenn der Block allein ist)
              if (single || st.circ.length === 1) rel.push({ name: 'Maschenregel im Zweig', parts: br.map((id) => 'u' + id), total: st.circ.length === 1 ? 'u0' : 'u' + single[0] });
            }
          });
        });
        if (st.circ.length > 1 || kvl.length > 1) {
          kvl.forEach((k) => req.push(k));
          rel.unshift({ name: 'Maschenregel', parts: kvl, total: 'u0' });
        }
        req.push(total);
        const uniq = (a) => a.filter((k, i) => a.indexOf(k) === i && k !== given);
        return { all, given, req: uniq(req), opt: uniq(opt).filter((k) => !req.includes(k)), rel };
      }

      // ---------- Palette & Vorlagen ----------
      const trash = el('div', { class: 'sb-trash', 'data-drop': 'trash' }, '🗑 hierher ziehen = löschen');
      function renderPalette() {
        palette.innerHTML = '';
        ['R', 'L', 'C'].forEach((t) => {
          const p = el('div', { class: 'sb-part' + (count() >= MAX_EL ? ' disabled' : ''), title: count() >= MAX_EL ? 'Höchstens vier Bauteile' : 'Ziehen oder antippen' });
          p.innerHTML = symMini(t) + `<span>${TYP[t].name} ${t}</span>`;
          p.addEventListener('pointerdown', (ev) => startDnd(ev, { type: t }));
          palette.appendChild(p);
        });
        palette.appendChild(trash);
      }
      templates.appendChild(el('span', { class: 'note', style: 'margin:0 4px 0 0' }, 'Vorlagen:'));
      VORLAGEN.forEach((v) => {
        const b = el('button', { class: 'btn', type: 'button', title: v.note }, v.name + (v.note ? ` · ${v.note}` : ''));
        b.addEventListener('click', () => loadVorlage(v));
        templates.appendChild(b);
      });
      function loadVorlage(v) {
        st.els = {}; st.nextId = 1;
        st.circ = v.circ.map((blk) => blk.map((br) => br.map(([t, val]) => newEl(t, val))));
        st.src = v.src; st.amp = v.amp; st.w = v.w;
        renderSrc();
        changed();
      }

      // ---------- Schaltplan ----------
      const EW = 78, GAP = 36, BH = 66, TOP = 50, X0 = 118, XS = 84;
      function renderSchematic() {
        const nm = names();
        const full = false; // Steckplätze immer zeigen: neue Bauteile sperrt die Palette, verschieben geht immer
        let x = X0, maxY = TOP + BH;
        let parts = '', drops = '', els = '';
        const dropRect = (x1, y1, w, h, key, txt) => {
          drops += `<rect class="sb-drop" data-drop="${key}" x="${x1}" y="${y1}" width="${w}" height="${h}" rx="6"/>`
            + (txt ? `<text class="sb-droptxt" x="${x1 + w / 2}" y="${y1 + h / 2 + 4}" text-anchor="middle">${txt}</text>` : '');
        };
        const drawEl = (id, cxp, cy) => {
          const e = st.els[id], n = nm[id];
          els += `<g class="sb-el" data-el="${id}">`
            + `<rect class="sb-hit" x="${cxp - EW / 2 + 4}" y="${cy - 30}" width="${EW - 8}" height="56" rx="6"/>`
            + `<g style="color:${colorVar[n.color]}">${S[e.type](cxp, cy)}</g>`
            + `<text class="sb-t" x="${cxp}" y="${cy - 18}" text-anchor="middle" style="fill:${colorVar[n.color]};font-weight:700">${svgName(n.name)}</text>`
            + `<text class="sb-v" x="${cxp}" y="${cy + 26}" text-anchor="middle">${TYP[e.type].fmt(e.val)}</text>`
            + '</g>';
        };
        const nBlocks = st.circ.length;
        for (let i = 0; i <= nBlocks; i++) {
          // Serien-Steckplatz
          if (!full) dropRect(x + 3, TOP - 18, GAP - 6, 36, 's:' + i, nBlocks === 0 ? '' : '+');
          x += GAP;
          if (i === nBlocks) break;
          const blk = st.circ[i];
          const multi = blk.length > 1;
          const maxLen = Math.max(...blk.map((br) => br.length));
          const inner = maxLen * EW + (multi && !full ? GAP : 0);
          const bw = inner + (multi ? 28 : 0);
          if (!multi) {
            drawEl(blk[0][0], x + EW / 2, TOP);
          } else {
            const xl = x, xr = x + bw;
            const yLast = TOP + (blk.length - 1) * BH;
            parts += `<polyline points="${xl},${TOP} ${xl},${yLast}" fill="none" stroke="currentColor" stroke-width="2"/>`
              + `<polyline points="${xr},${TOP} ${xr},${yLast}" fill="none" stroke="currentColor" stroke-width="2"/>`
              + `<circle cx="${xl}" cy="${TOP}" r="3.5" fill="currentColor"/><circle cx="${xr}" cy="${TOP}" r="3.5" fill="currentColor"/>`;
            blk.forEach((br, k) => {
              const y = TOP + k * BH;
              if (k > 0) parts += `<line x1="${xl}" y1="${y}" x2="${xr}" y2="${y}" stroke="currentColor" stroke-width="2"/>`;
              br.forEach((id, j) => drawEl(id, xl + 14 + EW / 2 + j * EW, y));
              if (!full) dropRect(xl + 14 + br.length * EW + 3, y - 18, GAP - 6, 36, `b:${i}:${k}`, '+');
            });
          }
          // Parallel-Steckplatz unter dem Block
          const yp = TOP + blk.length * BH - 20;
          if (!full) dropRect(x, yp, bw, 40, 'p:' + i, '∥ parallel');
          maxY = Math.max(maxY, TOP + blk.length * BH + (full ? -14 : 24));
          x += bw;
        }
        const xe = Math.max(x + 14, X0 + 160);
        const yb = maxY + 8;
        const ymid = (TOP + yb) / 2;
        const srcSym = st.src === 'U' ? S.srcU(XS, ymid) : S.srcI(XS, ymid);
        const wires = `<polyline points="${XS},${ymid - 14} ${XS},${TOP} ${xe},${TOP} ${xe},${yb} ${XS},${yb} ${XS},${ymid + 14}" fill="none" stroke="currentColor" stroke-width="2"/>`;
        const srcLabel = `<text class="sb-v" x="${XS - 20}" y="${ymid + 4}" text-anchor="end">${st.src === 'U' ? 'û₀ = ' + nfmt(st.amp) + ' V' : 'î₀ = ' + nfmt(st.amp) + ' A'}</text>`;
        const empty = nBlocks === 0 ? `<text class="sb-t" x="${(X0 + xe) / 2 + 10}" y="${TOP + 40}" text-anchor="middle" style="fill:var(--fg-mute)">Bauteile hierher ziehen oder oben antippen</text>` : '';
        const W = xe + 20, H = yb + 18;
        schem.innerHTML = `<svg class="sb-svg" viewBox="0 0 ${W} ${H}" width="${W}" role="img" aria-label="Schaltplan">${wires}${parts}${srcSym}${srcLabel}${empty}${els}${drops}</svg>`;
        schem.querySelectorAll('.sb-el').forEach((g) => {
          g.addEventListener('pointerdown', (ev) => startDnd(ev, { id: +g.dataset.el }));
        });
        renderPalette();
      }

      // ---------- Drag & Drop (Pointer-Events, funktioniert auch mit Touch/Stift) ----------
      function startDnd(ev, what) {
        if (what.type && count() >= MAX_EL) return;
        ev.preventDefault();
        st.dnd = { what, x0: ev.clientX, y0: ev.clientY, moved: false, ghost: null, hot: null };
        window.addEventListener('pointermove', moveDnd);
        window.addEventListener('pointerup', endDnd);
        window.addEventListener('pointercancel', cancelDnd);
      }
      function hotTarget(x, y) {
        const t = document.elementFromPoint(x, y);
        return t ? t.closest('[data-drop]') : null;
      }
      function moveDnd(ev) {
        const d = st.dnd; if (!d) return;
        if (!d.moved && Math.hypot(ev.clientX - d.x0, ev.clientY - d.y0) < 6) return;
        if (!d.moved) {
          d.moved = true;
          const label = d.what.type ? `${TYP[d.what.type].name} ${d.what.type}` : names()[d.what.id].name;
          d.ghost = el('div', { class: 'sb-ghost' }, label);
          document.body.appendChild(d.ghost);
          schem.querySelector('svg')?.classList.add('sb-dragging');
          if (d.what.id) {
            // beim Verschieben: eigene Steckplätze bleiben gültig, nur das Bauteil wird «angehoben»
            schem.querySelector(`[data-el="${d.what.id}"]`)?.setAttribute('opacity', '0.35');
          }
        }
        d.ghost.style.left = ev.clientX + 'px'; d.ghost.style.top = ev.clientY + 'px';
        const h = hotTarget(ev.clientX, ev.clientY);
        if (h !== d.hot) {
          d.hot?.classList.remove('hot');
          d.hot = h;
          h?.classList.add('hot');
        }
      }
      function cleanupDnd() {
        const d = st.dnd; if (!d) return;
        d.ghost?.remove(); d.hot?.classList.remove('hot');
        schem.querySelector('svg')?.classList.remove('sb-dragging');
        window.removeEventListener('pointermove', moveDnd);
        window.removeEventListener('pointerup', endDnd);
        window.removeEventListener('pointercancel', cancelDnd);
        st.dnd = null;
      }
      function cancelDnd() { cleanupDnd(); renderSchematic(); }
      function parseDrop(s) {
        const p = s.split(':');
        if (p[0] === 's') return { k: 's', pos: +p[1] };
        if (p[0] === 'p') return { k: 'p', blk: +p[1] };
        if (p[0] === 'b') return { k: 'b', blk: +p[1], br: +p[2] };
        return null;
      }
      function endDnd(ev) {
        const d = st.dnd; if (!d) return;
        const h = d.moved ? hotTarget(ev.clientX, ev.clientY) : null;
        cleanupDnd();
        if (!d.moved) {
          // Antippen: neues Bauteil hinten in Serie anhängen
          if (d.what.type && count() < MAX_EL) { place(newEl(d.what.type), { k: 's', pos: st.circ.length }); changed(); }
          return;
        }
        if (!h) { renderSchematic(); return; }
        const key = h.dataset.drop;
        if (key === 'trash') {
          if (d.what.id) { removeId(d.what.id); changed(); } else renderSchematic();
          return;
        }
        const target = parseDrop(key);
        if (!target) { renderSchematic(); return; }
        if (d.what.type) { if (count() < MAX_EL) place(newEl(d.what.type), target); changed(); return; }
        // Verschieben: Ziel über einen Platzhalter markieren, dann altes entfernen (Indizes bleiben gültig)
        const id = d.what.id;
        const MARK = -1;
        place(MARK, target);
        st.circ = st.circ.map((blk) => blk.map((br) => br.filter((x) => x !== id).map((x) => (x === MARK ? id : x))));
        changed();
      }

      // ---------- Bauteil-Liste mit Reglern ----------
      function renderElList() {
        elCard.innerHTML = '';
        elCard.appendChild(el('h4', {}, 'Bauteile'));
        const ids = flat();
        if (!ids.length) { elCard.appendChild(el('p', { class: 'note', style: 'margin:0' }, 'Noch keine Bauteile. Nimm eine Vorlage oder zieh R, L, C in die Schaltung.')); return; }
        const nm = names();
        ids.forEach((id) => {
          const e = st.els[id], n = nm[id];
          const row = el('div', { class: 'sb-elrow' });
          row.appendChild(el('div', { class: 'sb-name', html: `<span class="sb-dot" style="background:${colorVar[n.color]}"></span>${n.name.length > 1 ? n.name[0] + '<sub>' + n.name.slice(1) + '</sub>' : n.name}` }));
          let input;
          if (e.type === 'C') {
            input = el('input', { type: 'range', min: 0, max: C_WERTE.length - 1, step: 1, value: Math.max(0, C_WERTE.indexOf(e.val)) });
          } else {
            input = el('input', { type: 'range', min: TYP[e.type].min, max: TYP[e.type].max, step: TYP[e.type].step, value: e.val });
          }
          const val = el('div', { class: 'sb-val' });
          const show = () => {
            const Z = zEl(e, st.w);
            val.innerHTML = `${TYP[e.type].fmt(e.val)}<br><span style="color:var(--fg-mute)">${e.type === 'R' ? '' : (e.type === 'L' ? 'ωL' : '1/(ωC)') + ' = ' + nfmt(Math.abs(Z.im)) + ' Ω'}</span>`;
          };
          input.addEventListener('input', () => {
            e.val = e.type === 'C' ? C_WERTE[+input.value] : parseFloat(input.value);
            show(); st.version++; st.drawn = {}; fb.innerHTML = ''; renderSchematic(); refreshDraw(); renderCalc();
          });
          show();
          row._show = show;
          const del = el('button', { type: 'button', title: 'Bauteil entfernen' }, '✕');
          del.addEventListener('click', () => { removeId(id); changed(); });
          row.appendChild(input); row.appendChild(val); row.appendChild(del);
          elCard.appendChild(row);
        });
      }
      function refreshElValues() { elCard.querySelectorAll('.sb-elrow').forEach((r) => r._show && r._show()); }

      // ---------- Quelle & Frequenz ----------
      const srcSeg = el('div', { class: 'sb-seg' });
      const bU = el('button', { type: 'button' }, 'Spannungsquelle û₀');
      const bI = el('button', { type: 'button' }, 'Stromquelle î₀');
      srcSeg.appendChild(bU); srcSeg.appendChild(bI);
      const ampRow = el('div', { class: 'slider-row' });
      const ampLab = el('label', {}, '');
      const ampIn = el('input', { type: 'range' });
      ampRow.appendChild(ampLab); ampRow.appendChild(ampIn);
      const wRow = el('div', { class: 'slider-row' });
      const wLab = el('label', {}, '');
      const wIn = el('input', { type: 'range', min: W_MIN, max: W_MAX, step: 50, value: 1000 });
      wRow.appendChild(wLab); wRow.appendChild(wIn);
      const w0Info = el('div', { class: 'note', style: 'margin:4px 0 0' });
      srcCard.appendChild(el('h4', {}, 'Quelle und Frequenz'));
      srcCard.appendChild(srcSeg);
      srcCard.appendChild(el('div', { style: 'height:8px' }));
      srcCard.appendChild(ampRow);
      srcCard.appendChild(wRow);
      srcCard.appendChild(w0Info);
      srcCard.appendChild(el('p', { class: 'note', style: 'margin:6px 0 0' }, 'Die Quelle ist die Referenz: Ihr Zeiger liegt auf der reellen Achse.'));

      function renderSrc() {
        bU.classList.toggle('active', st.src === 'U'); bI.classList.toggle('active', st.src === 'I');
        if (st.src === 'U') { ampIn.min = 1; ampIn.max = 20; ampIn.step = 1; } else { ampIn.min = 0.5; ampIn.max = 5; ampIn.step = 0.5; }
        ampIn.value = st.amp;
        st.amp = parseFloat(ampIn.value);
        ampLab.innerHTML = (st.src === 'U' ? 'Amplitude û₀ ' : 'Amplitude î₀ ') + `<span class="val">${nfmt(st.amp)} ${st.src === 'U' ? 'V' : 'A'}</span>`;
        wIn.value = st.w;
        wLab.innerHTML = `Kreisfrequenz ω <span class="val">${st.w} 1/s</span>`;
        renderW0();
      }
      function renderW0() {
        const ids = flat();
        const Ls = ids.filter((id) => st.els[id].type === 'L'), Cs = ids.filter((id) => st.els[id].type === 'C');
        if (Ls.length === 1 && Cs.length === 1) {
          const w0 = 1 / Math.sqrt(st.els[Ls[0]].val * 1e-3 * st.els[Cs[0]].val * 1e-6);
          w0Info.textContent = `Resonanz von L und C: ω₀ = 1/√(LC) ≈ ${nfmt(w0, 0)} 1/s`;
        } else w0Info.textContent = '';
      }
      bU.addEventListener('click', () => { if (st.src !== 'U') { st.src = 'U'; st.amp = 10; renderSrc(); changed(); } });
      bI.addEventListener('click', () => { if (st.src !== 'I') { st.src = 'I'; st.amp = 1; renderSrc(); changed(); } });
      ampIn.addEventListener('input', () => { st.amp = parseFloat(ampIn.value); renderSrc(); st.version++; st.drawn = {}; fb.innerHTML = ''; renderSchematic(); refreshDraw(); renderCalc(); });
      wIn.addEventListener('input', () => { st.w = parseFloat(wIn.value); renderSrc(); refreshElValues(); st.version++; st.drawn = {}; fb.innerHTML = ''; refreshDraw(); renderCalc(); });

      // ================= 2) Zeigerdiagramm =================
      container.appendChild(el('h2', {}, [el('span', { class: 'h2-num' }, '2 ·'), 'Zeigerdiagramm']));
      container.appendChild(el('p', {}, [
        el('strong', {}, 'Anschauen: '), 'alle Zeiger zur Schaltung oben, live. Spannungen und Ströme sind dabei getrennt skaliert (verschiedene Einheiten — vergleichen kann man nur Winkel). ',
        el('strong', {}, 'Selbst zeichnen: '), 'die Zeiger verschwinden, du zeichnest sie ins Raster und lässt kontrollieren. Dort haben û und î denselben Massstab, wie in der Prüfung.',
      ]));

      const panel2 = el('div', { class: 'sim-panel' });
      container.appendChild(panel2);
      const bar = el('div', { class: 'sim-toolbar', style: 'flex-wrap:wrap;gap:8px' });
      const modeSeg = el('div', { class: 'sb-seg' });
      const bView = el('button', { type: 'button', class: 'active' }, '👁 Anschauen');
      const bDraw = el('button', { type: 'button' }, '✏️ Selbst zeichnen');
      modeSeg.appendChild(bView); modeSeg.appendChild(bDraw);
      bar.appendChild(modeSeg);
      const toggles = el('div', { class: 'sb-toggles' });
      bar.appendChild(toggles);
      panel2.appendChild(bar);

      const mkToggle = (label, key, onChange) => {
        const cb = el('input', { type: 'checkbox' });
        cb.checked = st[key];
        cb.addEventListener('change', () => { st[key] = cb.checked; onChange && onChange(); });
        return el('label', {}, [cb, document.createTextNode(label)]);
      };
      const extraSel = el('select', {});
      extraSel.addEventListener('change', () => { st.extra = extraSel.value; });
      const tU = mkToggle('Spannungen', 'showU'), tI = mkToggle('Ströme', 'showI'), tC = mkToggle('Kopf an Schwanz', 'chain'), tR = mkToggle('▶ Rotieren', 'rot');
      [tU, tI, tC, tR].forEach((t) => toggles.appendChild(t));
      toggles.appendChild(el('label', {}, [document.createTextNode('u(t), i(t) dazu:'), extraSel]));

      const viewWrap = el('div', { class: 'two-col' });
      const pWrap = el('div', { class: 'sim-canvas-wrap' });
      const pCanvas = el('canvas', { class: 'zb-canvas' });
      pWrap.appendChild(pCanvas);
      const wWrap = el('div', { class: 'sim-canvas-wrap' });
      const wCanvas = el('canvas');
      wWrap.appendChild(wCanvas);
      viewWrap.appendChild(pWrap); viewWrap.appendChild(wWrap);
      panel2.appendChild(viewWrap);

      const chips = el('div', { class: 'zb-chips', style: 'margin:10px 0 0;display:none' });
      panel2.appendChild(chips);
      const live = el('div', { class: 'zb-live' });
      panel2.appendChild(live);
      const actions = el('div', { class: 'zb-actions', style: 'display:none' });
      panel2.appendChild(actions);

      const readRow = el('div', { class: 'readout-row' }, [
        readout('Z (gesamt)', 'sb-ro-z'), readout('|Z|', 'sb-ro-abs'), readout('φ = φᵤ − φᵢ', 'sb-ro-phi'), readout('Verhalten', 'sb-ro-beh'),
        readout('û₀', 'sb-ro-u0'), readout('î₀', 'sb-ro-i0'),
      ]);
      panel2.appendChild(readRow);
      const fb = el('div', { class: 'zb-fb' });
      panel2.appendChild(fb);
      const calc = el('details', { class: 'sb-calc' });
      panel2.appendChild(calc);

      const HP = 400, HW = 400;
      const ctx = setupCanvas(pCanvas, HP);
      const ctxW = setupCanvas(wCanvas, HW);

      // ---------- Zeichnen-Hilfen ----------
      function drawLabel(c, x, y, q, color) {
        const ff = getComputedStyle(document.body).fontFamily;
        c.save();
        c.font = '600 14px ' + ff; c.textAlign = 'left'; c.textBaseline = 'middle';
        const w = c.measureText(q.base).width;
        c.font = '600 10.5px ' + ff;
        const ws = q.sub ? c.measureText(q.sub).width : 0;
        const x0 = x - (w + ws) / 2;
        c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#000';
        c.globalAlpha = 0.8; c.fillRect(x0 - 3, y - 10, w + ws + 6, 22); c.globalAlpha = 1;
        c.fillStyle = color;
        c.font = '600 14px ' + ff; c.fillText(q.base, x0, y);
        c.strokeStyle = color; c.lineWidth = 1.2;
        c.beginPath(); c.moveTo(x0, y + 8); c.lineTo(x0 + w, y + 8); c.stroke();
        if (q.sub) { c.font = '600 10.5px ' + ff; c.fillText(q.sub, x0 + w + 1, y + 5); }
        c.restore();
      }
      function arrowPx(c, x1, y1, x2, y2, color, width, dashed) {
        if (Math.hypot(x2 - x1, y2 - y1) < 2) return;
        c.save();
        if (dashed) { c.setLineDash([6, 5]); c.globalAlpha = 0.75; }
        c.strokeStyle = color; c.lineWidth = width;
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
        c.setLineDash([]);
        drawArrowHead(c, x2, y2, Math.atan2(y2 - y1, x2 - x1), 7 + width, color);
        c.restore();
      }
      const colOf = (q) => (q.color === 'fg' ? COLORS.fg : COLORS[q.color]);

      // ---------- Anschauen ----------
      function viewLayout(res, Q) {
        // liefert Liste {q, s (complex Start), e (complex Ende)}
        const items = [];
        const add = (key, s) => { const q = Q.all[key]; items.push({ q, s, e: cadd(s, q.v) }); };
        if (st.showU) {
          add('u0', cx(0));
          const seen = new Set();
          if (st.chain) {
            let p = cx(0);
            const chain = Q.rel.length && Q.rel[0].name === 'Maschenregel' ? Q.rel[0].parts : [];
            chain.forEach((k) => { add(k, p); p = cadd(p, Q.all[k].v); seen.add(k); });
            // Spannungen in Zweigen mit mehreren Bauteilen: Kette ab Ursprung
            st.circ.forEach((blk) => blk.forEach((br) => {
              if (blk.length > 1 && br.length > 1) {
                let q = cx(0);
                br.forEach((id) => { const k = 'u' + id; if (!seen.has(k)) { add(k, q); seen.add(k); } q = cadd(q, Q.all[k].v); });
              }
            }));
          }
          flat().forEach((id) => {
            const k = 'u' + id;
            if (seen.has(k)) return;
            // parallele Bauteile haben dieselbe Spannung → nur einmal zeigen
            const blk = st.circ.find((b) => b.some((br) => br.includes(id)));
            const br = blk.find((b) => b.includes(id));
            if (blk.length > 1 && br.length === 1) {
              const firstSingle = blk.find((b) => b.length === 1);
              if (firstSingle[0] !== id) return;
            }
            if (st.circ.length === 1 && br.length === 1) return; // Blockspannung = û₀
            add(k, cx(0)); seen.add(k);
          });
        }
        if (st.showI) {
          add('i0', cx(0));
          st.circ.forEach((blk) => {
            if (blk.length < 2) return;
            let p = cx(0);
            blk.forEach((br) => { const k = 'i' + br[0]; add(k, st.chain ? p : cx(0)); p = cadd(p, Q.all[k].v); });
          });
        }
        return items;
      }

      function drawView(res, Q) {
        const W = cssW(pCanvas);
        ctx.clearRect(0, 0, W, HP);
        const ox = W / 2, oy = HP / 2;
        if (!res.ok) {
          ctx.fillStyle = COLORS.dim; ctx.font = '13px ' + getComputedStyle(document.body).fontFamily; ctx.textAlign = 'center';
          ctx.fillText(flat().length ? 'Keine Lösung — siehe Hinweis oben.' : 'Noch keine Schaltung gebaut.', ox, oy);
          return;
        }
        const items = viewLayout(res, Q);
        const th = st.rot ? st.theta : 0;
        // getrennte Massstäbe für û und î, sodass jede Gruppe das Bild füllt
        let mu = EPS, mi = EPS;
        items.forEach((it) => {
          const m = Math.max(cabs(it.s), cabs(it.e));
          if (it.q.kind === 'u') mu = Math.max(mu, m); else mi = Math.max(mi, m);
        });
        const R = Math.min(W, HP) / 2 - 28;
        const su = R / mu, si = R / mi;
        // Achsen
        ctx.save();
        ctx.strokeStyle = COLORS.line; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(ox, oy, R, 0, 2 * Math.PI); ctx.stroke();
        drawArrow(ctx, ox - R - 14, oy, ox + R + 18, oy, COLORS.dim, 1.3);
        drawArrow(ctx, ox, oy + R + 14, ox, oy - R - 18, COLORS.dim, 1.3);
        ctx.fillStyle = COLORS.dim; ctx.font = '11px ui-monospace, monospace';
        ctx.textAlign = 'right'; ctx.fillText('Re', ox + R + 16, oy - 8);
        ctx.textAlign = 'left'; ctx.fillText('Im', ox + 6, oy - R - 10);
        ctx.restore();
        items.forEach((it) => {
          const k = it.q.kind === 'u' ? su : si;
          const s = crot(it.s, th), e = crot(it.e, th);
          const x1 = ox + s.re * k, y1 = oy - s.im * k, x2 = ox + e.re * k, y2 = oy - e.im * k;
          const isTot = it.q.key === 'u0' || it.q.key === 'i0';
          arrowPx(ctx, x1, y1, x2, y2, colOf(it.q), isTot ? 3 : 2.3, it.q.kind === 'i' && !isTot ? false : false);
          const len = Math.hypot(x2 - x1, y2 - y1) || 1;
          const nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
          if (len > 14) drawLabel(ctx, x1 + (x2 - x1) * 0.6 + nx * 14, y1 + (y2 - y1) * 0.6 + ny * 14, it.q, colOf(it.q));
        });
        if (st.rot) {
          // Projektion von û₀ auf die reelle Achse = Momentanwert u₀(t)
          const u = crot(res.u0, th);
          const x = ox + u.re * su, y = oy - u.im * su;
          ctx.save(); ctx.setLineDash([3, 4]); ctx.strokeStyle = COLORS.green; ctx.globalAlpha = 0.7;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, oy); ctx.stroke(); ctx.restore();
          ctx.save(); ctx.fillStyle = COLORS.green; ctx.beginPath(); ctx.arc(x, oy, 4, 0, 2 * Math.PI); ctx.fill(); ctx.restore();
        }
        ctx.save();
        ctx.fillStyle = COLORS.mute; ctx.font = '11px ui-monospace, monospace'; ctx.textAlign = 'left';
        ctx.fillText(`Kreis: |û| = ${nfmt(mu)} V, |î| = ${nfmt(mi)} A`, 8, HP - 8);
        ctx.restore();
      }

      function drawWaves(res, Q) {
        const W = cssW(wCanvas);
        ctxW.clearRect(0, 0, W, HW);
        if (!res.ok) return;
        const series = [{ q: Q.all.u0 }, { q: Q.all.i0 }];
        if (st.extra && Q.all[st.extra]) series.push({ q: Q.all[st.extra] });
        const x0 = 46, x1 = W - 12, yT = 26, yB = HW - 34;
        const h2 = (yB - yT) / 2, ym = yT + h2;
        const mu = Math.max(EPS, ...series.filter((s) => s.q.kind === 'u').map((s) => cabs(s.q.v)));
        const mi = Math.max(EPS, ...series.filter((s) => s.q.kind === 'i').map((s) => cabs(s.q.v)));
        ctxW.save();
        ctxW.strokeStyle = COLORS.line; ctxW.lineWidth = 1;
        ctxW.strokeRect(x0, yT, x1 - x0, yB - yT);
        ctxW.setLineDash([3, 3]); ctxW.beginPath(); ctxW.moveTo(x0, ym); ctxW.lineTo(x1, ym); ctxW.stroke(); ctxW.setLineDash([]);
        // π-Marken
        ctxW.fillStyle = COLORS.dim; ctxW.font = '11px ui-monospace, monospace'; ctxW.textAlign = 'center';
        const lab = ['0', 'π', '2π', '3π', '4π'];
        for (let k = 0; k <= 4; k++) {
          const x = x0 + (k / 4) * (x1 - x0);
          ctxW.fillText(lab[k], x, yB + 14);
          if (k > 0 && k < 4) { ctxW.strokeStyle = COLORS.line; ctxW.beginPath(); ctxW.moveTo(x, yT); ctxW.lineTo(x, yB); ctxW.stroke(); }
        }
        ctxW.fillText('ωt', x1 - 8, yB + 28);
        ctxW.textAlign = 'left';
        ctxW.fillText(`u: ±${nfmt(mu)} V   i: ±${nfmt(mi)} A`, x0, 16);
        series.forEach((s) => {
          const amp = cabs(s.q.v), ph = carg(s.q.v);
          const m = s.q.kind === 'u' ? mu : mi;
          ctxW.strokeStyle = colOf(s.q); ctxW.lineWidth = s.q.key === 'u0' || s.q.key === 'i0' ? 2.4 : 2;
          if (s.q.kind === 'i') ctxW.setLineDash([7, 4]);
          ctxW.beginPath();
          for (let k = 0; k <= 240; k++) {
            const wt = (k / 240) * 4 * Math.PI;
            const v = amp * Math.cos(wt + ph) / m;
            const x = x0 + (k / 240) * (x1 - x0), y = ym - v * (h2 - 8);
            if (k === 0) ctxW.moveTo(x, y); else ctxW.lineTo(x, y);
          }
          ctxW.stroke(); ctxW.setLineDash([]);
        });
        if (st.rot) {
          const x = x0 + ((st.theta % (4 * Math.PI)) / (4 * Math.PI)) * (x1 - x0);
          ctxW.strokeStyle = COLORS.fg; ctxW.globalAlpha = 0.5; ctxW.beginPath(); ctxW.moveTo(x, yT); ctxW.lineTo(x, yB); ctxW.stroke(); ctxW.globalAlpha = 1;
        }
        // Legende
        let lx = x0 + 4;
        ctxW.font = '600 12px ' + getComputedStyle(document.body).fontFamily;
        series.forEach((s) => {
          const t = (s.q.kind === 'u' ? 'u' : 'i') + (s.q.sub === '0' ? '₀' : s.q.sub ? '_' + s.q.sub : '') + '(t)';
          ctxW.fillStyle = colOf(s.q); ctxW.fillText(t, lx, yT + 14);
          lx += ctxW.measureText(t).width + 14;
        });
        ctxW.restore();
      }

      // ---------- Selbst zeichnen ----------
      function niceCeil(v) {
        const steps = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, 100, 150, 200, 300, 500, 1000];
        return steps.find((s) => s >= v) || Math.ceil(v);
      }
      function gridFor(range) {
        const cands = [0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100];
        return cands.find((g) => range / g <= 8) || range / 8;
      }
      function drawSetup(res, Q) {
        const keys = [Q.given].concat(Q.req, Q.opt);
        let m = 0;
        keys.forEach((k) => { const v = Q.all[k].v; m = Math.max(m, Math.abs(v.re), Math.abs(v.im)); });
        // Kopf-an-Schwanz-Ketten dürfen nicht aus dem Bild laufen
        Q.rel.forEach((r) => { let p = cx(0); r.parts.forEach((k) => { p = cadd(p, Q.all[k].v); m = Math.max(m, Math.abs(p.re), Math.abs(p.im)); }); });
        const range = niceCeil(m * 1.12 || 1);
        const grid = gridFor(range);
        return { range, grid, snap: grid / 2 };
      }
      let dset = { range: 2, grid: 0.5, snap: 0.25 };
      function dgeom() {
        const W = cssW(pCanvas), m = 34;
        const side = Math.min(W - 2 * m, HP - 2 * m);
        return { W, ox: W / 2, oy: HP / 2, s: side / (2 * dset.range), half: side / 2 };
      }
      const toPx = (g, p) => [g.ox + p[0] * g.s, g.oy - p[1] * g.s];
      const fromPx = (g, x, y) => [(x - g.ox) / g.s, (g.oy - y) / g.s];
      const snap = (v) => { const q = dset.snap, r = dset.range; return Math.max(-r, Math.min(r, Math.round(v / q) * q)); };

      function drawDraw(res, Q) {
        const g = dgeom();
        ctx.clearRect(0, 0, g.W, HP);
        if (!res.ok) {
          ctx.fillStyle = COLORS.dim; ctx.font = '13px ' + getComputedStyle(document.body).fontFamily; ctx.textAlign = 'center';
          ctx.fillText(flat().length ? 'Keine Lösung — siehe Hinweis oben.' : 'Noch keine Schaltung gebaut.', g.ox, g.oy);
          return;
        }
        const x0 = g.ox - g.half, y0 = g.oy - g.half, sz = 2 * g.half;
        ctx.save();
        ctx.strokeStyle = COLORS.line; ctx.lineWidth = 1; ctx.setLineDash([3, 4]);
        for (let v = -dset.range + dset.grid / 2; v < dset.range; v += dset.grid) {
          const [px] = toPx(g, [v, 0]); const [, py] = toPx(g, [0, v]);
          ctx.beginPath(); ctx.moveTo(px, y0); ctx.lineTo(px, y0 + sz); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x0, py); ctx.lineTo(x0 + sz, py); ctx.stroke();
        }
        ctx.setLineDash([]); ctx.strokeStyle = COLORS.mute; ctx.globalAlpha = 0.45;
        for (let v = -dset.range; v <= dset.range + 1e-9; v += dset.grid) {
          const [px] = toPx(g, [v, 0]); const [, py] = toPx(g, [0, v]);
          ctx.beginPath(); ctx.moveTo(px, y0); ctx.lineTo(px, y0 + sz); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x0, py); ctx.lineTo(x0 + sz, py); ctx.stroke();
        }
        ctx.globalAlpha = 1;
        drawArrow(ctx, x0 - 6, g.oy, x0 + sz + 14, g.oy, COLORS.dim, 1.4);
        drawArrow(ctx, g.ox, y0 + sz + 6, g.ox, y0 - 14, COLORS.dim, 1.4);
        ctx.fillStyle = COLORS.dim; ctx.font = '11px ui-monospace, monospace';
        const lstep = dset.range / dset.grid > 6 ? 2 * dset.grid : dset.grid;
        const nT = Math.round(dset.range / lstep);
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        for (let i = -nT; i <= nT; i++) { const [px] = toPx(g, [i * lstep, 0]); ctx.fillText(nfmt(i * lstep), px, y0 + sz + 6); }
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        for (let i = -nT; i <= nT; i++) { if (!i) continue; const [, py] = toPx(g, [0, i * lstep]); ctx.fillText(nfmt(i * lstep), x0 - 6, py); }
        ctx.textAlign = 'left';
        ctx.fillText('Re', x0 + sz - 18, g.oy - 12);
        ctx.fillText('Im', g.ox + 8, y0 - 8);
        ctx.restore();
        const vec = (s, e, color, w, dashed) => { const [a, b] = toPx(g, s), [c2, d] = toPx(g, e); arrowPx(ctx, a, b, c2, d, color, w, dashed); };
        const lab = (s, e, q, color) => {
          const [x1, y1] = toPx(g, s), [x2, y2] = toPx(g, e);
          const len = Math.hypot(x2 - x1, y2 - y1) || 1;
          drawLabel(ctx, x1 + (x2 - x1) * 0.6 - (y2 - y1) / len * 14, y1 + (y2 - y1) * 0.6 + (x2 - x1) / len * 14, q, color);
        };
        // gegebene Grösse
        const gq = Q.all[Q.given];
        vec([0, 0], [gq.v.re, gq.v.im], COLORS.fg, 2.2);
        { // Beschriftung der gegebenen Grösse auf die andere Seite, damit sie nicht unter einem gezeichneten Pfeil verschwindet
          const [x1, y1] = toPx(g, [0, 0]), [x2, y2] = toPx(g, [gq.v.re, gq.v.im]);
          const len = Math.hypot(x2 - x1, y2 - y1) || 1;
          drawLabel(ctx, x1 + (x2 - x1) * 0.35 + (y2 - y1) / len * 16, y1 + (y2 - y1) * 0.35 - (x2 - x1) / len * 16, gq, COLORS.fg);
        }
        // Lösung gestrichelt (Kopf an Schwanz wie in einer Musterlösung)
        if (st.showSol) {
          const done = new Set();
          Q.rel.forEach((r) => {
            let p = cx(0);
            r.parts.forEach((k) => { const q = Q.all[k]; const e = cadd(p, q.v); vec([p.re, p.im], [e.re, e.im], colOf(q), 2, true); done.add(k); p = e; });
            const t = Q.all[r.total]; if (!done.has(r.total) && r.total !== Q.given) { vec([0, 0], [t.v.re, t.v.im], colOf(t), 2, true); done.add(r.total); }
          });
          Q.req.concat(Q.opt).forEach((k) => { if (!done.has(k)) { const q = Q.all[k]; vec([0, 0], [q.v.re, q.v.im], colOf(q), 2, true); } });
        }
        // eigene Pfeile
        Q.req.concat(Q.opt).forEach((k) => {
          const d = st.drawn[k]; if (!d) return;
          const q = Q.all[k];
          vec(d.s, d.e, colOf(q), st.sel === k ? 3.4 : 2.6);
          lab(d.s, d.e, q, colOf(q));
          if (st.sel === k) {
            const [tx, ty] = toPx(g, d.e);
            ctx.save(); ctx.strokeStyle = colOf(q); ctx.globalAlpha = 0.4; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(tx, ty, 11, 0, 2 * Math.PI); ctx.stroke(); ctx.restore();
          }
        });
        if (st.showChain) {
          Q.rel.forEach((r) => {
            let p = [0, 0];
            r.parts.forEach((k) => { const d = st.drawn[k]; if (!d) return; const q = [p[0] + d.e[0] - d.s[0], p[1] + d.e[1] - d.s[1]]; vec(p, q, COLORS.mute, 1.6, true); p = q; });
            const [px, py] = toPx(g, p);
            ctx.save(); ctx.fillStyle = COLORS.fg; ctx.beginPath(); ctx.arc(px, py, 4, 0, 2 * Math.PI); ctx.fill(); ctx.restore();
          });
        }
      }

      // Pointer im Zeichenmodus (gleiche Bedienung wie im Zeiger-Baukasten)
      let curQ = null, curRes = null;
      const allDrawKeys = () => (curQ ? curQ.req.concat(curQ.opt) : []);
      function pt(ev) { const r = pCanvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; }
      function distSeg(px, py, x1, y1, x2, y2) {
        const dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy || 1;
        const u = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / L2));
        return Math.hypot(px - (x1 + u * dx), py - (y1 + u * dy));
      }
      pCanvas.addEventListener('pointerdown', (ev) => {
        if (st.mode !== 'draw' || !curRes || !curRes.ok) return;
        const g = dgeom(); const [x, y] = pt(ev);
        const p = fromPx(g, x, y).map(snap);
        if (st.sel && !st.drawn[st.sel]) {
          st.drawn[st.sel] = { s: p, e: p.slice() }; st.drag = { mode: 'new', key: st.sel };
          pCanvas.setPointerCapture(ev.pointerId); return;
        }
        for (const k of allDrawKeys()) {
          const d = st.drawn[k]; if (!d) continue;
          const [tx, ty] = toPx(g, d.e);
          if (Math.hypot(tx - x, ty - y) < 13) { st.sel = k; st.drag = { mode: 'tip', key: k }; pCanvas.setPointerCapture(ev.pointerId); refreshChips(); return; }
        }
        for (const k of allDrawKeys()) {
          const d = st.drawn[k]; if (!d) continue;
          const [x1, y1] = toPx(g, d.s), [x2, y2] = toPx(g, d.e);
          if (distSeg(x, y, x1, y1, x2, y2) < 8) {
            st.sel = k; st.drag = { mode: 'move', key: k, from: p, s0: d.s.slice(), e0: d.e.slice() };
            pCanvas.setPointerCapture(ev.pointerId); refreshChips(); return;
          }
        }
        if (!st.sel) { live.textContent = '← Wähle zuerst unten eine Grösse aus.'; return; }
        st.drawn[st.sel] = { s: p, e: p.slice() }; st.drag = { mode: 'new', key: st.sel };
        pCanvas.setPointerCapture(ev.pointerId);
      });
      pCanvas.addEventListener('pointermove', (ev) => {
        if (st.mode !== 'draw') return;
        const g = dgeom(); const [x, y] = pt(ev);
        const p = fromPx(g, x, y).map(snap);
        if (!st.drag) { live.innerHTML = `Cursor: (${nfmt(p[0])} ${p[1] < 0 ? '−' : '+'} j${nfmt(Math.abs(p[1]))})`; return; }
        const d = st.drawn[st.drag.key];
        if (st.drag.mode === 'new' || st.drag.mode === 'tip') d.e = p;
        else {
          const dx = p[0] - st.drag.from[0], dy = p[1] - st.drag.from[1];
          d.s = [snap(st.drag.s0[0] + dx), snap(st.drag.s0[1] + dy)];
          d.e = [snap(st.drag.e0[0] + dx), snap(st.drag.e0[1] + dy)];
        }
        showLive(st.drag.key);
      });
      function endDrag() {
        if (!st.drag) return;
        const k = st.drag.key, d = st.drawn[k], wasNew = st.drag.mode === 'new';
        st.drag = null;
        if (d && d.s[0] === d.e[0] && d.s[1] === d.e[1]) { delete st.drawn[k]; refreshChips(); return; }
        if (wasNew && curQ) { const next = curQ.req.find((x) => !st.drawn[x]); if (next) st.sel = next; }
        refreshChips();
      }
      pCanvas.addEventListener('pointerup', endDrag);
      pCanvas.addEventListener('pointercancel', endDrag);
      function showLive(k) {
        const q = curQ && curQ.all[k], d = st.drawn[k];
        if (!q || !d) { live.textContent = ''; return; }
        const v = [d.e[0] - d.s[0], d.e[1] - d.s[1]];
        live.innerHTML = `${qHTML(q)} = (${cfmt(cx(v[0], v[1]))}) ${q.unit} · Betrag ${nfmt(Math.hypot(v[0], v[1]))} · Winkel ${nfmt(Math.round(deg(Math.atan2(v[1], v[0]))), 0)}°`;
      }

      function judge(k) {
        const q = curQ.all[k], d = st.drawn[k];
        if (!d) return { state: 'missing', pts: 0, notes: [] };
        const v = [d.e[0] - d.s[0], d.e[1] - d.s[1]], tv = [q.v.re, q.v.im];
        const len = Math.hypot(v[0], v[1]), tlen = Math.hypot(tv[0], tv[1]);
        const tolL = Math.max(0.75 * dset.snap, 0.07 * tlen);
        const tolA = Math.max(6, deg(Math.atan2(0.75 * dset.snap, Math.max(tlen, EPS))));
        const dAng = wrap180(deg(Math.atan2(v[1], v[0]) - Math.atan2(tv[1], tv[0])));
        const angOk = Math.abs(dAng) < tolA, lenOk = Math.abs(len - tlen) <= tolL;
        const notes = [];
        if (angOk && lenOk) return { state: 'ok', pts: 0.5, notes };
        if (Math.abs(tv[1]) > dset.snap && Math.hypot(v[0] - tv[0], v[1] + tv[1]) <= tolL) {
          notes.push('An der reellen Achse gespiegelt: Der Imaginärteil hat das falsche Vorzeichen. Häufigster Grund: 1/j = +j gesetzt (richtig ist 1/j = −j).');
        } else if (Math.abs(Math.abs(dAng) - 180) < 8) {
          notes.push('Zeigt genau in die Gegenrichtung (Faktor −1): Vorzeichen oder Zählpfeilrichtung prüfen.');
        } else if (Math.abs(Math.abs(dAng) - 90) < 8) {
          notes.push(`Um 90° ${dAng > 0 ? 'zu weit gegen den Uhrzeigersinn' : 'zu weit im Uhrzeigersinn'} gedreht — ein j zu viel oder zu wenig, bzw. j und 1/j verwechselt.`);
        } else if (!angOk) notes.push(`Richtung um ${Math.round(Math.abs(dAng))}° daneben.`);
        if (angOk && !lenOk) notes.push(`Richtung stimmt ✓, aber die Länge ist ${nfmt(len)} statt ${nfmt(tlen)}.`);
        else if (!angOk && lenOk) notes.push('Die Länge stimmt ✓.');
        return { state: angOk || lenOk ? 'half' : 'bad', pts: (angOk ? 0.25 : 0) + (lenOk ? 0.25 : 0), notes };
      }
      // Erklärung für eine Grösse, aus der Schaltung erzeugt
      function explain(k) {
        const q = curQ.all[k], nm = names();
        const giv = curQ.all[curQ.given];
        if (k === 'i0') return { why: `Gesamtstrom aus Quelle und Gesamtimpedanz: î₀ = û₀ / Z mit Z = (${cfmt(curRes.Z || cx(0))}) Ω.`, f: `${qTEX(q)} = \\frac{${qTEX(giv)}}{Z} = \\frac{${ctex(giv.v)}\\,\\text{V}}{${ctex(curRes.Z || cx(0))}\\,\\Omega} = (${ctex(q.v)})\\,\\text{A}` };
        if (k === 'u0') return { why: `Quellenspannung: û₀ = Z · î₀ mit Z = (${cfmt(curRes.Z || cx(0))}) Ω.`, f: `${qTEX(q)} = Z\\,${qTEX(curQ.all.i0)} = (${ctex(q.v)})\\,\\text{V}` };
        const id = q.el, e = st.els[id], Z = zEl(e, st.w), n = nm[id].name;
        const zt = e.type === 'R' ? `Z_{${n}} = ${ctex(Z)}\\,\\Omega` : e.type === 'L' ? `Z_{${n}} = j\\omega L = ${ctex(Z)}\\,\\Omega` : `Z_{${n}} = \\frac{1}{j\\omega C} = ${ctex(Z)}\\,\\Omega`;
        const rot = e.type === 'R' ? 'Ein Widerstand dreht nicht: û und î sind parallel.' : e.type === 'L' ? 'An der Spule eilt die Spannung dem Strom um 90° voraus (·j).' : 'Am Kondensator hinkt die Spannung dem Strom um 90° hinterher (·1/j = ·(−j)).';
        if (q.kind === 'u') return { why: `û = Z · î mit dem Strom durch ${n}. ${rot}`, f: `${zt},\\quad ${qTEX(q)} = Z_{${n}}\\,${qTEX(curQ.all['i' + id])} = (${ctex(q.v)})\\,\\text{V}` };
        return { why: `î = û / Z mit der Spannung an ${n}. ${rot}`, f: `${zt},\\quad ${qTEX(q)} = \\frac{${qTEX(curQ.all['u' + id])}}{Z_{${n}}} = (${ctex(q.v)})\\,\\text{A}` };
      }
      function check() {
        fb.innerHTML = '';
        let pts = 0, max = 0;
        const items = [];
        curQ.req.concat(curQ.opt).forEach((k) => {
          const optional = curQ.opt.includes(k);
          const j = judge(k), q = curQ.all[k];
          if (!optional) { pts += j.pts; max += 0.5; }
          const cls = j.state === 'ok' ? 'ok' : j.state === 'half' ? 'half' : j.state === 'missing' && optional ? 'info' : 'bad';
          const status = j.state === 'ok' ? '✓ richtig' : j.state === 'missing' ? (optional ? '○ optional, nicht gezeichnet' : '✗ fehlt') : j.state === 'half' ? '≈ teilweise' : '✗ falsch';
          const box = el('div', { class: 'zb-item ' + cls });
          box.appendChild(el('div', { class: 'zb-h', html: `${qHTML(q)} — ${status} <span style="font-weight:500;color:var(--fg-mute)">${optional ? '(Zusatz, zählt nicht)' : `(${nfmt(j.pts)} / 0.5 P)`}</span>` }));
          if (j.notes.length) box.appendChild(el('div', {}, j.notes.join(' ')));
          if (j.state !== 'ok' && !(j.state === 'missing' && optional)) {
            const x = explain(k);
            box.appendChild(el('div', { class: 'zb-why' }, 'So geht’s: ' + x.why));
            box.appendChild(formulaBlock(x.f));
          }
          items.push(box);
        });
        fb.appendChild(el('div', { class: 'zb-score' }, `Punkte: ${nfmt(pts)} / ${nfmt(max)}  ${pts === max && max > 0 ? '🎉 volle Punktzahl' : ''}`));
        items.forEach((b) => fb.appendChild(b));
        fb.appendChild(el('div', { class: 'note' }, 'Bewertet wird wie in der Prüfung: 0.5 P pro Zeiger (je 0.25 P für Richtung und Länge). Wo ein Pfeil anfängt, ist egal.'));
      }
      function chainCheck() {
        st.showChain = !st.showChain;
        btnChain.classList.toggle('active', st.showChain);
        if (!st.showChain) return;
        fb.innerHTML = '';
        if (!curQ.rel.length) { fb.appendChild(el('div', { class: 'zb-item info' }, 'Diese Schaltung hat keine Knoten- oder Maschenregel zum Prüfen (nur ein Bauteil).')); return; }
        curQ.rel.forEach((r) => {
          const nmz = (ks) => ks.map((k) => qHTML(curQ.all[k])).join(' + ');
          const missing = r.parts.concat(r.total === curQ.given ? [] : [r.total]).filter((k) => !st.drawn[k]);
          if (missing.length) {
            fb.appendChild(el('div', { class: 'zb-item info', html: `<div class="zb-h">${r.name}: ${qHTML(curQ.all[r.total])} = ${nmz(r.parts)}</div>Dafür fehlen noch: ${missing.map((k) => qHTML(curQ.all[k])).join(', ')}.` }));
            return;
          }
          let sum = [0, 0];
          r.parts.forEach((k) => { const d = st.drawn[k]; sum = [sum[0] + d.e[0] - d.s[0], sum[1] + d.e[1] - d.s[1]]; });
          const tv = r.total === curQ.given ? [curQ.all[r.total].v.re, curQ.all[r.total].v.im] : (() => { const d = st.drawn[r.total]; return [d.e[0] - d.s[0], d.e[1] - d.s[1]]; })();
          const gap = Math.hypot(sum[0] - tv[0], sum[1] - tv[1]);
          const ok = gap <= Math.max(dset.snap, 0.07 * Math.hypot(tv[0], tv[1]));
          fb.appendChild(el('div', {
            class: 'zb-item ' + (ok ? 'ok' : 'bad'),
            html: `<div class="zb-h">${r.name}: ${qHTML(curQ.all[r.total])} = ${nmz(r.parts)}</div>Gestrichelt: deine Teilzeiger Kopf an Schwanz ab dem Ursprung, der Punkt ist ihre Summe (${cfmt(cx(sum[0], sum[1]))}).<br>`
              + (ok ? '✓ Die Kette trifft die Spitze des Summenzeigers — dein Diagramm ist in sich stimmig.' : `✗ Lücke von ${nfmt(gap)}: Teilzeiger und Summe passen nicht zusammen.`),
          }));
        });
      }
      const btnCheck = el('button', { class: 'btn primary', type: 'button' }, '✓ Kontrollieren');
      const btnChain = el('button', { class: 'btn', type: 'button' }, '⛓ Kopf-an-Schwanz-Probe');
      const btnSol = el('button', { class: 'btn', type: 'button' }, '👁 Lösung einblenden');
      const btnDel = el('button', { class: 'btn', type: 'button' }, '⌫ Pfeil löschen');
      const btnReset = el('button', { class: 'btn', type: 'button' }, '↺ Alle Pfeile löschen');
      btnCheck.addEventListener('click', check);
      btnChain.addEventListener('click', chainCheck);
      btnSol.addEventListener('click', () => { st.showSol = !st.showSol; btnSol.classList.toggle('active', st.showSol); btnSol.textContent = st.showSol ? '👁 Lösung ausblenden' : '👁 Lösung einblenden'; });
      btnDel.addEventListener('click', () => { if (st.sel) { delete st.drawn[st.sel]; refreshChips(); live.textContent = ''; } });
      btnReset.addEventListener('click', () => { st.drawn = {}; fb.innerHTML = ''; st.showSol = false; st.showChain = false; refreshDraw(); });
      [btnCheck, btnChain, btnSol, btnDel, btnReset].forEach((b) => actions.appendChild(b));

      function refreshChips() {
        chips.innerHTML = '';
        if (st.mode !== 'draw' || !curQ || !curRes || !curRes.ok) return;
        chips.appendChild(el('span', { class: 'note', style: 'margin:0 4px 0 0', html: `Gegeben: ${qHTML(curQ.all[curQ.given])} · Zeichnen:` }));
        curQ.req.concat(curQ.opt).forEach((k) => {
          const q = curQ.all[k], optional = curQ.opt.includes(k);
          const c = el('button', { type: 'button', class: 'zb-chip' + (st.sel === k ? ' sel' : '') + (st.drawn[k] ? ' done' : '') + (optional ? ' opt' : ''), title: optional ? 'Zusatz — nicht verlangt' : '' });
          c.appendChild(el('span', { class: 'zb-dot', style: `background:${colorVar[q.color]}` }));
          c.appendChild(el('span', { html: qHTML(q) }));
          c.addEventListener('click', () => { st.sel = k; refreshChips(); showLive(k); });
          chips.appendChild(c);
        });
      }
      function refreshDraw() {
        curRes = solve(); curQ = curRes.ok ? quantities(curRes) : null;
        if (curRes.ok) dset = drawSetup(curRes, curQ);
        if (st.mode === 'draw' && curQ && (!st.sel || !curQ.all[st.sel])) st.sel = curQ.req[0] || null;
        btnSol.classList.toggle('active', st.showSol); btnSol.textContent = st.showSol ? '👁 Lösung ausblenden' : '👁 Lösung einblenden';
        btnChain.classList.toggle('active', st.showChain);
        refreshChips(); renderExtra(); renderMsg(); renderW0();
      }
      function renderExtra() {
        const cur = st.extra;
        extraSel.innerHTML = '';
        extraSel.appendChild(el('option', { value: '' }, '–'));
        if (curQ) flat().forEach((id) => {
          ['u', 'i'].forEach((p) => { const q = curQ.all[p + id]; extraSel.appendChild(el('option', { value: q.key }, (p === 'u' ? 'u' : 'i') + '_' + q.sub + '(t)')); });
        });
        extraSel.value = curQ && curQ.all[cur] ? cur : '';
        st.extra = extraSel.value;
      }
      function renderMsg() {
        if (curRes && !curRes.ok && flat().length) { msg.style.display = ''; msg.textContent = '⚠ ' + curRes.msg; }
        else if (curRes && curRes.ok && curRes.open) { msg.style.display = ''; msg.textContent = 'ℹ Parallelschwingkreis genau in Resonanz: Er sperrt (Z = ∞), aus der Quelle fliesst kein Strom — zwischen L und C pendelt trotzdem ein Strom hin und her.'; }
        else msg.style.display = 'none';
      }
      function setMode(m) {
        st.mode = m;
        bView.classList.toggle('active', m === 'view'); bDraw.classList.toggle('active', m === 'draw');
        toggles.style.display = m === 'view' ? '' : 'none';
        wWrap.style.display = m === 'view' ? '' : 'none';
        viewWrap.style.gridTemplateColumns = m === 'view' ? '' : '1fr';
        chips.style.display = m === 'draw' ? '' : 'none';
        actions.style.display = m === 'draw' ? '' : 'none';
        pCanvas.style.cursor = m === 'draw' ? 'crosshair' : 'default';
        fb.innerHTML = ''; live.textContent = '';
        refreshDraw();
      }
      bView.addEventListener('click', () => setMode('view'));
      bDraw.addEventListener('click', () => setMode('draw'));

      // ---------- Readouts & Rechenweg ----------
      function setRO(id, t) { const n = document.getElementById(id); if (n && n.textContent !== t) n.textContent = t; }
      function updateReadouts(res) {
        if (!res.ok) { ['sb-ro-z', 'sb-ro-abs', 'sb-ro-phi', 'sb-ro-beh', 'sb-ro-u0', 'sb-ro-i0'].forEach((i) => setRO(i, '–')); return; }
        setRO('sb-ro-z', res.Z ? `(${cfmt(res.Z)}) Ω` : '∞');
        setRO('sb-ro-abs', res.Z ? `${nfmt(cabs(res.Z))} Ω` : '∞');
        setRO('sb-ro-phi', res.phi === null ? '–' : `${nfmt(res.phi, 1)}°`);
        let beh = '–';
        if (res.phi !== null) beh = Math.abs(res.phi) < 0.5 ? 'ohmsch (Resonanz)' : res.phi > 0 ? 'induktiv: î eilt nach' : 'kapazitiv: î eilt vor';
        else if (res.open) beh = 'sperrt (Z = ∞)';
        setRO('sb-ro-beh', beh);
        setRO('sb-ro-u0', `(${cfmt(res.u0)}) V`);
        setRO('sb-ro-i0', `(${cfmt(res.i0)}) A`);
      }
      function renderCalc() {
        const res = solve();
        const open = calc.open;
        calc.innerHTML = '';
        calc.open = open;
        calc.appendChild(el('summary', {}, 'Rechenweg und alle Werte anzeigen'));
        if (!res.ok) { calc.appendChild(el('p', { class: 'note' }, res.ok === false && flat().length ? res.msg : 'Noch keine Schaltung.')); return; }
        const nm = names();
        const lines = [];
        flat().forEach((id) => {
          const e = st.els[id], n = nm[id].name, Z = zEl(e, st.w);
          if (e.type === 'R') lines.push(`Z_{${n}} = ${ctex(Z)}\\,\\Omega`);
          else if (e.type === 'L') lines.push(`Z_{${n}} = j\\omega L = j\\cdot ${st.w}\\cdot ${e.val}\\,\\text{mH} = ${ctex(Z)}\\,\\Omega`);
          else lines.push(`Z_{${n}} = \\frac{1}{j\\omega C} = \\frac{1}{j\\cdot ${st.w}\\cdot ${e.val}\\,\\mu\\text{F}} = ${ctex(Z)}\\,\\Omega`);
        });
        const brTex = (br) => br.map((id) => `Z_{${nm[id].name}}`).join(' + ');
        const blkTex = st.circ.map((blk) => blk.length === 1 ? brTex(blk[0]) : `\\left(${blk.map((br) => `\\frac{1}{${brTex(br)}}`).join(' + ')}\\right)^{-1}`);
        st.circ.forEach((blk, i) => {
          if (blk.length > 1) {
            const b = res.blocks[i];
            lines.push(`Z_{\\parallel} = ${blkTex[i]} = ${b.Z ? ctex(b.Z) + '\\,\\Omega' : '\\infty'}`);
          }
        });
        lines.push(`Z = ${st.circ.map((blk, i) => (blk.length > 1 ? 'Z_{\\parallel}' : blkTex[i])).join(' + ')} = ${res.Z ? ctex(res.Z) + '\\,\\Omega' : '\\infty'}`);
        if (st.src === 'U') lines.push(`\\underline{\\hat\\imath}_0 = \\frac{\\underline{\\hat u}_0}{Z} = (${ctex(res.i0)})\\,\\text{A}`);
        else lines.push(`\\underline{\\hat u}_0 = Z\\,\\underline{\\hat\\imath}_0 = (${ctex(res.u0)})\\,\\text{V}`);
        calc.appendChild(formulaBlock(lines));
        const tbl = el('table', { class: 'sb-table' });
        tbl.appendChild(el('tr', {}, ['Bauteil', 'Z [Ω]', 'û [V]', '|û|, ∠', 'î [A]', '|î|, ∠'].map((h) => el('th', {}, h))));
        const row = (name, Z, u, i) => tbl.appendChild(el('tr', {}, [
          el('td', { html: name }), el('td', {}, Z), el('td', {}, cfmt(u)), el('td', {}, `${nfmt(cabs(u))}, ${nfmt(deg(carg(u)), 1)}°`),
          el('td', {}, cfmt(i)), el('td', {}, `${nfmt(cabs(i))}, ${nfmt(deg(carg(i)), 1)}°`),
        ]));
        row('Quelle', res.Z ? cfmt(res.Z) : '∞', res.u0, res.i0);
        flat().forEach((id) => { const n = nm[id].name; row(n.length > 1 ? n[0] + '<sub>' + n.slice(1) + '</sub>' : n, cfmt(res.els[id].Z), res.els[id].u, res.els[id].i); });
        calc.appendChild(tbl);
        calc.appendChild(el('p', { class: 'note' }, 'Winkel gemessen gegen die reelle Achse (die Quelle ist die Referenz).'));
      }

      // ================= 3) Zielaufgaben =================
      container.appendChild(el('h2', {}, [el('span', { class: 'h2-num' }, '3 ·'), 'Zielaufgaben: Bau eine Schaltung, bei der …']));
      container.appendChild(el('p', {}, 'Die Aufgaben werden laufend mit deiner Schaltung oben geprüft. Bau um, dreh an den Reglern — sobald es passt, wird die Karte grün. Höchstens vier Bauteile, wie oben.'));
      const goalsBox = el('div', { class: 'sb-goals' });
      container.appendChild(goalsBox);
      const goalEls = ZIELE.map((z, i) => {
        const card = el('div', { class: 'sb-goal' });
        const stat = el('span', { class: 'sb-gstat' }, '○ offen');
        card.appendChild(el('div', { class: 'sb-gh' }, [el('span', {}, `${i + 1}. ${z.t}`), stat]));
        card.appendChild(el('div', {}, z.text));
        const now = el('div', { class: 'sb-gnow' });
        card.appendChild(now);
        const det = el('details', {}, [el('summary', {}, 'Tipp'), el('div', {}, z.hint)]);
        card.appendChild(det);
        goalsBox.appendChild(card);
        return { card, stat, now, z, solved: false };
      });
      const gctx = { has: (t) => flat().some((id) => st.els[id].type === t), solveAt };
      function updateGoals(res) {
        goalEls.forEach((g) => {
          let r = { ok: false, now: res.ok ? '' : '–' };
          if (res.ok) { try { r = g.z.check(res, gctx); } catch (e) { r = { ok: false, now: '–' }; } }
          if (r.ok) g.solved = true;
          g.card.classList.toggle('ok', r.ok);
          const t = r.ok ? '✓ erfüllt' : g.solved ? '○ (war schon erfüllt)' : '○ offen';
          if (g.stat.textContent !== t) g.stat.textContent = t;
          const n = 'aktuell: ' + r.now;
          if (g.now.textContent !== n) g.now.textContent = n;
        });
      }

      // ================= 4) Merksätze =================
      container.appendChild(el('h2', {}, [el('span', { class: 'h2-num' }, '4 ·'), 'Was du beim Ausprobieren sehen solltest']));
      container.appendChild(el('div', { class: 'callout bad' }, [
        el('span', { class: 'callout-label' }, 'Merksätze'),
        el('ul', {}, [
          el('li', {}, [el('strong', {}, 'Serie: '), 'Der Strom ist überall gleich → Startzeiger î. Die Spannungen hängen Kopf an Schwanz aneinander (Maschenregel).']),
          el('li', {}, [el('strong', {}, 'Parallel: '), 'Die Spannung ist überall gleich → Startzeiger û. Die Ströme hängen Kopf an Schwanz aneinander (Knotenregel).']),
          el('li', {}, [el('strong', {}, 'Frequenz hoch: '), 'ωL wächst, 1/(ωC) schrumpft. In Serie wird die Schaltung induktiver, parallel kapazitiver (der kleinere Blindwiderstand «gewinnt» den Strom).']),
          el('li', {}, [el('strong', {}, 'Resonanz: '), 'In Serie können û_L und û_C viel grösser sein als û₀, parallel î_L und î_C viel grösser als î₀ — sie heben sich nur in der Summe auf.']),
          el('li', {}, [el('strong', {}, 'φ > 0: '), 'Strom eilt nach (induktiv). ', el('strong', {}, 'φ < 0: '), 'Strom eilt vor (kapazitiv).']),
        ]),
      ]));

      // ---------- Animationsschleife ----------
      let last = performance.now();
      function frame(now) {
        if (!pCanvas.isConnected) return;
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (st.rot && st.mode === 'view') st.theta = (st.theta + dt * 1.2) % (8 * Math.PI);
        const res = curRes || solve();
        if (st.mode === 'view') {
          const Q = res.ok ? quantities(res) : null;
          drawView(res, Q); drawWaves(res, Q);
        } else drawDraw(res, curQ);
        updateReadouts(res);
        updateGoals(res);
        requestAnimationFrame(frame);
      }

      // Start: R ∥ C (erfüllt noch keine Zielaufgabe)
      loadVorlage(VORLAGEN[1]);
      setMode('view');
      requestAnimationFrame(frame);
    },
  });
})();
