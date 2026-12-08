// PN-Übergang im Bänderdiagramm (Woche 13)
// Ein Spannungsregler, zwei Bilder: oben das Bänderdiagramm mit der Stufe e(U_D − U)
// und den vier Strömen (Diffusion/Drift für Elektronen und Löcher), unten der Kristall
// mit Raumladungszone, ortsfesten Ionen und E-Feld.
// Physik (qualitativ): Stufe = e(U_D − U), Breite RLZ ∝ √(U_D − U),
// Driftstrom ≈ konstant (Minoritätsträger), Diffusionsstrom ∝ e^{U/U_T}.

(function () {
  const EG = 1.12;          // Bandlücke Si [eV]
  const UD = 0.7;           // Diffusionsspannung [V]
  const DF = 0.21;          // Abstand E_F zur Majoritäts-Bandkante [eV] → U_D = EG − 2·DF
  const UT = 0.02585;       // Temperaturspannung 300 K
  const UT_VIS = 0.12;      // "weichere" Temperaturspannung nur für die Pfeillängen
  const IS = 4e-14;         // wie auf der Seite „PN-Übergang & Diode"

  function injectCSS() {
    if (document.getElementById('pb-style')) return;
    document.head.appendChild(el('style', { id: 'pb-style' }, `
.pb-presets{display:flex;gap:6px;flex-wrap:wrap}
.pb-cap{font:600 11px var(--mono);color:var(--fg-mute);letter-spacing:.05em;margin:10px 0 5px 2px}
.pb-msg{min-height:44px;margin-top:12px;padding:9px 12px;border-radius:8px;background:var(--bg);border:1px solid var(--line);border-left:4px solid var(--c2);font-size:13.5px;color:var(--fg-dim)}
.pb-msg b{color:var(--fg)}
.pb-panel .rlabel{text-transform:none}
`));
  }

  // kleiner Pseudo-Zufall, damit die Ladungsträger nicht bei jedem Frame springen
  function rng(seed) {
    let s = seed >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  window.PAGES = window.PAGES || [];
  window.PAGES.push({
    id: 'pn-baender',
    category: 'Halbleiter',
    order: 9.2,
    num: '5.3',
    week: 'Woche 13',
    formelsammlung: 'Kap. 8 „pn-Diode", S. 18–19',
    navTitle: 'Bänderdiagramm: Drift & Diffusion',
    title: 'Das Bänderdiagramm: Drift, Diffusion und warum im Gleichgewicht nichts fliesst',
    subtitle: 'Im PN-Übergang bewegen sich ständig Ladungsträger — trotzdem ist der Strom null. Zwei Ströme heben sich auf, und die angelegte Spannung entscheidet, welcher gewinnt.',
    teaser: 'Spannung anlegen und zusehen, wie die Stufe im Bänderdiagramm wächst oder schrumpft — mit allen vier Strömen.',

    render(container) {
      injectCSS();

      container.appendChild(el('div', { class: 'callout warn' }, [
        el('span', { class: 'callout-label' }, 'Warum das verwirrt'),
        el('p', {}, ['Im Gleichgewicht fliesst kein Strom — aber nicht, weil sich nichts bewegt. Es fliessen ', el('strong', {}, 'vier Teilströme'), ': Elektronen und Löcher ', el('em', {}, 'diffundieren'), ' über den Übergang (von viel zu wenig), und das E-Feld der Raumladungszone ', el('em', {}, 'driftet'), ' sie wieder zurück. Beide sind genau gleich gross. Eine äussere Spannung ändert die Höhe der Stufe — und damit, welcher Strom gewinnt.']),
      ]));

      // ===================== 1 · Simulation =====================
      container.appendChild(el('h2', {}, [el('span', { class: 'h2-num' }, '1 ·'), 'Spannung anlegen']));
      container.appendChild(el('p', {}, ['Zieh am Regler oder wähle einen der drei Fälle. Oben siehst du das ', el('strong', {}, 'Bänderdiagramm'), ' (Energie der Elektronen über dem Ort), unten den ', el('strong', {}, 'Kristall'), ' mit Raumladungszone und E-Feld — wie auf Seite 2 der Wochenunterlagen.']));

      const panel = el('div', { class: 'sim-panel pb-panel' });
      container.appendChild(panel);

      const toolbar = el('div', { class: 'sim-toolbar' });
      const presets = el('div', { class: 'pb-presets' });
      const PRE = [
        { label: '◀ Sperrrichtung', U: -0.8 },
        { label: '● Gleichgewicht', U: 0 },
        { label: 'Durchlassrichtung ▶', U: 0.55 },
      ];
      const presetBtns = PRE.map((p) => {
        const b = el('button', { class: 'btn', type: 'button' }, p.label);
        b.addEventListener('click', () => setU(p.U));
        presets.appendChild(b);
        return b;
      });
      toolbar.appendChild(presets);
      panel.appendChild(toolbar);

      panel.appendChild(el('div', { class: 'pb-cap' }, 'Bänderdiagramm (Elektronenenergie ↑)'));
      const w1 = el('div', { class: 'sim-canvas-wrap' });
      const cvB = el('canvas'); w1.appendChild(cvB); panel.appendChild(w1);
      panel.appendChild(el('div', { class: 'pb-cap' }, 'Kristall: Raumladungszone, Ionen und E-Feld'));
      const w2 = el('div', { class: 'sim-canvas-wrap' });
      const cvK = el('canvas'); w2.appendChild(cvK); panel.appendChild(w2);

      panel.appendChild(el('div', { class: 'legend' }, [
        legendItem(COLORS.cyan, 'Elektronen (e⁻)'),
        legendItem(COLORS.amber, 'Löcher (⊕)'),
        legendItem(COLORS.red, 'Diffusion (von viel zu wenig)', 'line'),
        legendItem(COLORS.green, 'Drift (vom E-Feld)', 'line'),
      ]));

      panel.appendChild(el('div', { class: 'readout-row' }, [
        readout('U', 'pb-u'), readout('Stufe e(U_D − U)', 'pb-step'), readout('Breite RLZ (rel.)', 'pb-w'),
        readout('Diffusion : Drift', 'pb-ratio'), readout('Nettostrom I', 'pb-i'),
      ]));

      const cg = el('div', { class: 'controls-grid' });
      const sU = slider({ id: 'pb-uin', label: 'Angelegte Spannung U (+ an p)', min: -1.5, max: 0.65, step: 0.01, value: 0, unit: ' V', format: (v) => v.toFixed(2) });
      cg.appendChild(sU.row);
      panel.appendChild(cg);
      const msg = el('div', { class: 'pb-msg' });
      panel.appendChild(msg);

      function setU(v) { sU.input.value = v; sU.input.dispatchEvent(new Event('input')); }

      const ctxB = setupCanvas(cvB, 410);
      const ctxK = setupCanvas(cvK, 120);

      // feste Ladungsträger-Positionen (relativ), einmal erzeugt
      const R = rng(7);
      const carriers = {
        eN: Array.from({ length: 22 }, () => [R(), R()]),   // viele Elektronen im n-Gebiet
        eP: Array.from({ length: 2 }, () => [R(), R()]),    // wenige im p-Gebiet
        hP: Array.from({ length: 22 }, () => [R(), R()]),   // viele Löcher im p-Gebiet
        hN: Array.from({ length: 2 }, () => [R(), R()]),    // wenige im n-Gebiet
      };

      let phase = 0, last = performance.now();

      function geom(W, U) {
        const step = UD - U;                               // eV
        const xm = W / 2;
        const w = Math.max(10, 0.2 * W * Math.sqrt(Math.max(0.02, step) / UD));
        return { step, xm, xl: xm - w / 2, xr: xm + w / 2, w };
      }
      // Band-Verbiegung: zwei Parabelstücke (wie bei der echten Raumladungszone)
      function bend(x, g) {
        if (x <= g.xl) return 0;
        if (x >= g.xr) return 1;
        const t = (x - g.xl) / g.w;
        return t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
      }

      function frame(now) {
        if (!cvB.isConnected) return;
        const dt = Math.min(0.05, (now - last) / 1000); last = now; phase += dt;
        const U = parseFloat(sU.input.value);
        const W = cssW(cvB);
        const g = geom(W, U);

        const diff = Math.min(3.2, Math.exp(U / UT_VIS));   // qualitative Pfeillänge
        const drift = 1;
        const Ireal = IS * (Math.exp(U / UT) - 1);

        document.getElementById('pb-u').textContent = U.toFixed(2) + ' V';
        document.getElementById('pb-step').textContent = g.step.toFixed(2) + ' eV';
        document.getElementById('pb-w').textContent = (g.w / (0.2 * W)).toFixed(2) + ' ×';
        const ratio = Math.exp(U / UT);
        document.getElementById('pb-ratio').textContent = ratio > 1e4 ? ratio.toExponential(0).replace('e+', '·10^') + ' : 1' : (ratio < 1e-3 ? '≈ 0 : 1' : ratio.toFixed(ratio < 10 ? 2 : 0) + ' : 1');
        const absI = Math.abs(Ireal);
        document.getElementById('pb-i').textContent = absI < 1e-12 ? '0' : (absI < 1e-9 ? (Ireal * 1e12).toFixed(2) + ' pA' : (absI < 1e-6 ? (Ireal * 1e9).toFixed(2) + ' nA' : (Ireal * 1e3).toFixed(2) + ' mA'));

        presetBtns.forEach((b, i) => b.classList.toggle('active', Math.abs(PRE[i].U - U) < 0.005));

        if (Math.abs(U) < 0.02) {
          msg.innerHTML = '<b>Gleichgewicht:</b> Diffusion und Drift sind gleich gross → Nettostrom 0. Das Fermi-Niveau E<sub>F</sub> ist eine gerade Linie durch den ganzen Kristall, die Stufe ist genau e·U<sub>D</sub>.';
        } else if (U > 0) {
          msg.innerHTML = '<b>Durchlassrichtung</b> (+ an p): Die Stufe schrumpft auf e(U<sub>D</sub> − U), die Raumladungszone wird schmaler. Viel mehr Ladungsträger schaffen es über den Hügel → <b>Diffusion gewinnt</b>, es fliesst Strom. Die Drift bleibt fast gleich.';
        } else {
          msg.innerHTML = '<b>Sperrrichtung</b> (− an p): Die Stufe wächst auf e(U<sub>D</sub> + |U|), die Raumladungszone wird breiter. Kaum ein Ladungsträger kommt noch über den Hügel → nur der winzige <b>Driftstrom</b> bleibt übrig (Sperrstrom −I<sub>S</sub>).';
        }

        drawBands(W, U, g, diff, drift);
        drawCrystal(W, U, g);
        requestAnimationFrame(frame);
      }

      // ---------- Bänderdiagramm ----------
      function drawBands(W, U, g, diff, drift) {
        const H = 410, ctx = ctxB;
        ctx.clearRect(0, 0, W, H);
        const xL = 40, xR = W - 70;
        const k = 66;                         // px pro eV
        const yTop = 92;                      // y von E_c im p-Gebiet
        const Y = (E) => yTop - E * k;        // E in eV, E_c,p = 0
        const Ec = (x) => -g.step * bend(x, g);
        const Ev = (x) => Ec(x) - EG;

        // RLZ schattieren
        ctx.fillStyle = COLORS.mute + '18';
        ctx.fillRect(g.xl, 22, g.w, H - 40);
        ctx.strokeStyle = COLORS.line; ctx.setLineDash([3, 3]); ctx.lineWidth = 1;
        [g.xl, g.xr].forEach((x) => { ctx.beginPath(); ctx.moveTo(x, 22); ctx.lineTo(x, H - 18); ctx.stroke(); });
        ctx.setLineDash([]);
        ctx.fillStyle = COLORS.mute; ctx.font = '10.5px ui-monospace, monospace'; ctx.textAlign = 'center';
        ctx.fillText('Raumladungszone', g.xm, H - 6);
        ctx.font = 'bold 13px ui-monospace, monospace'; ctx.fillStyle = COLORS.dim;
        ctx.fillText('p', (xL + g.xl) / 2, 18);
        ctx.fillText('n', (g.xr + xR) / 2, 18);

        // Bänder
        const band = (f, color) => {
          ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.beginPath();
          for (let x = xL; x <= xR; x += 2) { const y = Y(f(x)); x === xL ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
          ctx.stroke();
        };
        band(Ec, COLORS.fg); band(Ev, COLORS.fg);

        // Fermi-Niveaus
        const EFp = -EG + DF, EFn = -g.step - DF;
        ctx.strokeStyle = COLORS.violet; ctx.lineWidth = 1.6; ctx.setLineDash([7, 5]);
        if (Math.abs(U) < 0.02) {
          ctx.beginPath(); ctx.moveTo(xL, Y(EFp)); ctx.lineTo(xR, Y(EFp)); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.moveTo(xL, Y(EFp)); ctx.lineTo(g.xm, Y(EFp)); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(g.xm, Y(EFn)); ctx.lineTo(xR, Y(EFn)); ctx.stroke();
        }
        ctx.setLineDash([]);

        // Beschriftung rechts
        ctx.font = '12px ui-monospace, monospace'; ctx.textAlign = 'left';
        ctx.fillStyle = COLORS.fg;
        ctx.fillText('W_L (E_c)', xR + 6, Y(Ec(xR)) + 4);
        ctx.fillText('W_V (E_v)', xR + 6, Y(Ev(xR)) + 4);
        ctx.fillStyle = COLORS.violet;
        ctx.fillText(Math.abs(U) < 0.02 ? 'E_F' : 'E_F,n', xR + 6, Y(EFn) + 4);
        if (Math.abs(U) >= 0.02) { ctx.textAlign = 'right'; ctx.fillText('E_F,p', xL - 4, Y(EFp) + 4); }
        ctx.fillStyle = COLORS.dim; ctx.textAlign = 'left';
        ctx.fillText('E_g', xL + 6, (Y(0) + Y(-EG)) / 2 + 4);

        // Stufe e(U_D − U) als Doppelpfeil rechts
        const sx = xR - 22;
        if (g.step > 0.04) {
          ctx.strokeStyle = COLORS.cyan; ctx.lineWidth = 1; ctx.setLineDash([2, 3]);
          ctx.beginPath(); ctx.moveTo(g.xr, Y(0)); ctx.lineTo(sx + 8, Y(0)); ctx.stroke();
          ctx.setLineDash([]);
          drawArrow(ctx, sx, (Y(0) + Y(-g.step)) / 2, sx, Y(0) + 1, COLORS.cyan, 1.5);
          drawArrow(ctx, sx, (Y(0) + Y(-g.step)) / 2, sx, Y(-g.step) - 1, COLORS.cyan, 1.5);
          ctx.fillStyle = COLORS.cyan; ctx.textAlign = 'right';
          if (g.step > 0.3) ctx.fillText(Math.abs(U) < 0.02 ? 'e·U_D' : 'e(U_D − U)', sx - 6, (Y(0) + Y(-g.step)) / 2 + 4);
        }

        // Ladungsträger (kleine Wackel-Animation)
        const dot = (x, y, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, 3.6, 0, Math.PI * 2); ctx.fill(); };
        const jig = (i) => Math.sin(phase * 2 + i * 1.7) * 1.5;
        carriers.eN.forEach(([a, b], i) => { const x = g.xr + 8 + a * Math.max(20, xR - g.xr - 130); dot(x + jig(i), Y(Ec(x)) - 6 - b * 10, COLORS.cyan); });
        carriers.eP.forEach(([a, b], i) => { const x = xL + 10 + a * (g.xl - xL - 30); dot(x + jig(i), Y(0) - 6 - b * 10, COLORS.cyan); });
        carriers.hP.forEach(([a, b], i) => { const x = xL + 10 + a * (g.xl - xL - 20); dot(x + jig(i), Y(-EG) + 6 + b * 10, COLORS.amber); });
        carriers.hN.forEach(([a, b], i) => { const x = g.xr + 30 + a * (xR - g.xr - 70); dot(x + jig(i), Y(Ev(x)) + 6 + b * 10, COLORS.amber); });

        // Die vier Ströme: Pfeile an der Flanke, Länge ∝ Stärke
        const base = Math.min(120, W * 0.13);
        const flow = (yA, dir, mag, color, label, labelAbove) => {
          const len = Math.max(0, base * mag);
          const x1 = g.xm - dir * len / 2, x2 = g.xm + dir * len / 2;
          if (len > 4) {
            drawArrow(ctx, x1, yA, x2, yA, color, 2);
            const n = Math.max(1, Math.round(mag * 2));
            for (let j = 0; j < n; j++) {
              const t = ((phase * 0.6 + j / n) % 1);
              ctx.fillStyle = color; ctx.globalAlpha = 0.85;
              ctx.beginPath(); ctx.arc(x1 + (x2 - x1) * t, yA, 2.4, 0, Math.PI * 2); ctx.fill();
              ctx.globalAlpha = 1;
            }
          }
          ctx.fillStyle = color; ctx.font = '11px ui-monospace, monospace'; ctx.textAlign = 'center';
          ctx.fillText(label + (len <= 4 ? '  ≈ 0' : ''), g.xm, yA + (labelAbove ? -7 : 15));
        };
        // Elektronen-Pfeile über dem höchsten Leitungsband (p-Seite), Löcher-Pfeile unter dem tiefsten Valenzband (n-Seite)
        const yE = Y(0) - 30, yH = Y(-g.step - EG) + 30;
        flow(yE - 24, -1, diff, COLORS.red, 'Diffusion e⁻ (n → p)', true);
        flow(yE, +1, drift, COLORS.green, 'Drift e⁻ (gegen E)', true);
        flow(yH, +1, diff, COLORS.red, 'Diffusion ⊕ (p → n)', false);
        flow(yH + 24, -1, drift, COLORS.green, 'Drift ⊕ (mit E)', false);
      }

      // ---------- Kristall-Streifen ----------
      function drawCrystal(W, U, g) {
        const H = 120, ctx = ctxK;
        ctx.clearRect(0, 0, W, H);
        const xL = 40, xR = W - 70, top = 18, bot = H - 30;
        ctx.fillStyle = 'rgba(194,101,12,0.08)'; ctx.fillRect(xL, top, g.xl - xL, bot - top);
        ctx.fillStyle = 'rgba(10,126,164,0.08)'; ctx.fillRect(g.xr, top, xR - g.xr, bot - top);
        ctx.fillStyle = COLORS.mute + '22'; ctx.fillRect(g.xl, top, g.w, bot - top);
        ctx.strokeStyle = COLORS.line; ctx.lineWidth = 1; ctx.strokeRect(xL, top, xR - xL, bot - top);
        ctx.setLineDash([3, 3]);
        [g.xl, g.xr].forEach((x) => { ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bot); ctx.stroke(); });
        ctx.setLineDash([]);
        ctx.beginPath(); ctx.moveTo(g.xm, top); ctx.lineTo(g.xm, bot); ctx.strokeStyle = COLORS.line; ctx.stroke();

        ctx.font = '12px ui-monospace, monospace'; ctx.textAlign = 'center';
        // freie Ladungsträger
        ctx.fillStyle = COLORS.amber;
        for (let x = xL + 12; x < g.xl - 6; x += 18) for (let y = top + 16; y < bot; y += 22) ctx.fillText('+', x, y + 4);
        ctx.fillStyle = COLORS.cyan;
        for (let x = g.xr + 10; x < xR - 6; x += 18) for (let y = top + 16; y < bot; y += 22) ctx.fillText('–', x, y + 4);
        // ortsfeste Ionen in der RLZ (eingekreist)
        const ion = (x, y, s, c) => {
          ctx.strokeStyle = c; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = c; ctx.fillText(s, x, y + 4);
        };
        const nI = Math.max(1, Math.floor(g.w / 2 / 16));
        for (let i = 0; i < nI; i++) {
          const xa = g.xm - 9 - i * 16, xb = g.xm + 9 + i * 16;
          for (let y = top + 15; y < bot - 4; y += 20) { ion(xa, y, '–', COLORS.cyan); ion(xb, y, '+', COLORS.amber); }
        }
        // E-Feld (zeigt von ⊕ nach ⊖, also n → p)
        const Elen = Math.min(g.w * 0.9, 30 + 50 * Math.sqrt(Math.max(0, g.step)));
        drawArrow(ctx, g.xm + Elen / 2, bot + 14, g.xm - Elen / 2, bot + 14, COLORS.green, 2);
        ctx.fillStyle = COLORS.green; ctx.textAlign = 'left';
        ctx.fillText('E', g.xm + Elen / 2 + 6, bot + 18);

        // Batterie-Polung
        ctx.fillStyle = COLORS.dim; ctx.font = 'bold 12px ui-monospace, monospace';
        if (Math.abs(U) >= 0.02) {
          ctx.textAlign = 'right'; ctx.fillText(U > 0 ? '+' : '−', xL - 8, (top + bot) / 2 + 4);
          ctx.textAlign = 'left'; ctx.fillText(U > 0 ? '−' : '+', xR + 8, (top + bot) / 2 + 4);
        }
        ctx.font = '10.5px ui-monospace, monospace'; ctx.fillStyle = COLORS.mute; ctx.textAlign = 'left';
        ctx.fillText('⊖/⊕ eingekreist = ortsfeste Ionen', xL, H - 4);
      }

      requestAnimationFrame(frame);

      container.appendChild(el('div', { class: 'callout info' }, [
        el('span', { class: 'callout-label' }, 'Was du sehen solltest'),
        el('ul', {}, [
          el('li', {}, ['Im ', el('strong', {}, 'Gleichgewicht'), ' sind die roten und grünen Pfeile gleich lang. Es bewegt sich viel, aber netto fliesst nichts. E', el('sub', {}, 'F'), ' ist eine gerade Linie.']),
          el('li', {}, [el('strong', {}, 'Durchlass'), ' (+ an p): Die Stufe schrumpft. Die Diffusionspfeile wachsen exponentiell, die Driftpfeile bleiben gleich → es fliesst Strom.']),
          el('li', {}, [el('strong', {}, 'Sperr'), ' (− an p): Die Stufe wächst, die Raumladungszone wird breiter, die Diffusion bricht zusammen. Übrig bleibt der kleine Driftstrom = Sperrstrom.']),
          el('li', {}, ['Die Breite der Raumladungszone unten und die Höhe der Stufe oben hängen zusammen: Beides ist derselbe Effekt, nur zweimal gezeichnet.']),
        ]),
      ]));

      // ===================== 2 · Die vier Ströme =====================
      container.appendChild(el('h2', {}, [el('span', { class: 'h2-num' }, '2 ·'), 'Die vier Ströme auf einen Blick']));
      container.appendChild(el('div', { class: 'table-wrap' }, [
        el('table', {}, [
          el('thead', {}, el('tr', {}, [el('th', {}, ''), el('th', {}, 'Elektronen (e⁻)'), el('th', {}, 'Löcher (⊕)'), el('th', {}, 'Was treibt sie?')])),
          el('tbody', {}, [
            el('tr', {}, [el('td', {}, [el('strong', {}, 'Diffusion')]), el('td', {}, 'n → p (nach links)'), el('td', {}, 'p → n (nach rechts)'), el('td', {}, 'Konzentrationsunterschied: von viel zu wenig')]),
            el('tr', {}, [el('td', {}, [el('strong', {}, 'Drift')]), el('td', {}, 'p → n (gegen E)'), el('td', {}, 'n → p (mit E)'), el('td', {}, 'E-Feld der Raumladungszone (zeigt von n nach p)')]),
          ]),
        ]),
      ]));
      container.appendChild(el('p', {}, ['Merke: Elektronen bewegen sich ', el('strong', {}, 'gegen'), ' das E-Feld, Löcher ', el('strong', {}, 'mit'), ' dem E-Feld. Im Bänderdiagramm heisst das: Elektronen «rollen» nach unten, Löcher «steigen» nach oben wie Luftblasen.']));

      const tbl = el('div', { class: 'table-wrap' }, [
        el('table', {}, [
          el('thead', {}, el('tr', {}, [el('th', {}, ''), el('th', {}, 'Sperrrichtung'), el('th', {}, 'Gleichgewicht'), el('th', {}, 'Durchlassrichtung')])),
          el('tbody', {}, [
            el('tr', {}, [el('td', {}, [el('strong', {}, 'Polung')]), el('td', {}, '− an p, + an n'), el('td', {}, 'keine Spannung'), el('td', {}, '+ an p, − an n')]),
            el('tr', {}, [el('td', {}, [el('strong', {}, 'Stufe')]), el('td', {}, 'e(U_D + |U|), grösser'), el('td', {}, 'e·U_D'), el('td', {}, 'e(U_D − U), kleiner')]),
            el('tr', {}, [el('td', {}, [el('strong', {}, 'Raumladungszone')]), el('td', {}, 'breiter'), el('td', {}, '—'), el('td', {}, 'schmaler')]),
            el('tr', {}, [el('td', {}, [el('strong', {}, 'Wer gewinnt?')]), el('td', {}, 'Drift (winzig)'), el('td', {}, 'unentschieden'), el('td', {}, 'Diffusion (exponentiell)')]),
            el('tr', {}, [el('td', {}, [el('strong', {}, 'Strom')]), el('td', {}, '≈ −I_S'), el('td', {}, '0'), el('td', {}, 'I_S(e^{U/U_T} − 1)')]),
          ]),
        ]),
      ]);
      container.appendChild(tbl);
      container.appendChild(el('div', { class: 'callout ok' }, [
        el('span', { class: 'callout-label' }, 'Merksatz'),
        el('p', {}, [el('strong', {}, '«p an Plus = Durchlass.»'), ' Plus am p-Gebiet zieht die Stufe runter, der Hügel wird kleiner, und die Diffusion kommt durch.']),
      ]));

      // ===================== 3 · Diffusionsspannung =====================
      container.appendChild(el('h2', {}, [el('span', { class: 'h2-num' }, '3 ·'), 'Die Diffusionsspannung U_D']));
      container.appendChild(el('p', {}, 'Die Stufe im Gleichgewicht hat genau die Höhe e·U_D. Sie hängt davon ab, wie stark beide Seiten dotiert sind: Je grösser der Konzentrationsunterschied, desto stärker will die Diffusion — und desto grösser muss das Gegenfeld werden.'));
      container.appendChild(formulaBlock('U_D = \\dfrac{k_B T}{e}\\,\\ln\\!\\left(\\dfrac{n_D\\, n_A}{n_i^2}\\right)'));
      container.appendChild(exampleBox({
        given: [['n_A (p-Seite)', '1·10¹⁶ cm⁻³'], ['n_D (n-Seite)', '1·10¹⁶ cm⁻³'], ['n_i (Si, 300 K)', '1·10¹⁰ cm⁻³'], ['k_BT/e', '25.85 mV']],
        steps: [
          { text: 'Argument des Logarithmus ausrechnen.', formula: '\\dfrac{n_D n_A}{n_i^2} = \\dfrac{10^{16}\\cdot 10^{16}}{(10^{10})^2} = 10^{12}' },
          { text: 'Logarithmus und Vorfaktor.', formula: 'U_D = 25.85\\,\\text{mV}\\cdot \\ln(10^{12}) = 25.85\\,\\text{mV}\\cdot 27.6' },
        ],
        result: { label: 'Ergebnis', value: 'U_D ≈ 0.71 V' },
      }));
      container.appendChild(el('p', { class: 'note' }, 'Daher kommen die «ca. 0.7 V» bei Silizium-Dioden.'));

      // ===================== 4 · Schreibweisen =====================
      container.appendChild(el('h2', {}, [el('span', { class: 'h2-num' }, '4 ·'), 'Andere Bücher, andere Buchstaben']));
      container.appendChild(el('p', {}, 'Bilder aus dem Internet oder aus englischen Büchern verwenden oft eine andere Schreibweise als die Vorlesung. Gemeint ist dasselbe:'));
      container.appendChild(el('div', { class: 'table-wrap' }, [
        el('table', {}, [
          el('thead', {}, el('tr', {}, [el('th', {}, 'Vorlesung'), el('th', {}, 'oft im Internet'), el('th', {}, 'Bedeutung')])),
          el('tbody', {}, [
            el('tr', {}, [el('td', {}, 'W_L'), el('td', {}, 'E_c'), el('td', {}, 'Unterkante Leitungsband')]),
            el('tr', {}, [el('td', {}, 'W_V'), el('td', {}, 'E_v'), el('td', {}, 'Oberkante Valenzband')]),
            el('tr', {}, [el('td', {}, 'e·U_D'), el('td', {}, 'qφ_bi, qV_bi'), el('td', {}, 'Höhe der Stufe (built-in potential)')]),
            el('tr', {}, [el('td', {}, 'E_F,i'), el('td', {}, 'E_i'), el('td', {}, 'intrinsisches Fermi-Niveau (Mitte der Bandlücke)')]),
          ]),
        ]),
      ]));

      container.appendChild(el('div', { class: 'callout bad' }, [
        el('span', { class: 'callout-label' }, 'Prüfungsfallen'),
        el('ul', {}, [
          el('li', {}, ['«Kein Strom im Gleichgewicht» heisst ', el('strong', {}, 'nicht'), ' «keine Bewegung». Diffusion und Drift laufen weiter, sie heben sich nur auf.']),
          el('li', {}, ['Die Stufe im Bänderdiagramm ist eine ', el('strong', {}, 'Energie'), ' (e·U_D in eV), keine Spannung.']),
          el('li', {}, ['Das E-Feld in der Raumladungszone zeigt von den ⊕-Ionen (n-Seite) zu den ⊖-Ionen (p-Seite) — also von ', el('strong', {}, 'n nach p'), '.']),
          el('li', {}, ['Der Sperrstrom ist ein ', el('strong', {}, 'Driftstrom'), ' der Minoritätsträger. Deshalb hängt er kaum von der Sperrspannung ab.']),
        ]),
      ]));
    },
  });
})();
