// Resonanz & Filter-Labor (Woche 12)
// Eine einzige Serien-RLC-Schaltung, vier Abgriffe → vier Filter:
//   û_R → Bandpass · û_C → Tiefpass · û_L → Hochpass · û_L + û_C → Bandstop
// Teil 1: Frequenz durchfahren und gleichzeitig Stromfluss, Zeigerdiagramm, Bode-Plot und u(t) sehen.
// Teil 2: Signal-Mischer — drei Töne (tief / mittel / hoch) durch einen Filter schicken,
//          die vier Situationen aus FS 2024 lösen, optional per Web Audio hören.
// Physik:  Z = R + j(ωL − 1/(ωC)),  î = û₀ / Z,  ω₀ = 1/√(LC),  Q = (1/R)·√(L/C),  B = ω₀/Q.

(function () {
  // ---------- komplexe Mini-Arithmetik ----------
  const C = (re, im = 0) => ({ re, im });
  const cadd = (a, b) => C(a.re + b.re, a.im + b.im);
  const cmul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
  const cdiv = (a, b) => { const d = b.re * b.re + b.im * b.im; return C((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); };
  const cabs = (a) => Math.hypot(a.re, a.im);
  const carg = (a) => Math.atan2(a.im, a.re);

  // Serien-RLC: liefert î und die Teilspannungen für û₀ = 1 V (reell)
  function solve(R, L, Cc, w) {
    const ZL = C(0, w * L), ZC = C(0, -1 / (w * Cc)), ZR = C(R, 0);
    const Z = cadd(ZR, cadd(ZL, ZC));
    const i = cdiv(C(1, 0), Z);
    return { Z, i, uR: cmul(ZR, i), uL: cmul(ZL, i), uC: cmul(ZC, i) };
  }
  const OUT = {
    R:  { name: 'Bandpass', tap: 'û_R', pick: (s) => s.uR, color: 'amber' },
    C:  { name: 'Tiefpass', tap: 'û_C', pick: (s) => s.uC, color: 'cyan' },
    L:  { name: 'Hochpass', tap: 'û_L', pick: (s) => s.uL, color: 'violet' },
    LC: { name: 'Bandstop', tap: 'û_L + û_C', pick: (s) => cadd(s.uL, s.uC), color: 'green' },
  };

  // normierte Übertragungsfunktion für den Mischer (x = ω/ω₀)
  function Hnorm(type, x, Q) {
    // Z/R = 1 + jQ(x − 1/x)
    const Zn = C(1, Q * (x - 1 / x));
    const num = { R: C(1, 0), L: C(0, Q * x), C: C(0, -Q / x), LC: C(0, Q * (x - 1 / x)) }[type];
    return cabs(cdiv(num, Zn));
  }

  // ---------- Formatierung ----------
  const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  const pow10 = (e) => '10' + String(e).split('').map((c) => SUP[c] || c).join('');
  function sci(v, unit) {
    if (!isFinite(v)) return '–';
    const prefixes = [[1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n']];
    for (const [f, p] of prefixes) {
      if (Math.abs(v) >= f * 0.9999) {
        const x = v / f;
        return (x >= 100 ? x.toFixed(0) : x >= 10 ? x.toFixed(1) : x.toFixed(2)).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '') + ' ' + p + unit;
      }
    }
    return v.toExponential(1) + ' ' + unit;
  }
  const wfmt = (w) => {
    const e = Math.floor(Math.log10(w) + 1e-9), m = w / 10 ** e;
    return (Math.abs(m - 1) < 0.02 ? '' : m.toFixed(1) + '·') + pow10(e) + ' rad/s';
  };

  // ---------- CSS ----------
  function injectCSS() {
    if (document.getElementById('rz-style')) return;
    document.head.appendChild(el('style', { id: 'rz-style' }, `
.rz-taps{display:flex;gap:6px;flex-wrap:wrap}
.rz-tap{font:600 12.5px var(--sans);background:var(--panel-2);color:var(--fg-dim);border:1px solid var(--line-2);padding:7px 12px;border-radius:7px;cursor:pointer}
.rz-tap.active{color:#111;border-color:transparent}
.rz-tap small{font-weight:500;opacity:.8;margin-left:5px}
.rz-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:10px}
@media (max-width:900px){.rz-grid{grid-template-columns:1fr}}
.rz-cap{font:600 11px var(--mono);color:var(--fg-mute);text-transform:none;letter-spacing:.05em;margin:0 0 5px 2px}
.rz-msg{min-height:44px;margin-top:10px;padding:9px 12px;border-radius:8px;background:var(--bg);border:1px solid var(--line);border-left:4px solid var(--c2);font-size:13.5px}
.rz-msg b{color:var(--fg)}
.rz-scen{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px;margin:8px 0 12px}
.rz-sc{text-align:left;font:13px var(--sans);background:var(--bg);color:var(--fg);border:1px solid var(--line-2);border-radius:9px;padding:9px 11px;cursor:pointer}
.rz-sc b{display:block;margin-bottom:3px}
.rz-sc span{color:var(--fg-dim);font-size:12.5px}
.rz-sc.active{border-color:var(--c1);box-shadow:0 0 0 1px var(--c1) inset}
.rz-ftype{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.rz-verdict{margin-top:10px;padding:10px 12px;border-radius:8px;font-size:13.5px;border:1px solid var(--line);background:var(--bg)}
.rz-verdict.ok{border-left:4px solid var(--ok)}.rz-verdict.bad{border-left:4px solid var(--bad)}.rz-verdict.info{border-left:4px solid var(--c2)}
.rz-panel .rlabel{text-transform:none}
.rz-audio{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-left:auto}
`));
  }

  window.PAGES = window.PAGES || [];
  window.PAGES.push({
    id: 'resonanz',
    category: 'Wechselstrom',
    order: 7.2,
    num: '4.2b',
    week: 'Woche 12',
    formelsammlung: 'Kap. 6 „Wechselstrom", S. 15',
    navTitle: 'Resonanz & Filter-Labor',
    title: 'Resonanz & Filter-Labor: eine Schaltung, vier Filter',
    subtitle: 'Fahr mit der Frequenz durch und schau zu, wann der Kondensator sperrt, wann die Spule sperrt — und warum bei ω₀ plötzlich alles durchkommt.',
    teaser: 'Serien-RLC live: Stromfluss, Zeiger, Bode-Plot — und ein Signal-Mischer zum Hören, welcher Filter was wegnimmt.',

    render(container) {
      injectCSS();
      const alive = () => container.isConnected;

      container.appendChild(el('div', { class: 'callout warn' }, [
        el('span', { class: 'callout-label' }, 'Die Idee'),
        el('p', {}, 'R, L und C in Serie — immer dieselbe Schaltung. Ob daraus ein Tiefpass, Hochpass, Bandpass oder Bandstop wird, hängt nur davon ab, an welchem Bauteil du die Ausgangsspannung abgreifst. Der Grund: Der Kondensator sperrt tiefe Frequenzen, die Spule sperrt hohe — und genau bei der Resonanzfrequenz ω₀ heben sich die beiden gegenseitig auf.'),
      ]));

      // ===================== 1 · Labor =====================
      container.appendChild(el('h2', {}, [el('span', { class: 'h2-num' }, '1 ·'), 'Frequenz-Labor']));
      container.appendChild(el('p', {}, ['Zieh am ', el('strong', {}, 'ω-Regler'), ' oder drück ', el('strong', {}, '▶ Durchfahren'), '. Alle vier Bilder hängen zusammen: Was links im Stromkreis passiert, siehst du rechts als Zeiger, als Bode-Plot und als Zeitsignal.']));

      const panel = el('div', { class: 'sim-panel rz-panel' });
      container.appendChild(panel);

      const toolbar = el('div', { class: 'sim-toolbar' });
      const taps = el('div', { class: 'rz-taps' });
      toolbar.appendChild(el('span', { class: 'note', style: 'margin:0 4px 0 0' }, 'Ausgang abgreifen an:'));
      toolbar.appendChild(taps);
      panel.appendChild(toolbar);
      const toolbar2 = el('div', { class: 'sim-toolbar' });
      const btnSweep = el('button', { class: 'btn primary', type: 'button' }, '▶ Durchfahren');
      const btnW0 = el('button', { class: 'btn', type: 'button' }, '⦿ ω = ω₀');
      const btnS21 = el('button', { class: 'btn', type: 'button', title: 'R = 1 Ω, L = 0.1 mH, C = 1 µF' }, 'Werte Summer 21');
      [btnSweep, btnW0, btnS21].forEach((b) => toolbar2.appendChild(b));
      panel.appendChild(toolbar2);

      const grid = el('div', { class: 'rz-grid' });
      panel.appendChild(grid);
      const mk = (cap, h) => {
        const box = el('div');
        box.appendChild(el('div', { class: 'rz-cap' }, cap));
        const wrap = el('div', { class: 'sim-canvas-wrap' });
        const cv = el('canvas');
        wrap.appendChild(cv); box.appendChild(wrap); grid.appendChild(box);
        return { cv, ctx: setupCanvas(cv, h), h };
      };
      const P1 = mk('Stromkreis (Animation verlangsamt)', 280);
      const P2 = mk('Zeigerdiagramm (Referenz: Strom î)', 260);
      const P3 = mk('Bode-Plot |H(ω)| und Phase', 260);
      const P4 = mk('Zeitsignal: Eingang u₀(t) und Ausgang u₂(t)', 260);

      const readRow = el('div', { class: 'readout-row' }, [
        readout('ω₀ = 1/√(LC)', 'rz-w0'), readout('Güte Q', 'rz-q'), readout('Bandbreite B = ω₀/Q', 'rz-b'),
        readout('|H(ω)|', 'rz-h'), readout('Phase φ_H', 'rz-phi'),
      ]);
      panel.appendChild(readRow);

      const cg = el('div', { class: 'controls-grid' });
      const sW = slider({ id: 'rz-w', label: 'Kreisfrequenz ω', min: 3, max: 7, step: 0.005, value: 4, format: (v) => wfmt(10 ** v) });
      const sR = slider({ id: 'rz-r', label: 'Widerstand R', min: -1, max: 2, step: 0.01, value: 0, format: (v) => sci(10 ** v, 'Ω') });
      const sL = slider({ id: 'rz-l', label: 'Induktivität L', min: -5, max: -3, step: 0.01, value: -4, format: (v) => sci(10 ** v, 'H') });
      const sC = slider({ id: 'rz-c', label: 'Kapazität C', min: -7, max: -5, step: 0.01, value: -6, format: (v) => sci(10 ** v, 'F') });
      [sW, sR, sL, sC].forEach((s) => cg.appendChild(s.row));
      panel.appendChild(cg);
      const msg = el('div', { class: 'rz-msg' });
      panel.appendChild(msg);

      const st = { tap: 'R', sweeping: false, sweepT: 0, phase: 0, last: performance.now() };
      const val = () => ({ w: 10 ** +sW.input.value, R: 10 ** +sR.input.value, L: 10 ** +sL.input.value, Cc: 10 ** +sC.input.value });
      const setSlider = (s, v) => { s.input.value = v; s.input.dispatchEvent(new Event('input')); };

      function renderTaps() {
        taps.innerHTML = '';
        for (const [k, o] of Object.entries(OUT)) {
          const b = el('button', { type: 'button', class: 'rz-tap' + (st.tap === k ? ' active' : '') });
          if (st.tap === k) b.style.background = COLORS[o.color];
          b.appendChild(document.createTextNode(o.tap));
          b.appendChild(el('small', {}, '→ ' + o.name));
          b.addEventListener('click', () => { st.tap = k; renderTaps(); });
          taps.appendChild(b);
        }
      }
      renderTaps();

      btnSweep.addEventListener('click', () => {
        st.sweeping = !st.sweeping;
        if (st.sweeping && +sW.input.value > 6.95) setSlider(sW, 3);
        btnSweep.textContent = st.sweeping ? '⏸ Anhalten' : '▶ Durchfahren';
      });
      btnW0.addEventListener('click', () => {
        st.sweeping = false; btnSweep.textContent = '▶ Durchfahren';
        const { L, Cc } = val(); setSlider(sW, Math.log10(1 / Math.sqrt(L * Cc)));
      });
      btnS21.addEventListener('click', () => { setSlider(sR, 0); setSlider(sL, -4); setSlider(sC, -6); });
      [sW, sR, sL, sC].forEach((s) => s.input.addEventListener('input', () => { if (s === sW && !st._auto) { st.sweeping = false; btnSweep.textContent = '▶ Durchfahren'; } }));

      // ---------- Zeichnen: Stromkreis ----------
      function drawCircuit(v, s) {
        const { cv, ctx, h } = P1; const W = cssW(cv);
        ctx.clearRect(0, 0, W, h);
        const x0 = 70, x1 = W - 70, y0 = 58, y1 = h - 46;
        const xm = (x0 + x1) / 2;
        // Bauteilpositionen: Quelle links, L oben links, C oben rechts, R rechts
        const pos = { L: [x0 + (x1 - x0) * 0.3, y0], C: [x0 + (x1 - x0) * 0.7, y0], R: [x1, (y0 + y1) / 2] };
        const iAmp = cabs(s.i) * v.R;       // 1 = voller Strom (Resonanz)
        // Draht
        ctx.strokeStyle = COLORS.dim; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y1); ctx.lineTo(x0, y1); ctx.closePath(); ctx.stroke();
        // Bauteile
        const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#000';
        const hi = (k) => (st.tap === k || (st.tap === 'LC' && (k === 'L' || k === 'C')));
        // Spule
        (() => {
          const [cx, cy] = pos.L; ctx.fillStyle = bg; ctx.fillRect(cx - 26, cy - 10, 52, 14);
          ctx.strokeStyle = hi('L') ? COLORS.violet : COLORS.fg; ctx.lineWidth = 2.2; ctx.beginPath();
          for (let k = 0; k < 4; k++) ctx.arc(cx - 19.5 + k * 13, cy, 6.5, Math.PI, 0);
          ctx.stroke();
        })();
        // Kondensator
        (() => {
          const [cx, cy] = pos.C; ctx.fillStyle = bg; ctx.fillRect(cx - 6, cy - 16, 12, 32);
          ctx.strokeStyle = hi('C') ? COLORS.cyan : COLORS.fg; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(cx - 5, cy - 15); ctx.lineTo(cx - 5, cy + 15); ctx.moveTo(cx + 5, cy - 15); ctx.lineTo(cx + 5, cy + 15); ctx.stroke();
        })();
        // Widerstand
        (() => {
          const [cx, cy] = pos.R; ctx.fillStyle = bg; ctx.fillRect(cx - 9, cy - 22, 18, 44);
          ctx.strokeStyle = hi('R') ? COLORS.amber : COLORS.fg; ctx.lineWidth = 2.2; ctx.strokeRect(cx - 8, cy - 21, 16, 42);
        })();
        // Quelle
        (() => {
          const cx = x0, cy = (y0 + y1) / 2; ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(cx, cy, 16, 0, 7); ctx.fill();
          ctx.strokeStyle = COLORS.fg; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 16, 0, 7); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(cx - 9, cy); ctx.quadraticCurveTo(cx - 4.5, cy - 9, cx, cy); ctx.quadraticCurveTo(cx + 4.5, cy + 9, cx + 9, cy); ctx.stroke();
          ctx.fillStyle = COLORS.dim; ctx.font = '12px ' + getComputedStyle(document.body).fontFamily; ctx.textAlign = 'right';
          ctx.fillText('û₀ = 1 V', cx - 22, cy + 4);
        })();
        // Spannungsbalken über den Bauteilen (|û| relativ zu û₀)
        ctx.font = '600 12px ' + getComputedStyle(document.body).fontFamily; ctx.textAlign = 'center';
        const bar = (x, y, mag, col, label, below) => {
          const maxW = 60, wv = Math.min(1, mag / 2) * maxW;
          const by = below ? y + 22 : y - 30;
          ctx.fillStyle = COLORS.line; ctx.fillRect(x - maxW / 2, by, maxW, 6);
          ctx.fillStyle = col; ctx.fillRect(x - maxW / 2, by, wv, 6);
          if (mag > 1.001) { ctx.fillStyle = COLORS.line; ctx.fillRect(x, by - 2, 1.5, 10); }
          ctx.fillStyle = col;
          ctx.fillText(`${label} = ${mag >= 10 ? mag.toFixed(0) : mag.toFixed(2)} V${mag > 2 ? ' ▸' : ''}`, x, below ? by + 20 : by - 5);
        };
        bar(pos.L[0], pos.L[1] + 34, cabs(s.uL), COLORS.violet, '|û_L|', true);
        bar(pos.C[0], pos.C[1] + 34, cabs(s.uC), COLORS.cyan, '|û_C|', true);
        ctx.save(); ctx.textAlign = 'left';
        const mR = cabs(s.uR);
        ctx.fillStyle = COLORS.amber; ctx.textAlign = 'right'; ctx.fillText(`|û_R| = ${mR.toFixed(2)} V`, x1 - 24, y1 - 12);
        ctx.restore();
        // Stromfluss: Punkte, die mit ihrer Amplitude hin- und herpendeln
        const path = makePath([
          { x1: x0, y1: y1, x2: x0, y2: y0 }, { x1: x0, y1: y0, x2: x1, y2: y0 },
          { x1: x1, y1: y0, x2: x1, y2: y1 }, { x1: x1, y1: y1, x2: x0, y2: y1 },
        ]);
        // --- Wer sperrt? Netto-Blindwiderstand X = ωL − 1/(ωC) gegen R ---
        const XL = v.w * v.L, XC = 1 / (v.w * v.Cc), X = XL - XC;
        const block = Math.max(0, Math.min(1, 1 - iAmp));        // 0 = frei, 1 = gesperrt
        const who = Math.abs(X) < 1e-12 ? null : (X < 0 ? 'C' : 'L');
        const font = getComputedStyle(document.body).fontFamily;
        // rote Sperr-Aura um das sperrende Bauteil
        if (who && block > 0.15) {
          const [cx, cy] = pos[who];
          const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 46);
          g.addColorStop(0, COLORS.red); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.save(); ctx.globalAlpha = 0.55 * block; ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(cx, cy, 46, 0, 7); ctx.fill(); ctx.restore();
          ctx.save(); ctx.globalAlpha = Math.min(1, 0.3 + block);
          ctx.fillStyle = COLORS.red; ctx.font = '700 12px ' + font; ctx.textAlign = 'center';
          ctx.fillText(who === 'C' ? '⛔ C sperrt' : '⛔ L sperrt', cx, cy + 34);
          ctx.restore();
        }
        // Kondensator: Ladung auf den Platten (∝ û_C, schwingt mit)
        (() => {
          const [cx, cy] = pos.C;
          const q = cabs(s.uC) * Math.cos(st.phase + carg(s.uC));      // momentane Ladung (normiert)
          const n = Math.min(7, Math.round(Math.abs(q) * 4));
          ctx.font = '700 11px ' + font; ctx.textAlign = 'center';
          for (let k = 0; k < n; k++) {
            const yy = cy - 12 + (24 / Math.max(1, n - 1)) * k + (n === 1 ? 12 : 0);
            ctx.fillStyle = q > 0 ? COLORS.red : COLORS.cyan; ctx.fillText(q > 0 ? '+' : '–', cx - 12, yy + 4);
            ctx.fillStyle = q > 0 ? COLORS.cyan : COLORS.red; ctx.fillText(q > 0 ? '–' : '+', cx + 12, yy + 4);
          }
        })();
        // Spule: Magnetfeldringe (∝ Strom) — Feld kann sich nicht schnell ändern ⇒ Bremse
        (() => {
          const [cx, cy] = pos.L;
          const b = Math.min(1, iAmp) * Math.abs(Math.cos(st.phase + carg(s.i)));
          ctx.save(); ctx.strokeStyle = COLORS.violet; ctx.lineWidth = 1.3;
          for (let k = 1; k <= 3; k++) {
            ctx.globalAlpha = 0.6 * b / k;
            ctx.beginPath(); ctx.ellipse(cx, cy - 2, 26 + 9 * k, 9 + 6 * k, 0, 0, 7); ctx.stroke();
          }
          ctx.restore();
        })();
        // Elektronen: Auslenkung ∝ Ladungsverschiebung; Farbe und Tempo zeigen den Strom
        const N = 26, amp = 0.09 * Math.min(iAmp, 1.1);
        const disp = amp * Math.sin(st.phase + carg(s.i));
        const speed = Math.abs(Math.cos(st.phase + carg(s.i))) * Math.min(iAmp, 1);
        for (let k = 0; k < N; k++) {
          const p = path.at(k / N + disp);
          // Stau: in der Nähe des sperrenden Bauteils rücken die Elektronen zusammen
          let px = p.x, py = p.y;
          if (who && block > 0.15) {
            const [bx, by] = pos[who], d = Math.hypot(px - bx, py - by);
            if (d < 120) { const f = block * 0.7 * (1 - d / 120); px += (bx - px) * f; py += (by - py) * f; }
          }
          ctx.globalAlpha = 0.35 + 0.65 * Math.max(speed, 0.15);
          ctx.fillStyle = block > 0.6 ? COLORS.mute : COLORS.amber;
          ctx.beginPath(); ctx.arc(px, py, 3.4, 0, 7); ctx.fill();
        }
        ctx.globalAlpha = 1;
        // Klartext unten links
        ctx.font = '600 12px ' + font; ctx.textAlign = 'center';
        if (who && block > 0.5) {
          ctx.fillStyle = COLORS.red;
          ctx.fillText(who === 'C' ? 'Stau am Kondensator: C ist schnell voll' : 'Stau an der Spule: L bremst jeden Stromwechsel', xm, 18);
        } else if (block < 0.1) {
          ctx.fillStyle = COLORS.green;
          ctx.fillText('Freie Fahrt: L und C heben sich auf', xm, 18);
        }
        // Stromanzeige
        ctx.fillStyle = COLORS.amber; ctx.textAlign = 'center'; ctx.font = '600 12px ' + getComputedStyle(document.body).fontFamily;
        ctx.fillText(`|î| = ${sci(cabs(s.i), 'A')}  (${(iAmp * 100).toFixed(0)} % vom Maximum)`, xm, y1 + 30);
        // Ausgangsklammer
        ctx.strokeStyle = COLORS[OUT[st.tap].color]; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]);
        if (st.tap === 'R') { ctx.strokeRect(x1 - 20, pos.R[1] - 30, 40, 60); }
        else if (st.tap === 'L') { ctx.strokeRect(pos.L[0] - 32, y0 - 16, 64, 28); }
        else if (st.tap === 'C') { ctx.strokeRect(pos.C[0] - 18, y0 - 22, 36, 44); }
        else { ctx.strokeRect(pos.L[0] - 34, y0 - 22, pos.C[0] - pos.L[0] + 54, 44); }
        ctx.setLineDash([]);
      }

      // ---------- Zeigerdiagramm ----------
      function drawPhasors(v, s) {
        const { cv, ctx, h } = P2; const W = cssW(cv);
        ctx.clearRect(0, 0, W, h);
        // Kette û_R → û_L → û_C, Summe = û₀. Referenz: î reell → alles um −arg(î) drehen.
        const rot = C(Math.cos(-carg(s.i)), Math.sin(-carg(s.i)));
        const R_ = cmul(s.uR, rot), L_ = cmul(s.uL, rot), C_ = cmul(s.uC, rot), U0 = cmul(C(1, 0), rot);
        const pts = [C(0, 0), R_, cadd(R_, L_), cadd(cadd(R_, L_), C_)];
        let maxX = 1.05, maxY = 0.2;
        pts.forEach((p) => { maxX = Math.max(maxX, Math.abs(p.re)); maxY = Math.max(maxY, Math.abs(p.im)); });
        maxY = Math.max(maxY, Math.abs(U0.im));
        const ox = 46, oy = h / 2;
        const sc = Math.min((W - ox - 30) / maxX, (h / 2 - 24) / maxY);
        const P = (z) => [ox + z.re * sc, oy - z.im * sc];
        ctx.strokeStyle = COLORS.line; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(10, oy); ctx.lineTo(W - 10, oy); ctx.moveTo(ox, 8); ctx.lineTo(ox, h - 8); ctx.stroke();
        const arrow = (a, b, col, w, lab, side = 1, dx = 0) => {
          let [xa, ya] = P(a), [xb, yb] = P(b); xa += dx; xb += dx;
          if (Math.hypot(xb - xa, yb - ya) < 3) return;
          drawArrow(ctx, xa, ya, xb, yb, col, w);
          if (lab) {
            ctx.fillStyle = col; ctx.font = '600 12px ' + getComputedStyle(document.body).fontFamily;
            ctx.textAlign = side > 0 ? 'left' : 'right';
            ctx.fillText(lab, (xa + xb) / 2 + 8 * side, (ya + yb) / 2 + 4);
          }
        };
        // Strom-Richtung
        const iLen = Math.min(0.5, maxX * 0.4);
        arrow(C(0, 0), C(iLen, 0), COLORS.mute, 1.5);
        ctx.fillStyle = COLORS.mute; ctx.font = '11px ui-monospace, monospace'; ctx.textAlign = 'left'; ctx.fillText('î (Richtung)', ox + 4, oy + 16);
        arrow(pts[0], pts[1], COLORS.amber, 2.6, 'û_R', 1);
        arrow(pts[1], pts[2], COLORS.violet, 2.6, 'û_L', -1);
        arrow(pts[2], pts[3], COLORS.cyan, 2.6, 'û_C', 1, 12);
        arrow(C(0, 0), U0, COLORS.green, 3, 'û₀', -1);
        // Ausgang hervorheben
        const outV = cmul(OUT[st.tap].pick(s), rot);
        const start = st.tap === 'R' ? pts[0] : st.tap === 'L' ? pts[1] : st.tap === 'C' ? pts[2] : pts[1];
        const [xs, ys] = P(start), [xe, ye] = P(cadd(start, outV));
        ctx.save(); ctx.strokeStyle = COLORS.fg; ctx.globalAlpha = 0.35; ctx.lineWidth = 9; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(xs, ys); ctx.lineTo(xe, ye); ctx.stroke(); ctx.restore();
        ctx.fillStyle = COLORS.dim; ctx.font = '11px ui-monospace, monospace'; ctx.textAlign = 'right';
        ctx.fillText('hell = Ausgang · û_C leicht versetzt', W - 10, h - 10);
      }

      // ---------- Bode ----------
      function drawBode(v, s) {
        const { cv, ctx, h } = P3; const W = cssW(cv);
        ctx.clearRect(0, 0, W, h);
        const pad = { l: 46, r: 12, t: 10 };
        const hM = 150, hP = 60, gap = 26;
        const xw = (lw) => pad.l + (lw - 3) / 4 * (W - pad.l - pad.r);
        const yM = (lh) => pad.t + (2 - lh) / 5 * hM;           // log10|H| ∈ [−3, 2]
        const yP = (ph) => pad.t + hM + gap + (180 - ph) / 360 * hP;
        ctx.font = '10px ui-monospace, monospace'; ctx.fillStyle = COLORS.mute;
        ctx.strokeStyle = COLORS.line; ctx.lineWidth = 1;
        for (let e = 3; e <= 7; e++) { const x = xw(e); ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, yP(-180)); ctx.stroke(); ctx.textAlign = 'center'; ctx.fillText(pow10(e), x, yP(-180) + 13); }
        for (let e = -3; e <= 2; e++) { const y = yM(e); ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke(); ctx.textAlign = 'right'; ctx.fillText(pow10(e), pad.l - 4, y + 3); }
        [180, 90, 0, -90, -180].forEach((p) => { const y = yP(p); ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke(); ctx.textAlign = 'right'; ctx.fillText(p + '°', pad.l - 4, y + 3); });
        // |H| = 1 hervorheben
        ctx.strokeStyle = COLORS.mute; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(pad.l, yM(0)); ctx.lineTo(W - pad.r, yM(0)); ctx.stroke(); ctx.setLineDash([]);
        // ω₀-Linie
        const w0 = 1 / Math.sqrt(v.L * v.Cc), lw0 = Math.log10(w0);
        ctx.strokeStyle = COLORS.dim; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(xw(lw0), pad.t); ctx.lineTo(xw(lw0), yP(-180)); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = COLORS.dim; ctx.textAlign = 'left'; ctx.fillText('ω₀', xw(lw0) + 3, pad.t + 10);
        // Kurven
        const col = COLORS[OUT[st.tap].color];
        const clipM = (y) => Math.max(pad.t, Math.min(pad.t + hM, y));
        ctx.save(); ctx.beginPath(); ctx.rect(pad.l, pad.t, W - pad.l - pad.r, hM); ctx.clip();
        ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.beginPath();
        let prevPh = null;
        for (let k = 0; k <= 400; k++) {
          const lw = 3 + 4 * k / 400, s2 = solve(v.R, v.L, v.Cc, 10 ** lw), H = OUT[st.tap].pick(s2);
          const y = yM(Math.log10(Math.max(cabs(H), 1e-9)));
          k ? ctx.lineTo(xw(lw), y) : ctx.moveTo(xw(lw), y);
        }
        ctx.stroke(); ctx.restore();
        ctx.lineWidth = 1.8; ctx.beginPath();
        for (let k = 0; k <= 400; k++) {
          const lw = 3 + 4 * k / 400, s2 = solve(v.R, v.L, v.Cc, 10 ** lw), H = OUT[st.tap].pick(s2);
          const ph = carg(H) * 180 / Math.PI, y = yP(ph);
          if (k === 0 || (prevPh !== null && Math.abs(ph - prevPh) > 120)) ctx.moveTo(xw(lw), y); else ctx.lineTo(xw(lw), y);
          prevPh = ph;
        }
        ctx.stroke();
        // Marker
        const H = OUT[st.tap].pick(s), lw = Math.log10(v.w);
        ctx.fillStyle = COLORS.fg;
        ctx.beginPath(); ctx.arc(xw(lw), clipM(yM(Math.log10(Math.max(cabs(H), 1e-6)))), 5, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(xw(lw), yP(carg(H) * 180 / Math.PI), 4, 0, 7); ctx.fill();
        ctx.fillStyle = COLORS.dim; ctx.textAlign = 'right'; ctx.fillText('ω [rad/s] →', W - pad.r, pad.t + hM + 16);
      }

      // ---------- Zeitsignal ----------
      function drawTime(v, s) {
        const { cv, ctx, h } = P4; const W = cssW(cv);
        ctx.clearRect(0, 0, W, h);
        const H = OUT[st.tap].pick(s), A = cabs(H), ph = carg(H);
        const amp = Math.max(1, A);
        const l = 12, r = W - 12, t = 14, b = h - 26, ym = (t + b) / 2, sy = (b - t) / 2 / amp;
        ctx.strokeStyle = COLORS.line; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(l, ym); ctx.lineTo(r, ym); ctx.stroke();
        for (let k = 0; k <= 2; k++) { const x = l + (r - l) * k / 2; ctx.beginPath(); ctx.moveTo(x, t); ctx.lineTo(x, b); ctx.stroke(); }
        const curve = (fn, col, wd) => {
          ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.beginPath();
          for (let k = 0; k <= 300; k++) { const th = 4 * Math.PI * k / 300, x = l + (r - l) * k / 300, y = ym - fn(th) * sy; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
          ctx.stroke();
        };
        curve((th) => A * Math.cos(th - st.phase + ph), COLORS[OUT[st.tap].color], 2.8);
        ctx.setLineDash([6, 4]); curve((th) => Math.cos(th - st.phase), COLORS.green, 2); ctx.setLineDash([]);
        ctx.fillStyle = COLORS.mute; ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'center';
        ctx.fillText('0', l, h - 10); ctx.fillText('T', (l + r) / 2, h - 10); ctx.fillText('2T', r - 6, h - 10);
        ctx.textAlign = 'left'; ctx.font = '600 12px ' + getComputedStyle(document.body).fontFamily;
        ctx.fillStyle = COLORS.green; ctx.fillText('u₀(t)', l + 4, t + 10);
        ctx.fillStyle = COLORS[OUT[st.tap].color]; ctx.fillText('u₂(t) = ' + OUT[st.tap].tap.replace(/û/g, 'u'), l + 56, t + 10);
        if (A > 1.02) { ctx.fillStyle = COLORS.dim; ctx.textAlign = 'right'; ctx.font = '11px ui-monospace, monospace'; ctx.fillText(`Ausgang ${A.toFixed(1)}× grösser als Eingang!`, r, t + 10); }
      }

      // ---------- Erklärtext ----------
      function updateText(v, s) {
        const w0 = 1 / Math.sqrt(v.L * v.Cc), Q = Math.sqrt(v.L / v.Cc) / v.R, x = v.w / w0;
        const H = OUT[st.tap].pick(s), A = cabs(H), ph = carg(H) * 180 / Math.PI;
        document.getElementById('rz-w0').textContent = wfmt(w0);
        document.getElementById('rz-q').textContent = Q >= 10 ? Q.toFixed(0) : Q.toFixed(2);
        document.getElementById('rz-b').textContent = wfmt(w0 / Q);
        document.getElementById('rz-h').textContent = A >= 0.01 ? A.toFixed(A >= 10 ? 1 : 3) : A.toExponential(1);
        document.getElementById('rz-phi').textContent = ph.toFixed(0) + '°';
        const XL = v.w * v.L, XC = 1 / (v.w * v.Cc);
        let t;
        if (Math.abs(Math.log10(x)) < 0.02) {
          t = `<b>Resonanz (ω ≈ ω₀):</b> ωL = 1/(ωC) = ${sci(XL, 'Ω')}. û_L und û_C sind gleich lang und zeigen genau entgegengesetzt — sie heben sich auf. Die Quelle „sieht“ nur noch R, also î = û₀/R und <b>û_R = û₀ (H = R/R = 1)</b>. Einzeln tragen L und C aber das Q-fache: |û_L| = |û_C| ≈ ${Q >= 10 ? Q.toFixed(0) : Q.toFixed(2)} V.`;
        } else if (x < 1) {
          t = `<b>Unter ω₀:</b> Der Kondensator dominiert (1/(ωC) = ${sci(XC, 'Ω')} > ωL = ${sci(XL, 'Ω')}). Er sperrt — je tiefer die Frequenz, desto weniger Strom. Die meiste Spannung fällt an <b>C</b> ab, der Strom eilt der Quelle voraus (kapazitiv).`;
        } else {
          t = `<b>Über ω₀:</b> Die Spule dominiert (ωL = ${sci(XL, 'Ω')} > 1/(ωC) = ${sci(XC, 'Ω')}). Sie sperrt — je höher die Frequenz, desto weniger Strom. Die meiste Spannung fällt an <b>L</b> ab, der Strom hinkt der Quelle hinterher (induktiv).`;
        }
        const tapNote = {
          R: 'Abgriff an R ⇒ û_R ∝ Strom ⇒ <b>Bandpass</b>: nur in der Nähe von ω₀ kommt etwas durch.',
          C: 'Abgriff an C ⇒ bei tiefen ω liegt fast alles an C ⇒ <b>Tiefpass</b>. Bei grossem Q: Überhöhung bei ω₀ (Q > 1/√2).',
          L: 'Abgriff an L ⇒ bei hohen ω liegt fast alles an L ⇒ <b>Hochpass</b>. Bei grossem Q: Überhöhung bei ω₀ (Q > 1/√2).',
          LC: 'Abgriff an L + C ⇒ bei ω₀ heben sich û_L und û_C auf ⇒ Ausgang = 0 ⇒ <b>Bandstop</b> (wie Serie 12, A1).',
        }[st.tap];
        msg.innerHTML = t + '<br><span style="color:var(--fg-dim)">' + tapNote + '</span>';
      }

      function frame(now) {
        if (!alive()) return;
        const dt = Math.min(0.05, (now - st.last) / 1000); st.last = now;
        st.phase += dt * 2 * Math.PI * 0.6;
        if (st.sweeping) {
          let lw = +sW.input.value + dt * 0.45;
          if (lw >= 7) { lw = 7; st.sweeping = false; btnSweep.textContent = '▶ Durchfahren'; }
          st._auto = true; setSlider(sW, lw); st._auto = false;
        }
        const v = val(), s = solve(v.R, v.L, v.Cc, v.w);
        drawCircuit(v, s); drawPhasors(v, s); drawBode(v, s); drawTime(v, s); updateText(v, s);
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);

      container.appendChild(el('div', { class: 'callout info' }, [
        el('span', { class: 'callout-label' }, 'Was du ausprobieren solltest'),
        el('ul', {}, [
          el('li', {}, [el('strong', {}, '▶ Durchfahren mit Abgriff û_R: '), 'links stockt der Strom (C sperrt), rechts stockt er wieder (L sperrt), nur in der Mitte fliesst er voll. Das ist der Bandpass.']),
          el('li', {}, [el('strong', {}, '⦿ ω = ω₀ drücken: '), 'im Zeigerdiagramm sind û_L (nach oben) und û_C (nach unten) gleich lang. Sie heben sich auf, û_R = û₀. Darum ist H(ω₀) = R/R = 1.']),
          el('li', {}, [el('strong', {}, 'R grösser und kleiner machen: '), 'ω₀ bleibt gleich, aber der Peak wird breit bzw. spitz. Das ist die Güte Q = (1/R)·√(L/C).']),
          el('li', {}, [el('strong', {}, 'Abgriff wechseln: '), 'gleiche Schaltung, gleiche Werte — aber ein ganz anderer Filter. Mit kleinem R schiessen û_C und û_L bei ω₀ über 1 hinaus: das ist die Überhöhung bei Q > 1/√2 aus der Vorlesung.']),
        ]),
      ]));

      // ===================== 2 · Signal-Mischer =====================
      container.appendChild(el('h2', {}, [el('span', { class: 'h2-num' }, '2 ·'), 'Signal-Mischer: Welcher Filter für welche Situation?']));
      container.appendChild(el('p', {}, ['Ein Signal besteht hier aus drei Tönen: tief, mittel, hoch (Frequenzen 1 : 4 : 16). Wähle eine Situation (aus Prüfung ', el('strong', {}, 'FS 2024, Aufgabe 4'), '), überleg dir, welcher Filter passt, und probier es aus. Mit 🔊 kannst du es auch hören.']));

      const mp = el('div', { class: 'sim-panel' });
      container.appendChild(mp);
      const SCEN = [
        { id: 'ekg', title: 'EKG', text: 'Herzsignal (10–200 Hz) — aber das 50-Hz-Brummen vom Stromnetz stört.', names: ['Herzsignal tief', '50-Hz-Brummen', 'Herzsignal hoch'], want: [1, 0, 1], answer: 'LC',
          why: 'Das Störsignal liegt MITTEN im Nutzsignal. Nur ein Bandstop nimmt genau eine Frequenz heraus und lässt beide Seiten durch.' },
        { id: 'sprache', title: 'Sprachkanal', text: 'Nur 20–3500 Hz übertragen, der Kanal hat begrenzte Bandbreite.', names: ['unter 20 Hz', 'Sprache', 'über 3.5 kHz'], want: [0, 1, 0], answer: 'R',
          why: 'Nur ein Band in der Mitte soll durch, oben und unten wird abgeschnitten → Bandpass.' },
        { id: 'drohne', title: 'Drohne', text: 'Der Bewegungssensor liefert hochfrequentes Rauschen, das den Regler stört.', names: ['langsame Bewegung', 'schnelle Bewegung', 'Sensorrauschen'], want: [1, 1, 0], answer: 'C',
          why: 'Nur das Hohe muss weg, alles Tiefe ist Nutzsignal → Tiefpass.' },
        { id: 'club', title: 'Clubaufnahme', text: 'Der dröhnende Bass überdeckt die Sprachnachricht.', names: ['Bass', 'Stimme', 'Stimme (Obertöne)'], want: [0, 1, 1], answer: 'L',
          why: 'Nur das Tiefe muss weg → Hochpass.' },
        { id: 'frei', title: 'Frei spielen', text: 'Keine Vorgabe — schau einfach, was jeder Filter mit den drei Tönen macht.', names: ['tief', 'mittel', 'hoch'], want: null },
      ];
      // Filter-Parameter normiert auf den mittleren Ton (x = ω/ω_mitte, Töne bei 1/4, 1, 4)
      const FILT = {
        none: { name: 'kein Filter' },
        C: { name: 'Tiefpass', w0: 2, Q: 0.707 },
        L: { name: 'Hochpass', w0: 0.5, Q: 0.707 },
        R: { name: 'Bandpass', w0: 1, Q: 4 },
        LC: { name: 'Bandstop', w0: 1, Q: 1 },
      };
      const XS = [0.25, 1, 4];
      const HZ = [150, 600, 2400];
      const ms = { scen: SCEN[0], filt: 'none', checked: false, audio: null, listen: 'out' };
      const gain = (k) => (ms.filt === 'none' ? 1 : Hnorm(ms.filt, XS[k] / FILT[ms.filt].w0, FILT[ms.filt].Q));

      const scBox = el('div', { class: 'rz-scen' });
      mp.appendChild(scBox);
      const fbar = el('div', { class: 'sim-toolbar' });
      const ftype = el('div', { class: 'rz-ftype' });
      fbar.appendChild(ftype);
      const aud = el('div', { class: 'rz-audio' });
      const btnSnd = el('button', { class: 'btn', type: 'button' }, '🔇 Ton aus');
      const btnIn = el('button', { class: 'btn', type: 'button' }, 'Eingang hören');
      const btnOut = el('button', { class: 'btn active', type: 'button' }, 'Ausgang hören');
      [btnSnd, btnIn, btnOut].forEach((b) => aud.appendChild(b));
      fbar.appendChild(aud);
      mp.appendChild(fbar);
      const mwrap = el('div', { class: 'sim-canvas-wrap' });
      const mcv = el('canvas'); mwrap.appendChild(mcv); mp.appendChild(mwrap);
      const mctx = setupCanvas(mcv, 300);
      const verdict = el('div', { class: 'rz-verdict info' });
      mp.appendChild(verdict);

      function renderScen() {
        scBox.innerHTML = '';
        SCEN.forEach((s) => {
          const b = el('button', { type: 'button', class: 'rz-sc' + (ms.scen === s ? ' active' : '') }, [el('b', {}, s.title), el('span', {}, s.text)]);
          b.addEventListener('click', () => { ms.scen = s; ms.filt = 'none'; renderScen(); renderF(); });
          scBox.appendChild(b);
        });
      }
      function renderF() {
        ftype.innerHTML = '';
        ftype.appendChild(el('span', { class: 'note', style: 'margin:0 4px 0 0' }, 'Filter:'));
        Object.entries(FILT).forEach(([k, f]) => {
          const b = el('button', { type: 'button', class: 'btn' + (ms.filt === k ? ' active' : '') }, f.name + (k !== 'none' ? ` (${OUT[k].tap})` : ''));
          b.addEventListener('click', () => { ms.filt = k; renderF(); });
          ftype.appendChild(b);
        });
        updateVerdict(); updateAudio();
      }
      function updateVerdict() {
        const s = ms.scen;
        const g = [0, 1, 2].map(gain);
        if (!s.want) {
          verdict.className = 'rz-verdict info';
          verdict.innerHTML = ms.filt === 'none' ? 'Wähle einen Filter.' : `<b>${FILT[ms.filt].name}</b>: tief ${(g[0] * 100).toFixed(0)} %, mittel ${(g[1] * 100).toFixed(0)} %, hoch ${(g[2] * 100).toFixed(0)} % kommen durch.`;
          return;
        }
        if (ms.filt === 'none') { verdict.className = 'rz-verdict info'; verdict.innerHTML = `Grün = Nutzsignal (soll bleiben), Rot = Störung (soll weg). <b>Welcher Filter passt?</b>`; return; }
        const ok = s.want.every((w, k) => (w ? g[k] > 0.6 : g[k] < 0.3));
        verdict.className = 'rz-verdict ' + (ok ? 'ok' : 'bad');
        verdict.innerHTML = ok
          ? `✓ <b>Richtig — ${FILT[ms.filt].name}.</b> ${s.why}`
          : `✗ <b>${FILT[ms.filt].name} passt nicht.</b> ` + s.want.map((w, k) => (w && g[k] <= 0.6 ? `„${s.names[k]}“ wird mit weggefiltert. ` : !w && g[k] >= 0.3 ? `„${s.names[k]}“ kommt noch durch. ` : '')).join('');
      }

      // ---------- Audio (Web Audio, standardmässig aus) ----------
      function startAudio() {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) { verdict.innerHTML = 'Dein Browser unterstützt kein Web Audio.'; return; }
        const ac = new Ctx(), master = ac.createGain();
        master.gain.value = 0.12; master.connect(ac.destination);
        const gs = HZ.map((f) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.value = 0; o.connect(g).connect(master); o.start(); return g; });
        ms.audio = { ac, gs };
        updateAudio();
      }
      function stopAudio() { if (ms.audio) { ms.audio.ac.close(); ms.audio = null; } }
      function updateAudio() {
        if (!ms.audio) return;
        // Lautheitsausgleich: hohe Töne werden lauter wahrgenommen
        const loud = [1, 0.6, 0.35];
        ms.audio.gs.forEach((g, k) => g.gain.setTargetAtTime(loud[k] * (ms.listen === 'in' ? 1 : Math.min(gain(k), 1.5)), ms.audio.ac.currentTime, 0.04));
      }
      btnSnd.addEventListener('click', () => {
        if (ms.audio) { stopAudio(); btnSnd.textContent = '🔇 Ton aus'; btnSnd.classList.remove('active'); }
        else { startAudio(); btnSnd.textContent = '🔊 Ton an'; btnSnd.classList.add('active'); }
      });
      btnIn.addEventListener('click', () => { ms.listen = 'in'; btnIn.classList.add('active'); btnOut.classList.remove('active'); updateAudio(); });
      btnOut.addEventListener('click', () => { ms.listen = 'out'; btnOut.classList.add('active'); btnIn.classList.remove('active'); updateAudio(); });
      window.addEventListener('hashchange', stopAudio, { once: true });

      function drawMixer() {
        if (!alive()) { stopAudio(); return; }
        const W = cssW(mcv), Hh = 300;
        const ctx = mctx; ctx.clearRect(0, 0, W, Hh);
        const s = ms.scen, g = [0, 1, 2].map(gain);
        const colFor = (k) => (!s.want ? [COLORS.mute, COLORS.amber, COLORS.violet][k] : s.want[k] ? COLORS.green : COLORS.red);
        // links: Balken
        const bw = Math.min(260, W * 0.36), bx = 14, by = 30, bh = Hh - 70;
        ctx.font = '600 12px ' + getComputedStyle(document.body).fontFamily;
        ctx.fillStyle = COLORS.dim; ctx.textAlign = 'left'; ctx.fillText('Anteil am Ausgang', bx, 18);
        for (let k = 0; k < 3; k++) {
          const y = by + k * (bh / 3) + 10, w = bw - 10;
          ctx.strokeStyle = COLORS.line; ctx.lineWidth = 1; ctx.strokeRect(bx, y + 18, w, 16);
          ctx.fillStyle = colFor(k); ctx.globalAlpha = 0.85; ctx.fillRect(bx, y + 18, w * Math.min(g[k], 1), 16); ctx.globalAlpha = 1;
          ctx.fillStyle = COLORS.fg; ctx.fillText(`${['tief', 'mittel', 'hoch'][k]}: ${s.names[k]}`, bx, y + 12);
          ctx.fillStyle = COLORS.dim; ctx.textAlign = 'right'; ctx.fillText((g[k] * 100).toFixed(0) + ' %', bx + w, y + 12); ctx.textAlign = 'left';
        }
        // rechts: Zeitsignale
        const l = bx + bw + 24, r = W - 14;
        const rows = [{ lab: 'Eingang', f: (k) => 1 }, { lab: 'Ausgang', f: (k) => g[k] }];
        const amps = [0.45, 0.35, 0.25];
        rows.forEach((row, ri) => {
          const t = 26 + ri * (Hh - 30) / 2, hb = (Hh - 30) / 2 - 22, ym = t + hb / 2;
          ctx.fillStyle = COLORS.dim; ctx.textAlign = 'left'; ctx.fillText(row.lab, l, t - 6);
          ctx.strokeStyle = COLORS.line; ctx.beginPath(); ctx.moveTo(l, ym); ctx.lineTo(r, ym); ctx.stroke();
          ctx.strokeStyle = ri ? COLORS.cyan : COLORS.fg; ctx.lineWidth = 1.6; ctx.beginPath();
          for (let p = 0; p <= 600; p++) {
            const th = 2 * Math.PI * 2 * p / 600;
            const y = [0, 1, 2].reduce((acc, k) => acc + amps[k] * row.f(k) * Math.sin(th * [1, 4, 16][k] + st.phase * 0.15 * [1, 4, 16][k]), 0);
            const x = l + (r - l) * p / 600, yy = ym - y * hb / 2.1;
            p ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy);
          }
          ctx.stroke();
        });
        requestAnimationFrame(drawMixer);
      }
      renderScen(); renderF();
      requestAnimationFrame(drawMixer);

      container.appendChild(el('p', { class: 'note' }, 'Die Töne liegen bei 150, 600 und 2400 Hz. Tief- und Hochpass sind mit Q = 1/√2 eingestellt (keine Überhöhung), der Bandpass mit Q = 4, der Bandstop mit Q = 1. Alle vier Filter sind dieselbe Serien-RLC-Schaltung wie oben — nur der Abgriff ist anders.'));

      // ===================== 3 · Theorie =====================
      container.appendChild(el('h2', {}, [el('span', { class: 'h2-num' }, '3 ·'), 'Eine Schaltung, vier Filter']));
      container.appendChild(el('div', { class: 'table-wrap' }, [
        el('table', {}, [
          el('thead', {}, el('tr', {}, ['Abgriff', 'Filter', 'ω → 0', 'ω → ∞', 'bei ω₀'].map((h) => el('th', {}, h)))),
          el('tbody', {}, [
            ['û_R', 'Bandpass', '0 (C sperrt)', '0 (L sperrt)', '1 (R/R)'],
            ['û_C', 'Tiefpass', '1', '0', 'Q (Überhöhung, falls Q > 1/√2)'],
            ['û_L', 'Hochpass', '0', '1', 'Q (Überhöhung, falls Q > 1/√2)'],
            ['û_L + û_C', 'Bandstop', '1', '1', '0 (û_L und û_C heben sich auf)'],
          ].map((r) => el('tr', {}, r.map((c, i) => el('td', {}, i < 2 ? [el('strong', {}, c)] : c))))),
        ]),
      ]));
      const dg = el('div', { class: 'def-grid' });
      dg.appendChild(el('div', { class: 'def-card' }, [
        el('h4', {}, 'Warum bei ω₀ genau R/R?'),
        el('p', {}, 'Bei ω₀ ist ωL = 1/(ωC): Die Imaginärteile von L und C heben sich auf. Übrig bleibt nur R.'),
        formulaBlock(['H = \\frac{R}{R + j\\left(\\omega L - \\frac{1}{\\omega C}\\right)}', '\\omega_0 L = \\frac{1}{\\omega_0 C} \\;\\Rightarrow\\; H(\\omega_0) = \\frac{R}{R} = 1']),
      ]));
      dg.appendChild(el('div', { class: 'def-card' }, [
        el('h4', {}, 'Kenngrössen'),
        el('p', {}, 'ω₀ legt fest, WO der Filter wirkt. Q legt fest, WIE SCHARF.'),
        formulaBlock(['\\omega_0 = \\frac{1}{\\sqrt{LC}}', 'Q = \\frac{1}{R}\\sqrt{\\frac{L}{C}}, \\qquad B = \\frac{\\omega_0}{Q}']),
      ]));
      container.appendChild(dg);

      container.appendChild(el('div', { class: 'callout bad' }, [
        el('span', { class: 'callout-label' }, 'Prüfungsfallen'),
        el('ul', {}, [
          el('li', {}, ['Filtertyp immer zuerst mit ', el('strong', {}, 'ω → 0 und ω → ∞'), ' bestimmen: C wird zum Unterbruch bzw. Kurzschluss, L umgekehrt. Damit fallen in Auswahlaufgaben (wie Summer 21) meistens schon zwei von vier Plots weg.']),
          el('li', {}, ['Danach den Peak prüfen: ', el('strong', {}, 'Wo liegt ω₀ = 1/√(LC)'), ' und wie hoch ist |H| dort? Beim Bandpass an R ist es immer genau 1 — unabhängig von R.']),
          el('li', {}, ['Das Kriterium ', el('strong', {}, 'Q > 1/√2'), ' (Resonanzüberhöhung) gilt für die Spannungen an L und C, nicht für û_R. û_R hat immer einen Peak bei ω₀.']),
          el('li', {}, ['Bei ω₀ ist der Strom maximal, aber an L und C können ', el('strong', {}, 'Q-mal grössere Spannungen'), ' als û₀ liegen — sie sind nur gegenphasig und heben sich in der Masche auf.']),
        ]),
      ]));
    },
  });
})();
