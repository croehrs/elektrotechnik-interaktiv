// Dotierung, Ladungsträger und Fermi-Niveau (Woche 13, Übung 13 Aufgaben 2 und 3)
// Rechner: N_A, N_D, T → N_L, N_V, n_i, n, p, E_F, Leitfähigkeit κ — mit Prüfung der Annahmen.
// Zweiter Teil: Fermi-Dirac vs. Boltzmann und die 3-k_BT-Regel.
// Silizium-Werte wie in Übung 13: m_e* = 1.08 m0, m_h* = 0.81 m0, μ_n = 1400, μ_p = 500 cm²/Vs, E_G = 1.12 eV.

(function () {
  const KB = 1.380649e-23, H = 6.62607015e-34, Q = 1.602176634e-19, M0 = 9.11e-31;
  const SI = { EG: 1.12, me: 1.08, mh: 0.81, mun: 1400, mup: 500 };

  const Neff = (m, T) => 2 * Math.pow(2 * Math.PI * m * M0 * KB * T / (H * H), 1.5) / 1e6; // cm⁻³
  function solve(NA, ND, T) {
    const kT = KB * T / Q;                                   // eV
    const NL = Neff(SI.me, T), NV = Neff(SI.mh, T);
    const ni = Math.sqrt(NL * NV) * Math.exp(-SI.EG / (2 * kT));
    const net = ND - NA, half = net / 2, root = Math.sqrt(half * half + ni * ni);
    let n, p;
    if (net >= 0) { n = half + root; p = ni * ni / n; } else { p = -half + root; n = ni * ni / p; }
    const EFV = kT * Math.log(NV / p);                       // E_F − E_V  (Boltzmann)
    const ECF = kT * Math.log(NL / n);                       // E_C − E_F
    const EFi = SI.EG / 2 + (kT / 2) * Math.log(NV / NL);    // E_F,i − E_V
    const kappa = Q * (n * 1e6 * SI.mun * 1e-4 + p * 1e6 * SI.mup * 1e-4); // S/m
    return { kT, NL, NV, ni, n, p, EFV, ECF, EFi, kappa, net };
  }
  const kappaIntr = (T) => { const s = solve(0, 0, T); return s.kappa; };
  function equivT(kappa) {
    if (kappa <= kappaIntr(150)) return null;
    let a = 150, b = 3000;
    if (kappa >= kappaIntr(b)) return Infinity;
    for (let k = 0; k < 60; k++) { const m = (a + b) / 2; if (kappaIntr(m) < kappa) a = m; else b = m; }
    return (a + b) / 2;
  }

  // ---------- Formatierung ----------
  const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  function sci(v, d = 2) {
    if (!isFinite(v) || v === 0) return v === 0 ? '0' : '–';
    const e = Math.floor(Math.log10(Math.abs(v))), m = v / 10 ** e;
    const ms = m.toFixed(d);
    if (ms === (10).toFixed(d)) return sci(10 ** (e + 1), d);
    return (Math.abs(m - 1) < 0.005 ? '' : ms + '·') + '10' + String(e).split('').map((c) => SUP[c] || c).join('');
  }
  const fmtLogN = (v) => (v <= 9.0001 ? 'keine' : sci(10 ** v, 1) + ' cm⁻³');

  function injectCSS() {
    if (document.getElementById('dt-style')) return;
    document.head.appendChild(el('style', { id: 'dt-style' }, `
.dt-presets{display:flex;gap:6px;flex-wrap:wrap}
.dt-cap{font:600 11px var(--mono);color:var(--fg-mute);letter-spacing:.05em;margin:0 0 5px 2px}
.dt-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:4px}
@media (max-width:900px){.dt-grid{grid-template-columns:1fr}}
.dt-checks{display:grid;gap:6px;margin-top:12px}
.dt-check{padding:8px 12px;border-radius:8px;background:var(--bg);border:1px solid var(--line);font-size:13.3px;color:var(--fg-dim)}
.dt-check.ok{border-left:4px solid var(--ok)}.dt-check.bad{border-left:4px solid var(--bad)}.dt-check.info{border-left:4px solid var(--c2)}
.dt-check b{color:var(--fg)}
.dt-panel .rlabel{text-transform:none}
.dt-panel .readout{min-width:110px}
`));
  }

  window.PAGES = window.PAGES || [];
  window.PAGES.push({
    id: 'dotierung',
    category: 'Halbleiter',
    order: 9.1,
    num: '5.2',
    week: 'Woche 13',
    formelsammlung: 'Kap. 7 „Halbleiter", S. 17–18',
    navTitle: 'Dotierung & Fermi-Niveau',
    title: 'Dotierung: Ladungsträger, Fermi-Niveau und Leitfähigkeit',
    subtitle: 'Ein paar Fremdatome pro Million machen Silizium zehntausendmal leitfähiger. Stell die Dotierung ein und sieh, wo das Fermi-Niveau landet — und wann die einfachen Formeln nicht mehr gelten.',
    teaser: 'Rechner für n, p, n_i, E_F und κ wie in Übung 13 — mit Check der Annahmen und der 3-k_BT-Regel.',

    render(container) {
      injectCSS();

      container.appendChild(el('div', { class: 'callout warn' }, [
        el('span', { class: 'callout-label' }, 'Warum das verwirrt'),
        el('p', {}, ['Man rechnet mit Zahlen wie 10¹⁶ und 10⁴ cm⁻³ — und verliert schnell das Gefühl dafür. Dabei steckt alles in zwei Gleichungen: ', el('strong', {}, 'Ladungsneutralität'), ' (Plus = Minus) und ', el('strong', {}, 'Massenwirkungsgesetz'), ' (n · p = n_i²). Wenn eine Sorte Ladungsträger mehr wird, muss die andere weniger werden.']),
      ]));

      container.appendChild(formulaBlock([
        'n + n_A = p + n_D \\qquad n\\cdot p = n_i^2',
        'n_i^2 = N_L N_V\\, e^{-E_G/(k_BT)} \\qquad N_{L,V} = 2\\left(\\dfrac{2\\pi\\, m^*_{e,h}\\, k_BT}{h^2}\\right)^{3/2}',
        'E_F - E_V = k_BT\\,\\ln\\dfrac{N_V}{p} \\qquad \\kappa = e\\,(n\\,\\mu_n + p\\,\\mu_p)',
      ]));

      // ===================== 1 · Rechner =====================
      container.appendChild(el('h2', {}, [el('span', { class: 'h2-num' }, '1 ·'), 'Dotierungs-Rechner (Silizium)']));
      container.appendChild(el('p', {}, ['Werte wie in Übung 13. Der Rechner löst die quadratische Gleichung exakt und sagt dir, ob die Näherungen aus der Vorlesung noch gelten. Die ', el('strong', {}, 'grauen Streifen'), ' im Bänderdiagramm markieren 3 k_BT an den Bandkanten: Liegt E_F darin, ist die Boltzmann-Näherung falsch.']));

      const panel = el('div', { class: 'sim-panel dt-panel' });
      container.appendChild(panel);
      const tb = el('div', { class: 'sim-toolbar' });
      const pre = el('div', { class: 'dt-presets' });
      tb.appendChild(pre);
      panel.appendChild(tb);
      const PRE = [
        { label: 'Übung 13 (B 10¹⁶, As 10¹⁵)', NA: 16, ND: 15, T: 300 },
        { label: 'Eigenhalbleiter 300 K', NA: 9, ND: 9, T: 300 },
        { label: 'Eigenhalbleiter 630 K', NA: 9, ND: 9, T: 630 },
        { label: 'n-Typ (P 10¹⁷)', NA: 9, ND: 17, T: 300 },
        { label: 'sehr hoch dotiert', NA: 20, ND: 9, T: 300 },
      ];

      const grid = el('div', { class: 'dt-grid' });
      panel.appendChild(grid);
      const mk = (cap, h) => {
        const box = el('div'); box.appendChild(el('div', { class: 'dt-cap' }, cap));
        const wrap = el('div', { class: 'sim-canvas-wrap' }); const cv = el('canvas');
        wrap.appendChild(cv); box.appendChild(wrap); grid.appendChild(box);
        return { cv, ctx: setupCanvas(cv, h), h };
      };
      const PB = mk('Bänderdiagramm (Energie ↑)', 280);
      const PN = mk('Konzentrationen (logarithmisch, cm⁻³)', 280);

      panel.appendChild(el('div', { class: 'readout-row' }, [
        readout('N_L', 'dt-nl'), readout('N_V', 'dt-nv'), readout('n_i', 'dt-ni'),
        readout('n (Elektronen)', 'dt-n'), readout('p (Löcher)', 'dt-p'), readout('Typ', 'dt-typ'),
        readout('E_F − E_V', 'dt-ef'), readout('κ', 'dt-k'),
      ]));
      const cg = el('div', { class: 'controls-grid' });
      const sNA = slider({ id: 'dt-na', label: 'Akzeptoren n_A (Bor)', min: 9, max: 20.3, step: 0.1, value: 16, format: fmtLogN });
      const sND = slider({ id: 'dt-nd', label: 'Donatoren n_D (Arsen, Phosphor)', min: 9, max: 20.3, step: 0.1, value: 15, format: fmtLogN });
      const sT = slider({ id: 'dt-t', label: 'Temperatur T', min: 150, max: 800, step: 5, value: 300, unit: ' K' });
      [sNA, sND, sT].forEach((s) => cg.appendChild(s.row));
      panel.appendChild(cg);
      const checks = el('div', { class: 'dt-checks' });
      panel.appendChild(checks);

      const setS = (s, v) => { s.input.value = v; s.input.dispatchEvent(new Event('input')); };
      const presetBtns = PRE.map((p) => {
        const b = el('button', { class: 'btn', type: 'button' }, p.label);
        b.addEventListener('click', () => { setS(sNA, p.NA); setS(sND, p.ND); setS(sT, p.T); });
        pre.appendChild(b); return b;
      });

      const vals = () => {
        const a = +sNA.input.value, d = +sND.input.value;
        return { NA: a <= 9.0001 ? 0 : 10 ** a, ND: d <= 9.0001 ? 0 : 10 ** d, T: +sT.input.value };
      };

      function frame() {
        if (!PB.cv.isConnected) return;
        const v = vals(), s = solve(v.NA, v.ND, v.T);
        const isP = s.p > s.n;
        const EF = isP ? s.EFV : SI.EG - s.ECF;                 // E_F − E_V (aus der Majorität)
        presetBtns.forEach((b, i) => {
          const p = PRE[i];
          b.classList.toggle('active', Math.abs(+sNA.input.value - p.NA) < 0.05 && Math.abs(+sND.input.value - p.ND) < 0.05 && Math.abs(v.T - p.T) < 1);
        });

        document.getElementById('dt-nl').textContent = sci(s.NL) + ' cm⁻³';
        document.getElementById('dt-nv').textContent = sci(s.NV) + ' cm⁻³';
        document.getElementById('dt-ni').textContent = sci(s.ni) + ' cm⁻³';
        document.getElementById('dt-n').textContent = sci(s.n) + ' cm⁻³';
        document.getElementById('dt-p').textContent = sci(s.p) + ' cm⁻³';
        const ratio = Math.max(s.n, s.p) / Math.min(s.n, s.p);
        document.getElementById('dt-typ').textContent = ratio < 1.5 ? 'intrinsisch' : (isP ? 'p-Typ (Löcher)' : 'n-Typ (Elektronen)');
        document.getElementById('dt-ef').textContent = EF.toFixed(3) + ' eV';
        document.getElementById('dt-k').textContent = sci(s.kappa) + ' S/m';

        // ---- Annahmen prüfen ----
        const lines = [];
        const dist = Math.min(EF, SI.EG - EF);
        if (dist > 3 * s.kT) lines.push(['ok', `<b>Boltzmann-Näherung gilt:</b> E_F liegt ${(dist * 1000).toFixed(0)} meV von der nächsten Bandkante entfernt, also mehr als 3 k_BT = ${(3 * s.kT * 1000).toFixed(0)} meV.`]);
        else lines.push(['bad', `<b>Boltzmann-Näherung gilt nicht mehr:</b> E_F liegt nur ${(dist * 1000).toFixed(0)} meV von der Bandkante entfernt (< 3 k_BT = ${(3 * s.kT * 1000).toFixed(0)} meV). Der Halbleiter ist <b>entartet</b>, die Formel E_F − E_V = k_BT·ln(N_V/p) ist hier nur noch grob.`]);
        const absNet = Math.abs(s.net);
        if (absNet === 0) lines.push(['info', '<b>Keine Netto-Dotierung:</b> n = p = n_i — Eigenhalbleiter.']);
        else if (absNet > 100 * s.ni) lines.push(['ok', `<b>|n_D − n_A| ≫ n_i:</b> Die Majoritätsträger-Dichte ist einfach die Differenz der Dotierungen: ${isP ? 'p' : 'n'} ≈ ${sci(absNet)} cm⁻³. Die Minoritätsträger folgen aus n·p = n_i².`]);
        else if (absNet > s.ni / 10) lines.push(['bad', `<b>|n_D − n_A| ist nicht mehr ≫ n_i</b> (Verhältnis ${(absNet / s.ni).toFixed(1)}): Die einfache Näherung ist falsch, man muss die quadratische Gleichung lösen.`]);
        else lines.push(['info', `<b>n_i ≫ |n_D − n_A|:</b> Die thermisch erzeugten Ladungsträger überwiegen — der Kristall verhält sich praktisch wie ein Eigenhalbleiter.`]);
        if (v.NA > 0 && v.ND > 0) lines.push(['info', `<b>Kompensation:</b> Beide Dotierungen sind vorhanden. Ein Teil der Elektronen der Donatoren füllt Löcher der Akzeptoren auf — es zählt nur die Differenz.`]);
        const Te = equivT(s.kappa);
        const ki300 = kappaIntr(300);
        lines.push(['info', `<b>Leitfähigkeit:</b> κ = ${sci(s.kappa)} S/m — das ist ${sci(s.kappa / ki300, 1)}-mal so viel wie reines Si bei 300 K` + (Te === null ? '.' : (Te === Infinity ? ' und mehr, als reines Si überhaupt schmelzfrei erreicht.' : ` und so viel wie reines Si bei ≈ ${Te.toFixed(0)} K.`))]);
        checks.innerHTML = '';
        lines.forEach(([c, h]) => checks.appendChild(el('div', { class: 'dt-check ' + c, html: h })));

        drawBands(s, EF);
        drawConc(s, v);
        requestAnimationFrame(frame);
      }

      function drawBands(s, EF) {
        const { cv, ctx, h } = PB; const W = cssW(cv); ctx.clearRect(0, 0, W, h);
        const xL = 30, xR = W - 110, top = 34, bot = h - 34;
        const Y = (E) => bot - (E / SI.EG) * (bot - top);       // E relativ zu E_V
        const band3 = 3 * s.kT;
        ctx.fillStyle = COLORS.mute + '28';
        ctx.fillRect(xL, Y(SI.EG), xR - xL, Y(SI.EG - band3) - Y(SI.EG));
        ctx.fillRect(xL, Y(band3), xR - xL, Y(0) - Y(band3));
        ctx.fillStyle = COLORS.cyan + '22'; ctx.fillRect(xL, top - 24, xR - xL, Y(SI.EG) - top + 24);
        ctx.fillStyle = COLORS.amber + '22'; ctx.fillRect(xL, Y(0), xR - xL, bot + 24 - Y(0));
        const hl = (y, color, w = 2.5, dash) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.beginPath(); ctx.moveTo(xL, y); ctx.lineTo(xR, y); ctx.stroke(); ctx.setLineDash([]); };
        hl(Y(SI.EG), COLORS.fg); hl(Y(0), COLORS.fg);
        hl(Y(s.EFi), COLORS.mute, 1.4, [2, 4]);
        hl(Y(EF), COLORS.violet, 2.2, [8, 5]);
        ctx.font = '12px ui-monospace, monospace'; ctx.textAlign = 'left';
        ctx.fillStyle = COLORS.fg;
        ctx.fillText('W_L (E_c)', xR + 6, Y(SI.EG) + 4);
        ctx.fillText('W_V (E_v)', xR + 6, Y(0) + 4);
        ctx.fillStyle = COLORS.mute; ctx.fillText('E_F,i', xR + 6, Y(s.EFi) + (Math.abs(EF - s.EFi) < 0.06 ? 16 : 4));
        ctx.fillStyle = COLORS.violet; ctx.fillText('E_F', xR + 6, Y(EF) + (Math.abs(EF - s.EFi) < 0.06 ? -6 : 4));
        ctx.fillStyle = COLORS.cyan; ctx.font = '11px ui-monospace, monospace';
        ctx.fillText('Leitungsband', xL + 6, top - 8);
        ctx.fillStyle = COLORS.amber; ctx.fillText('Valenzband', xL + 6, bot + 18);
        // Pfeil E_F − E_V
        const ax = xL + (xR - xL) * 0.72;
        if (EF > 0.03) {
          drawArrow(ctx, ax, (Y(0) + Y(EF)) / 2, ax, Y(EF) + 1, COLORS.violet, 1.4);
          drawArrow(ctx, ax, (Y(0) + Y(EF)) / 2, ax, Y(0) - 1, COLORS.violet, 1.4);
        }
        ctx.fillStyle = COLORS.violet; ctx.textAlign = 'right';
        ctx.fillText('E_F − E_V = ' + EF.toFixed(3) + ' eV', ax - 6, (Y(0) + Y(EF)) / 2 + 4);
        ctx.fillStyle = COLORS.mute; ctx.textAlign = 'left';
        ctx.fillText('grau: 3 k_BT', xL + 6, Y(SI.EG) + 14);
      }

      function drawConc(s, v) {
        const { cv, ctx, h } = PN; const W = cssW(cv); ctx.clearRect(0, 0, W, h);
        const x0 = 46, y0 = 14, w = W - 60, hh = h - 54;
        const lmin = 0, lmax = 21;
        const Y = (l) => y0 + hh - (l - lmin) / (lmax - lmin) * hh;
        ctx.strokeStyle = COLORS.line; ctx.lineWidth = 1; ctx.font = '10px ui-monospace, monospace'; ctx.fillStyle = COLORS.mute;
        for (let l = 0; l <= 21; l += 3) {
          ctx.beginPath(); ctx.moveTo(x0, Y(l)); ctx.lineTo(x0 + w, Y(l)); ctx.stroke();
          ctx.textAlign = 'right'; ctx.fillText(sci(10 ** l, 0).replace('10⁰', '1'), x0 - 5, Y(l) + 3);
        }
        const bars = [
          ['n_A', v.NA, COLORS.amber, 0.45], ['n_D', v.ND, COLORS.cyan, 0.45],
          ['n_i', s.ni, COLORS.mute, 1], ['p', s.p, COLORS.amber, 1], ['n', s.n, COLORS.cyan, 1],
        ];
        const bw = w / bars.length;
        bars.forEach(([lab, val, col, alpha], i) => {
          const x = x0 + i * bw + bw * 0.2, ww = bw * 0.6;
          const l = val > 1 ? Math.log10(val) : 0;
          ctx.globalAlpha = alpha; ctx.fillStyle = col;
          ctx.fillRect(x, Y(l), ww, Y(0) - Y(l));
          ctx.globalAlpha = 1;
          ctx.fillStyle = COLORS.fg; ctx.textAlign = 'center'; ctx.font = 'bold 12px ui-monospace, monospace';
          ctx.fillText(lab, x + ww / 2, y0 + hh + 16);
          ctx.font = '10px ui-monospace, monospace'; ctx.fillStyle = COLORS.dim;
          ctx.fillText(val > 0 ? sci(val, 1) : '0', x + ww / 2, y0 + hh + 30);
        });
      }
      requestAnimationFrame(frame);

      container.appendChild(el('div', { class: 'callout info' }, [
        el('span', { class: 'callout-label' }, 'Was du sehen solltest'),
        el('ul', {}, [
          el('li', {}, ['Mit Dotierung wird die Majorität ', el('strong', {}, 'grösser'), ' und die Minorität ', el('strong', {}, 'kleiner'), ' als n_i — weil n·p = n_i² fest bleibt. Im Säulendiagramm liegen n und p immer symmetrisch um n_i.']),
          el('li', {}, ['p-Dotierung schiebt E_F nach ', el('strong', {}, 'unten'), ' zum Valenzband, n-Dotierung nach ', el('strong', {}, 'oben'), ' zum Leitungsband. Pro Faktor 10 Dotierung wandert E_F um k_BT·ln 10 ≈ 60 meV.']),
          el('li', {}, ['Höhere Temperatur → n_i steigt exponentiell. Irgendwann ist n_i grösser als die Dotierung, und der Kristall wird wieder intrinsisch (E_F geht zur Mitte).']),
        ]),
      ]));

      // ===================== 2 · Fermi-Dirac vs. Boltzmann =====================
      container.appendChild(el('h2', {}, [el('span', { class: 'h2-num' }, '2 ·'), 'Fermi-Dirac oder Boltzmann? (Übung 13, Aufgabe 2b)']));
      container.appendChild(el('p', {}, 'Die Fermi-Dirac-Verteilung sagt, mit welcher Wahrscheinlichkeit ein Zustand der Energie E besetzt ist. Weit oberhalb von E_F ist die «+1» im Nenner egal — dann darf man mit der einfacheren Boltzmann-Verteilung rechnen.'));
      container.appendChild(formulaBlock(['f_{FD}(E) = \\dfrac{1}{1 + e^{\\Delta E/(k_BT)}} \\qquad f_B(E) = e^{-\\Delta E/(k_BT)} \\qquad \\Delta E = E - E_F']));

      const fPanel = el('div', { class: 'sim-panel dt-panel' });
      container.appendChild(fPanel);
      const fw = el('div', { class: 'sim-canvas-wrap' }); const fcv = el('canvas'); fw.appendChild(fcv); fPanel.appendChild(fw);
      fPanel.appendChild(el('div', { class: 'legend' }, [
        legendItem(COLORS.violet, 'Fermi-Dirac f_FD', 'line'), legendItem(COLORS.amber, 'Boltzmann f_B', 'line'), legendItem(COLORS.red, 'relativer Fehler (rechte Achse)', 'line'),
      ]));
      fPanel.appendChild(el('div', { class: 'readout-row' }, [
        readout('ΔE / k_BT', 'fd-x'), readout('ΔE bei 300 K', 'fd-e'), readout('f_FD', 'fd-f'), readout('f_B', 'fd-b'), readout('relativer Fehler', 'fd-err'),
      ]));
      const fcg = el('div', { class: 'controls-grid' });
      const sX = slider({ id: 'fd-xs', label: 'Abstand ΔE / k_BT', min: -2, max: 8, step: 0.05, value: 3, format: (v) => v.toFixed(2) });
      fcg.appendChild(sX.row);
      fPanel.appendChild(fcg);
      const fctx = setupCanvas(fcv, 280);

      function fFrame() {
        if (!fcv.isConnected) return;
        const W = cssW(fcv), Hh = 280; fctx.clearRect(0, 0, W, Hh);
        const x0 = 46, y0 = 14, w = W - 100, hh = Hh - 46;
        const xmin = -2, xmax = 8;
        const X = (x) => x0 + (x - xmin) / (xmax - xmin) * w;
        const Y = (f) => y0 + hh - Math.min(1.25, Math.max(0, f)) / 1.25 * hh;
        const Ye = (e) => y0 + hh - Math.min(1, e) * hh;            // Fehler 0..100 %
        const ctx = fctx;
        ctx.strokeStyle = COLORS.line; ctx.lineWidth = 1; ctx.font = '10px ui-monospace, monospace'; ctx.fillStyle = COLORS.mute;
        for (let x = -2; x <= 8; x += 1) { ctx.beginPath(); ctx.moveTo(X(x), y0); ctx.lineTo(X(x), y0 + hh); ctx.stroke(); ctx.textAlign = 'center'; ctx.fillText(String(x), X(x), y0 + hh + 13); }
        for (let f = 0; f <= 1.25; f += 0.25) { ctx.beginPath(); ctx.moveTo(x0, Y(f)); ctx.lineTo(x0 + w, Y(f)); ctx.stroke(); ctx.textAlign = 'right'; ctx.fillText(f.toFixed(2), x0 - 5, Y(f) + 3); }
        ctx.fillStyle = COLORS.red; ctx.textAlign = 'left';
        for (let e = 0; e <= 1; e += 0.25) ctx.fillText((e * 100).toFixed(0) + ' %', x0 + w + 6, Ye(e) + 3);
        ctx.strokeRect(x0, y0, w, hh);
        ctx.fillStyle = COLORS.dim; ctx.textAlign = 'center'; ctx.fillText('ΔE / k_BT = (E − E_F) / k_BT', x0 + w / 2, Hh - 4);
        // 3 kT Markierung
        const x5 = Math.log(20);
        ctx.fillStyle = COLORS.green + '18'; ctx.fillRect(X(x5), y0, X(xmax) - X(x5), hh);
        ctx.strokeStyle = COLORS.green; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(X(x5), y0); ctx.lineTo(X(x5), y0 + hh); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = COLORS.green; ctx.textAlign = 'left'; ctx.fillText('ln 20 ≈ 3: Fehler < 5 %', X(x5) + 6, y0 + 14);
        const line = (fn, Yf, color) => {
          ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w, hh); ctx.clip();
          ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.beginPath();
          for (let k = 0; k <= 300; k++) { const x = xmin + k / 300 * (xmax - xmin); const yy = Yf(fn(x)); k ? ctx.lineTo(X(x), yy) : ctx.moveTo(X(x), yy); }
          ctx.stroke(); ctx.restore();
        };
        line((x) => Math.exp(-x), Y, COLORS.amber);
        line((x) => 1 / (1 + Math.exp(x)), Y, COLORS.violet);
        line((x) => Math.exp(-x), Ye, COLORS.red);
        const xv = +sX.input.value;
        const fd = 1 / (1 + Math.exp(xv)), fb = Math.exp(-xv), err = (fb - fd) / fd;
        ctx.strokeStyle = COLORS.fg; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(X(xv), y0); ctx.lineTo(X(xv), y0 + hh); ctx.stroke(); ctx.setLineDash([]);
        [[fd, COLORS.violet, Y], [fb, COLORS.amber, Y], [err, COLORS.red, Ye]].forEach(([f, c, Yf]) => {
          ctx.fillStyle = c; ctx.beginPath(); ctx.arc(X(xv), Yf(f), 4.5, 0, Math.PI * 2); ctx.fill();
        });
        document.getElementById('fd-x').textContent = xv.toFixed(2);
        document.getElementById('fd-e').textContent = (xv * KB * 300 / Q * 1000).toFixed(0) + ' meV';
        document.getElementById('fd-f').textContent = fd.toFixed(4);
        document.getElementById('fd-b').textContent = fb > 100 ? sci(fb) : fb.toFixed(4);
        document.getElementById('fd-err').textContent = err > 10 ? sci(err * 100, 1) + ' %' : (err * 100).toFixed(1) + ' %';
        requestAnimationFrame(fFrame);
      }
      requestAnimationFrame(fFrame);

      container.appendChild(exampleBox({
        given: [['Bedingung', 'relativer Fehler < 5 %'], ['Substitution', 'x = e^{ΔE/(k_BT)}'], ['T', '300 K → k_BT = 25.85 meV']],
        steps: [
          { text: 'Relativen Fehler aufschreiben und substituieren.', formula: '\\dfrac{f_B - f_{FD}}{f_{FD}} = \\dfrac{\\frac{1}{x} - \\frac{1}{1+x}}{\\frac{1}{1+x}} = \\dfrac{1+x}{x} - 1 = \\dfrac{1}{x} < 0.05' },
          { text: 'Nach ΔE auflösen.', formula: 'x > 20 \\;\\Rightarrow\\; \\dfrac{\\Delta E}{k_BT} > \\ln 20 \\approx 3' },
          { text: 'In meV umrechnen.', formula: '\\Delta E > 3 \\cdot 25.85\\,\\text{meV} \\approx 78\\,\\text{meV}' },
        ],
        result: { label: 'Ergebnis', value: 'ΔE > 3 k_BT ≈ 78 meV' },
      }));
      container.appendChild(el('p', { class: 'note' }, 'Genau diese Regel prüft der Rechner oben mit den grauen Streifen: Liegt E_F mehr als 3 k_BT von beiden Bandkanten weg, darf man mit Boltzmann rechnen (Übung 13, Aufgabe 3e).'));

      // ===================== 3 · Übung 13, Aufgabe 3 =====================
      container.appendChild(el('h2', {}, [el('span', { class: 'h2-num' }, '3 ·'), 'Durchgerechnet: Übung 13, Aufgabe 3']));
      container.appendChild(exampleBox({
        given: [['n_A (Bor)', '1·10¹⁶ cm⁻³'], ['n_D (Arsen)', '1·10¹⁵ cm⁻³'], ['n_i', '1·10¹⁰ cm⁻³'], ['T', '300 K'], ['μ_n, μ_p', '1400, 500 cm²/Vs']],
        steps: [
          { text: 'Ladungsneutralität mit der Näherung |n_D − n_A| ≫ n_i: Die Löcher sind die Differenz der Dotierungen.', formula: 'p \\approx n_A - n_D = 9\\cdot 10^{15}\\,\\text{cm}^{-3}' },
          { text: 'Minoritätsträger aus dem Massenwirkungsgesetz.', formula: 'n = \\dfrac{n_i^2}{p} = \\dfrac{10^{20}}{9\\cdot 10^{15}} \\approx 1.1\\cdot 10^{4}\\,\\text{cm}^{-3}' },
          'Mehr Akzeptoren als Donatoren → p-dotiert, Löcher sind die Majoritätsträger.',
          { text: 'Fermi-Niveau (Annahmen: vollständige Ionisation + Boltzmann), N_V = 1.8·10¹⁹ cm⁻³.', formula: 'E_F - E_V = k_BT\\,\\ln\\dfrac{N_V}{p} = 25.85\\,\\text{meV}\\cdot\\ln\\dfrac{1.8\\cdot10^{19}}{9\\cdot10^{15}} \\approx 0.197\\,\\text{eV}' },
          '0.197 eV > 3 k_BT = 78 meV → die Boltzmann-Näherung gilt.',
          { text: 'Leitfähigkeit: Der Löcher-Term dominiert.', formula: '\\kappa = e\\,(n\\mu_n + p\\mu_p) \\approx 1.6\\cdot10^{-19}\\cdot 9\\cdot10^{15}\\cdot 500 \\approx 0.72\\,(\\Omega\\,\\text{cm})^{-1} = 72\\,\\text{S/m}' },
        ],
        result: { label: 'Ergebnis', value: 'p = 9·10¹⁵, n = 1.1·10⁴ cm⁻³, E_F − E_V ≈ 0.2 eV, κ ≈ 72 S/m' },
      }));
      container.appendChild(el('p', { class: 'note' }, 'Zum Vergleich: Reines Silizium erreicht κ ≈ 70 S/m erst bei ≈ 630 K. Klick oben auf «Eigenhalbleiter 630 K» und vergleiche. (Der Rechner verwendet das aus N_L und N_V berechnete n_i ≈ 8.9·10⁹ cm⁻³, die Aufgabe rundet auf 10¹⁰ cm⁻³ — darum ist n dort leicht anders.)'));

      container.appendChild(el('div', { class: 'callout bad' }, [
        el('span', { class: 'callout-label' }, 'Prüfungsfallen'),
        el('ul', {}, [
          el('li', {}, ['Einheiten: N_L und N_V kommen in SI-Einheiten (m⁻³) heraus. Erst am Ende durch 10⁶ teilen, um auf cm⁻³ zu kommen. Mobilitäten in cm²/Vs passen nur zu Konzentrationen in cm⁻³.']),
          el('li', {}, ['Bei Kompensation (beide Dotierungen) zählt nur die ', el('strong', {}, 'Differenz'), ' |n_D − n_A|, nicht die grössere Zahl allein.']),
          el('li', {}, ['Die Minoritätsträger nicht vergessen: n ist nicht null, sondern n_i²/p — nur eben winzig.']),
          el('li', {}, ['Metall vs. Halbleiter: Bei Metallen sinkt die Leitfähigkeit mit der Temperatur (mehr Gitterschwingungen), bei Halbleitern steigt sie (mehr Ladungsträger).']),
        ]),
      ]));
    },
  });
})();
