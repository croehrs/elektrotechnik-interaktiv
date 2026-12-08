// Diodenschaltungen-Labor (Woche 13, Prüfungsaufgabe W22 „HL / Dioden")
// Sechs Schaltungen (a)–(f) an u(t) = Û·sin(2πt), R = 1 kΩ.
// Modell wie in der Prüfung: leitende Diode = 0.7-V-Spannungsquelle, sperrende Diode = offen,
// Zener in Sperrrichtung leitet ab U_Z und hält dann U_Z.
// Teil 2: Quiz „Kurve → Schaltung", Teil 3: Zener-Stabilisator als Zusatzaufgabe.

(function () {
  const UF = 0.7;     // Vorwärtsspannung
  const R = 1000;     // 1 kΩ → i in mA = u in V

  // ---------- Modell: liefert i_R in mA und den Zustand jeder Diode ----------
  // u > 0 heisst: oberer Knoten positiv (Spannungspfeil zeigt nach unten).
  const CIRCUITS = {
    a: { name: 'nur R', model: (u) => ({ i: u, on: [] }) },
    b: {
      name: 'zwei Dioden antiparallel in Serie',
      model: (u) => ({ i: u > UF ? u - UF : (u < -UF ? u + UF : 0), on: [u > UF, u < -UF] }),
    },
    c: {
      name: 'Diode parallel zu R',
      model: (u) => ({ i: Math.min(u, UF), on: [u > UF] }),
    },
    d: {
      name: 'eine Diode in Serie',
      model: (u) => ({ i: u > UF ? u - UF : 0, on: [u > UF] }),
    },
    e: {
      name: 'Zener-Diode parallel zu R',
      model: (u, UZ) => ({ i: Math.max(-UF, Math.min(UZ, u)), on: [u > UZ || u < -UF], zmode: u > UZ ? 'Durchbruch' : (u < -UF ? 'Durchlass' : 'sperrt') }),
    },
    f: {
      name: 'zwei Dioden gegeneinander in Serie',
      model: () => ({ i: 0, on: [false, false] }),
    },
  };
  const KEYS = ['a', 'b', 'c', 'd', 'e', 'f'];

  const EXPLAIN = {
    a: 'Ohne Diode ist i_R einfach u/R — der volle Sinus mit ±6 mA.',
    b: 'Je eine Diode leitet pro Halbwelle, aber erst ab ±0.7 V. Darum: Amplitude 5.3 mA und eine kurze Pause beim Nulldurchgang.',
    c: 'Positive Halbwelle: Die Diode leitet ab 0.7 V und hält die Spannung an R fest → i_R bleibt bei 0.7 mA. Negative Halbwelle: Die Diode sperrt → voller Sinus.',
    d: 'Nur die positive Halbwelle kommt durch (ab 0.7 V), die negative wird gesperrt → Halbwellen-Gleichrichter mit Spitze 5.3 mA.',
    e: 'Positiv: Bis 4 V sperrt die Zener-Diode, danach hält sie 4 V → i_R = 4 mA. Negativ: In Durchlassrichtung leitet sie ab −0.7 V → i_R = −0.7 mA.',
    f: 'Egal welche Polung: Eine der beiden Dioden sperrt immer → es fliesst nie Strom.',
  };

  function injectCSS() {
    if (document.getElementById('ds-style')) return;
    document.head.appendChild(el('style', { id: 'ds-style' }, `
.ds-tabs{display:flex;gap:6px;flex-wrap:wrap}
.ds-tab{font:600 12.5px var(--sans);background:var(--panel-2);color:var(--fg-dim);border:1px solid var(--line-2);padding:7px 12px;border-radius:7px;cursor:pointer}
.ds-tab.active{background:var(--c2);color:#04202b;border-color:var(--c2)}
.ds-cap{font:600 11px var(--mono);color:var(--fg-mute);letter-spacing:.05em;margin:0 0 5px 2px}
.ds-grid{display:grid;grid-template-columns:1fr 1.2fr;gap:12px;margin-top:4px}
@media (max-width:900px){.ds-grid{grid-template-columns:1fr}}
.ds-msg{min-height:44px;margin-top:12px;padding:9px 12px;border-radius:8px;background:var(--bg);border:1px solid var(--line);border-left:4px solid var(--c2);font-size:13.5px;color:var(--fg-dim)}
.ds-msg b{color:var(--fg)}
.ds-panel .rlabel{text-transform:none}
.ds-quiz-btns{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}
.ds-quiz-btns .btn{min-width:48px}
.ds-verdict{margin-top:10px;padding:10px 12px;border-radius:8px;font-size:13.5px;border:1px solid var(--line);background:var(--bg);color:var(--fg-dim);min-height:44px}
.ds-verdict.ok{border-left:4px solid var(--ok)}.ds-verdict.bad{border-left:4px solid var(--bad)}.ds-verdict.info{border-left:4px solid var(--c2)}
.ds-verdict b{color:var(--fg)}
.ds-score{font:600 12px var(--mono);color:var(--fg-mute);margin-left:auto}
`));
  }

  // ---------- Zeichnen ----------
  // Diode: Dreieck zeigt in Durchlassrichtung (Anode → Kathode), Strich an der Spitze.
  function drawDiode(ctx, x, y, dir, color, zener = false, s = 10) {
    const ang = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[dir];
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-s, -s); ctx.lineTo(s * 0.7, 0); ctx.lineTo(-s, s); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(s * 0.7, -s); ctx.lineTo(s * 0.7, s); ctx.stroke();
    if (zener) {
      ctx.beginPath(); ctx.moveTo(s * 0.7, -s); ctx.lineTo(s * 0.7 - 5, -s - 4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 0.7, s); ctx.lineTo(s * 0.7 + 5, s + 4); ctx.stroke();
    }
    ctx.restore();
  }

  function drawSource(ctx, x, y, r, color) {
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    for (let k = 0; k <= 20; k++) { const t = k / 20; const px = x - r * 0.6 + t * r * 1.2; const py = y - Math.sin(t * Math.PI * 2) * r * 0.3; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.stroke();
  }

  // Zeichnet Schaltung key in die Box (bx, by, bw, bh). on: Zustände der Dioden (für Farben).
  function drawCircuit(ctx, key, bx, by, bw, bh, on = [], opts = {}) {
    const wire = COLORS.dim, fg = COLORS.fg;
    const cOn = COLORS.green, cOff = opts.neutral ? COLORS.fg : COLORS.mute;
    const s = Math.max(6, Math.min(11, bh / 14));
    const x0 = bx + (opts.labels === false ? bw * 0.13 : Math.max(bw * 0.13, 64)), x1 = bx + bw * (opts.labels === false ? 0.86 : 0.8), y0 = by + bh * 0.2, y1 = by + bh * 0.84;
    const xm = (x0 + x1) / 2, xp = bx + bw * 0.6;
    const lw = 2;
    const line = (a, b, c, d) => drawWire(ctx, a, b, c, d, wire, lw);

    // Masche
    line(x0, y0, x0, y1); line(x0, y1, x1, y1); line(x1, y0, x1, y1);
    // Oberer Draht – je nach Schaltung mit Serienbauteilen
    if (key === 'b') {
      const xa = xm - 3 * s, xb = xm + 3 * s, dy = s * 1.6;
      line(x0, y0, xa, y0); line(xb, y0, x1, y0);
      line(xa, y0 - dy, xa, y0 + dy); line(xb, y0 - dy, xb, y0 + dy);
      line(xa, y0 - dy, xb, y0 - dy); line(xa, y0 + dy, xb, y0 + dy);
      drawDiode(ctx, xm, y0 - dy, 'right', on[0] ? cOn : cOff, false, s);
      drawDiode(ctx, xm, y0 + dy, 'left', on[1] ? cOn : cOff, false, s);
    } else if (key === 'd') {
      line(x0, y0, xm - s, y0); line(xm + s, y0, x1, y0);
      drawDiode(ctx, xm, y0, 'right', on[0] ? cOn : cOff, false, s);
    } else if (key === 'f') {
      line(x0, y0, xm - 3.6 * s, y0); line(xm - 1.4 * s, y0, xm + 1.4 * s, y0); line(xm + 3.6 * s, y0, x1, y0);
      drawDiode(ctx, xm - 2.5 * s, y0, 'right', on[0] ? cOn : cOff, false, s);
      drawDiode(ctx, xm + 2.5 * s, y0, 'left', on[1] ? cOn : cOff, false, s);
    } else {
      line(x0, y0, x1, y0);
    }
    // Parallele Bauteile
    if (key === 'c' || key === 'e') {
      const ym = (y0 + y1) / 2;
      line(xp, y0, xp, ym - s); line(xp, ym + s, xp, y1);
      if (key === 'c') drawDiode(ctx, xp, ym, 'down', on[0] ? cOn : cOff, false, s);
      else drawDiode(ctx, xp, ym, 'up', on[0] ? cOn : cOff, true, s);
      ctx.fillStyle = wire;
      [y0, y1].forEach((yy) => { ctx.beginPath(); ctx.arc(xp, yy, 3, 0, Math.PI * 2); ctx.fill(); });
    }
    // Quelle und R
    const ys = (y0 + y1) / 2, rs = Math.min(16, bh * 0.13);
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#0d1117';
    ctx.beginPath(); ctx.arc(x0, ys, rs, 0, Math.PI * 2); ctx.fill();
    drawSource(ctx, x0, ys, rs, fg);
    ctx.fillRect(x1 - 7, ys - bh * 0.17, 14, bh * 0.34);
    ctx.strokeStyle = fg; ctx.lineWidth = 2; ctx.strokeRect(x1 - 6, ys - bh * 0.16, 12, bh * 0.32);
    if (opts.labels !== false) {
      ctx.font = `${Math.max(10, Math.round(bh / 18))}px ui-monospace, monospace`;
      ctx.fillStyle = COLORS.cyan; ctx.textAlign = 'right';
      ctx.fillText('u(t)', x0 - rs - 4, ys + 4);
      ctx.fillStyle = fg; ctx.textAlign = 'right';
      ctx.fillText('R', x1 - 12, ys + 4);
      drawArrow(ctx, x1 + 18, ys - bh * 0.12, x1 + 18, ys + bh * 0.1, COLORS.amber, 1.5);
      ctx.textAlign = 'left'; ctx.fillStyle = COLORS.amber; ctx.fillText('i_R', x1 + 26, ys + 4);
    }
    if (opts.title) {
      ctx.fillStyle = COLORS.dim; ctx.font = 'bold 12px ui-monospace, monospace'; ctx.textAlign = 'left';
      ctx.fillText(opts.title, bx + 6, by + 14);
    }
  }

  // Zeitplot: u(t)/R (gestrichelt) und i_R(t), optional Schattierung "Diode leitet"
  function drawTimePlot(ctx, bx, by, bw, bh, key, U, UZ, opts = {}) {
    const pad = { l: opts.compact ? 26 : 44, r: 10, t: opts.compact ? 8 : 14, b: opts.compact ? 18 : 30 };
    const x0 = bx + pad.l, y0 = by + pad.t, w = bw - pad.l - pad.r, h = bh - pad.t - pad.b;
    const vMax = Math.max(1, Math.ceil(U));
    const X = (t) => x0 + t * w, Y = (v) => y0 + h / 2 - (v / vMax) * (h / 2);
    const N = 240;
    // Schattierung
    if (opts.shade) {
      ctx.fillStyle = COLORS.green + '1f';
      let start = -1;
      for (let k = 0; k <= N; k++) {
        const t = (k + 0.5) / N, u = U * Math.sin(2 * Math.PI * t);
        const on = k < N && CIRCUITS[key].model(u, UZ).on.some(Boolean);
        if (on && start < 0) start = k;
        if (!on && start >= 0) { ctx.fillRect(X(start / N), y0, X(k / N) - X(start / N), h); start = -1; }
      }
    }
    ctx.strokeStyle = COLORS.line; ctx.lineWidth = 1; ctx.font = '10px ui-monospace, monospace'; ctx.fillStyle = COLORS.mute;
    const step = vMax <= 6 ? 2 : (vMax <= 12 ? 4 : 5);
    for (let v = -vMax; v <= vMax + 1e-9; v += step) {
      ctx.beginPath(); ctx.moveTo(x0, Y(v)); ctx.lineTo(x0 + w, Y(v)); ctx.stroke();
      ctx.textAlign = 'right'; ctx.fillText(String(v), x0 - 4, Y(v) + 3);
    }
    for (let t = 0; t <= 1.0001; t += 0.25) {
      ctx.beginPath(); ctx.moveTo(X(t), y0); ctx.lineTo(X(t), y0 + h); ctx.stroke();
      if (!opts.compact) { ctx.textAlign = 'center'; ctx.fillText(String(t), X(t), y0 + h + 13); }
    }
    ctx.strokeStyle = COLORS.dim; ctx.beginPath(); ctx.moveTo(x0, Y(0)); ctx.lineTo(x0 + w, Y(0)); ctx.stroke();
    ctx.strokeStyle = COLORS.line; ctx.strokeRect(x0, y0, w, h);
    if (!opts.compact) {
      ctx.fillStyle = COLORS.dim; ctx.textAlign = 'center'; ctx.fillText('t [s]', x0 + w / 2, by + bh - 3);
      ctx.save(); ctx.translate(bx + 10, y0 + h / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('i_R [mA]', 0, 0); ctx.restore();
    }
    if (opts.showU) {
      ctx.strokeStyle = COLORS.cyan; ctx.lineWidth = 1.4; ctx.setLineDash([4, 4]); ctx.beginPath();
      for (let k = 0; k <= N; k++) { const t = k / N; const v = U * Math.sin(2 * Math.PI * t); k ? ctx.lineTo(X(t), Y(v)) : ctx.moveTo(X(t), Y(v)); }
      ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.strokeStyle = opts.color || COLORS.amber; ctx.lineWidth = opts.compact ? 2 : 2.6; ctx.beginPath();
    for (let k = 0; k <= N; k++) {
      const t = k / N, v = CIRCUITS[key].model(U * Math.sin(2 * Math.PI * t), UZ).i;
      k ? ctx.lineTo(X(t), Y(v)) : ctx.moveTo(X(t), Y(v));
    }
    ctx.stroke();
    return { X, Y };
  }

  window.PAGES = window.PAGES || [];
  window.PAGES.push({
    id: 'dioden-schaltungen',
    category: 'Halbleiter',
    order: 9.4,
    num: '5.5',
    week: 'Woche 13',
    formelsammlung: 'Kap. 8 „pn-Diode", S. 18–19',
    navTitle: 'Diodenschaltungen (W22)',
    title: 'Diodenschaltungen: Welche Kurve gehört zu welcher Schaltung?',
    subtitle: 'Mit einem einzigen Modell lösbar: Eine leitende Diode ist eine 0.7-V-Quelle, eine sperrende Diode ist offen. Die Zener-Diode leitet zusätzlich rückwärts ab U_Z.',
    teaser: 'Die sechs Schaltungen aus Winter 22 live an Wechselspannung — mit Quiz und Zener-Stabilisator.',

    render(container) {
      injectCSS();

      container.appendChild(el('div', { class: 'callout warn' }, [
        el('span', { class: 'callout-label' }, 'Warum das verwirrt'),
        el('p', {}, ['Sechs Schaltungen, sechs Kurven — und alle sehen ähnlich aus. Der Trick: Für jede Schaltung nur zwei Fragen stellen. ', el('strong', {}, 'Was passiert bei u > 0? Was passiert bei u < 0?'), ' Und dabei zwischen ', el('em', {}, 'Serie'), ' (die Diode «frisst» 0.7 V oder blockiert) und ', el('em', {}, 'parallel'), ' (die Diode hält die Spannung an R fest) unterscheiden.']),
      ]));

      container.appendChild(el('div', { class: 'def-grid' }, [
        el('div', { class: 'def-card' }, [el('h4', {}, 'Diode leitet'), el('p', {}, 'sobald an ihr in Durchlassrichtung 0.7 V anliegen. Dann ist sie eine Spannungsquelle mit 0.7 V.'), formulaBlock('u_D = U_F = 0.7\\,\\text{V}')]),
        el('div', { class: 'def-card' }, [el('h4', {}, 'Diode sperrt'), el('p', {}, 'in Sperrrichtung oder unter 0.7 V. Dann ist sie ein offener Schalter.'), formulaBlock('i_D = 0')]),
        el('div', { class: 'def-card' }, [el('h4', {}, 'Zener-Diode'), el('p', {}, 'vorwärts wie eine normale Diode (0.7 V). Rückwärts leitet sie ab U_Z und hält dann genau U_Z.'), formulaBlock('-0.7\\,\\text{V} \\le u_Z \\le U_Z')]),
      ]));

      // ===================== 1 · Labor =====================
      container.appendChild(el('h2', {}, [el('span', { class: 'h2-num' }, '1 ·'), 'Labor: sechs Schaltungen an Wechselspannung']));
      container.appendChild(el('p', {}, ['Wähle eine Schaltung. Der Zeitstrahl läuft langsam durch eine Periode: ', el('strong', { style: `color:${COLORS.green}` }, 'grün'), ' markiert, wann eine Diode leitet. Gestrichelt siehst du zum Vergleich u(t)/R, also den Strom ohne Diode.']));

      const panel = el('div', { class: 'sim-panel ds-panel' });
      container.appendChild(panel);
      const tb = el('div', { class: 'sim-toolbar' });
      const tabs = el('div', { class: 'ds-tabs' });
      tb.appendChild(tabs);
      const bPlay = el('button', { class: 'btn primary', type: 'button', style: 'margin-left:auto' }, '⏸ Anhalten');
      const bExam = el('button', { class: 'btn', type: 'button', title: 'Û = 6 V, U_Z = 4 V' }, 'Werte W22');
      tb.appendChild(bExam); tb.appendChild(bPlay);
      panel.appendChild(tb);

      const grid = el('div', { class: 'ds-grid' });
      const mk = (cap, h) => {
        const box = el('div'); box.appendChild(el('div', { class: 'ds-cap' }, cap));
        const wrap = el('div', { class: 'sim-canvas-wrap' }); const cv = el('canvas');
        wrap.appendChild(cv); box.appendChild(wrap); grid.appendChild(box);
        return { cv, ctx: setupCanvas(cv, h), h };
      };
      panel.appendChild(grid);
      const PC = mk('Schaltung (grün = Diode leitet)', 270);
      const PT = mk('Strom i_R(t) durch R = 1 kΩ', 270);

      panel.appendChild(el('div', { class: 'readout-row' }, [
        readout('t', 'ds-t'), readout('u(t)', 'ds-u'), readout('i_R(t)', 'ds-i'), readout('Diode(n)', 'ds-state'),
      ]));
      const cg = el('div', { class: 'controls-grid' });
      const sU = slider({ id: 'ds-U', label: 'Amplitude Û', min: 1, max: 10, step: 0.1, value: 6, unit: ' V', format: (v) => v.toFixed(1) });
      const sZ = slider({ id: 'ds-Z', label: 'Zener-Spannung U_Z', min: 1, max: 9, step: 0.1, value: 4, unit: ' V', format: (v) => v.toFixed(1) });
      const sT = slider({ id: 'ds-T', label: 'Zeitpunkt t', min: 0, max: 1, step: 0.005, value: 0, unit: ' s', format: (v) => v.toFixed(2) });
      [sU, sZ, sT].forEach((s) => cg.appendChild(s.row));
      panel.appendChild(cg);
      const msg = el('div', { class: 'ds-msg' });
      panel.appendChild(msg);

      const st = { key: 'd', playing: true, t: 0, last: performance.now() };
      const setS = (s, v) => { s.input.value = v; s.input.dispatchEvent(new Event('input')); };
      function renderTabs() {
        tabs.innerHTML = '';
        KEYS.forEach((k) => {
          const b = el('button', { type: 'button', class: 'ds-tab' + (st.key === k ? ' active' : '') }, `(${k})`);
          b.title = CIRCUITS[k].name;
          b.addEventListener('click', () => { st.key = k; renderTabs(); });
          tabs.appendChild(b);
        });
      }
      renderTabs();
      bPlay.addEventListener('click', () => { st.playing = !st.playing; bPlay.textContent = st.playing ? '⏸ Anhalten' : '▶ Abspielen'; });
      bExam.addEventListener('click', () => { setS(sU, 6); setS(sZ, 4); });
      sT.input.addEventListener('input', () => { if (!st._auto) { st.playing = false; bPlay.textContent = '▶ Abspielen'; st.t = +sT.input.value; } });

      function frame(now) {
        if (!PC.cv.isConnected) return;
        const dt = Math.min(0.05, (now - st.last) / 1000); st.last = now;
        if (st.playing) {
          st.t = (st.t + dt / 5) % 1;
          st._auto = true; sT.input.value = st.t; document.getElementById('ds-T-val').textContent = st.t.toFixed(2) + ' s'; st._auto = false;
        }
        const U = +sU.input.value, UZ = +sZ.input.value, t = st.t;
        const u = U * Math.sin(2 * Math.PI * t);
        const m = CIRCUITS[st.key].model(u, UZ);

        // Schaltung
        { const { cv, ctx, h } = PC; const W = cssW(cv); ctx.clearRect(0, 0, W, h);
          drawCircuit(ctx, st.key, 10, 10, W - 20, h - 20, m.on, { title: `(${st.key})  ${CIRCUITS[st.key].name}` }); }
        // Zeitplot
        { const { cv, ctx, h } = PT; const W = cssW(cv); ctx.clearRect(0, 0, W, h);
          const A = drawTimePlot(ctx, 0, 0, W, h, st.key, U, UZ, { shade: true, showU: true });
          ctx.strokeStyle = COLORS.fg; ctx.lineWidth = 1; ctx.setLineDash([2, 3]);
          ctx.beginPath(); ctx.moveTo(A.X(t), 14); ctx.lineTo(A.X(t), h - 30); ctx.stroke(); ctx.setLineDash([]);
          ctx.fillStyle = COLORS.amber; ctx.beginPath(); ctx.arc(A.X(t), A.Y(m.i), 5, 0, Math.PI * 2); ctx.fill(); }

        document.getElementById('ds-t').textContent = t.toFixed(2) + ' s';
        document.getElementById('ds-u').textContent = u.toFixed(2) + ' V';
        document.getElementById('ds-i').textContent = m.i.toFixed(2) + ' mA';
        let stateTxt = '—';
        if (st.key === 'b' || st.key === 'f') stateTxt = m.on.map((o, i) => `D${i + 1}: ${o ? 'leitet' : 'sperrt'}`).join(', ');
        else if (st.key === 'e') stateTxt = 'Z: ' + m.zmode;
        else if (st.key !== 'a') stateTxt = m.on[0] ? 'leitet' : 'sperrt';
        document.getElementById('ds-state').textContent = stateTxt;

        msg.innerHTML = '<b>(' + st.key + ')</b> ' + EXPLAIN[st.key]
          .replace('±6 mA', '±' + U.toFixed(1) + ' mA')
          .replace(/5\.3 mA/g, Math.max(0, U - UF).toFixed(1) + ' mA')
          .replace(/4 V → i_R = 4 mA/, UZ.toFixed(1) + ' V → i_R = ' + Math.min(UZ, U).toFixed(1) + ' mA')
          .replace('Bis 4 V', 'Bis ' + UZ.toFixed(1) + ' V')
          .replace('hält sie 4 V', 'hält sie ' + UZ.toFixed(1) + ' V');
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);

      container.appendChild(el('p', { class: 'note' }, 'Hinweis zu (c) und (e): Liegt eine leitende Diode direkt parallel zur Quelle, hält sie deren Spannung fest. In Wirklichkeit hat die Quelle einen kleinen Innenwiderstand, an dem der Rest der Spannung abfällt — für R zählt nur die Spannung an der Diode.'));

      // ===================== 2 · Quiz =====================
      container.appendChild(el('h2', {}, [el('span', { class: 'h2-num' }, '2 ·'), 'Quiz: Kurve → Schaltung (wie W22)']));
      container.appendChild(el('p', {}, 'Werte wie in der Prüfung: Û = 6 V, R = 1 kΩ, U_F = 0.7 V, U_Z = 4 V. Welche Schaltung erzeugt diese Kurve? Oben zur Erinnerung alle sechs Schaltungen.'));

      const qPanel = el('div', { class: 'sim-panel' });
      container.appendChild(qPanel);
      const qWrap1 = el('div', { class: 'sim-canvas-wrap' }); const qCv1 = el('canvas'); qWrap1.appendChild(qCv1);
      qPanel.appendChild(el('div', { class: 'ds-cap' }, 'Die sechs Schaltungen'));
      qPanel.appendChild(qWrap1);
      qPanel.appendChild(el('div', { class: 'ds-cap', style: 'margin-top:12px' }, 'Welche Schaltung gehört zu dieser Kurve?'));
      const qWrap2 = el('div', { class: 'sim-canvas-wrap' }); const qCv2 = el('canvas'); qWrap2.appendChild(qCv2);
      qPanel.appendChild(qWrap2);
      const qBtns = el('div', { class: 'ds-quiz-btns' });
      qPanel.appendChild(qBtns);
      const verdict = el('div', { class: 'ds-verdict info' }, 'Tippe auf die passende Schaltung.');
      qPanel.appendChild(verdict);

      const ctxQ1 = setupCanvas(qCv1, 250);
      const ctxQ2 = setupCanvas(qCv2, 220);
      const quiz = { order: [], idx: 0, score: 0, answered: false, tries: 0 };
      function shuffle() { quiz.order = KEYS.slice().sort(() => Math.random() - 0.5); quiz.idx = 0; quiz.score = 0; quiz.answered = false; quiz.tries = 0; }
      shuffle();
      const scoreEl = el('span', { class: 'ds-score' });
      const bNext = el('button', { class: 'btn primary', type: 'button' }, 'Nächste Kurve →');
      bNext.addEventListener('click', () => {
        if (quiz.idx >= KEYS.length - 1) shuffle(); else { quiz.idx++; quiz.answered = false; quiz.tries = 0; }
        verdict.className = 'ds-verdict info'; verdict.textContent = 'Tippe auf die passende Schaltung.';
        renderBtns();
      });
      function renderBtns() {
        qBtns.innerHTML = '';
        KEYS.forEach((k) => {
          const b = el('button', { class: 'btn', type: 'button' }, `(${k})`);
          b.addEventListener('click', () => {
            if (quiz.answered) return;
            const truth = quiz.order[quiz.idx];
            quiz.tries++;
            if (k === truth) {
              quiz.answered = true;
              if (quiz.tries === 1) quiz.score++;
              verdict.className = 'ds-verdict ok';
              verdict.innerHTML = `<b>Richtig: (${truth})</b> — ${EXPLAIN[truth]}`;
              b.classList.add('active');
            } else {
              verdict.className = 'ds-verdict bad';
              const m6 = CIRCUITS[k].model(6, 4).i, mm6 = CIRCUITS[k].model(-6, 4).i;
              verdict.innerHTML = `<b>Nicht (${k}).</b> Bei (${k}) wäre der Strom bei u = +6 V gleich ${m6.toFixed(1)} mA und bei u = −6 V gleich ${mm6.toFixed(1)} mA. Vergleiche das mit den Spitzen der Kurve.`;
            }
            scoreEl.textContent = `Kurve ${quiz.idx + 1}/6 · ${quiz.score} beim ersten Versuch`;
          });
          qBtns.appendChild(b);
        });
        scoreEl.textContent = `Kurve ${quiz.idx + 1}/6 · ${quiz.score} beim ersten Versuch`;
        qBtns.appendChild(scoreEl);
        qBtns.appendChild(bNext);
      }
      renderBtns();

      function qFrame() {
        if (!qCv1.isConnected) return;
        const W = cssW(qCv1);
        ctxQ1.clearRect(0, 0, W, 250);
        const cols = W > 640 ? 3 : 2, rows = Math.ceil(6 / cols);
        const cw = W / cols, ch = 250 / rows;
        KEYS.forEach((k, i) => {
          const cx = (i % cols) * cw, cy = Math.floor(i / cols) * ch;
          drawCircuit(ctxQ1, k, cx + 4, cy + 2, cw - 8, ch - 4, [], { neutral: true, labels: false, title: `(${k})` });
        });
        const W2 = cssW(qCv2);
        ctxQ2.clearRect(0, 0, W2, 220);
        drawTimePlot(ctxQ2, Math.max(0, W2 / 2 - 260), 0, Math.min(W2, 520), 220, quiz.order[quiz.idx], 6, 4, { color: COLORS.fg });
        requestAnimationFrame(qFrame);
      }
      requestAnimationFrame(qFrame);

      // Lösungstabelle
      container.appendChild(el('div', { class: 'table-wrap' }, [
        el('table', {}, [
          el('thead', {}, el('tr', {}, [el('th', {}, 'Schaltung'), el('th', {}, 'u > 0'), el('th', {}, 'u < 0'), el('th', {}, 'Kurve in W22')])),
          el('tbody', {}, [
            el('tr', {}, [el('td', {}, [el('strong', {}, '(a) nur R')]), el('td', {}, 'i = u/R'), el('td', {}, 'i = u/R'), el('td', {}, 'voller Sinus ±6 mA')]),
            el('tr', {}, [el('td', {}, [el('strong', {}, '(b) antiparallel in Serie')]), el('td', {}, 'D1 leitet ab 0.7 V'), el('td', {}, 'D2 leitet ab −0.7 V'), el('td', {}, 'Sinus ±5.3 mA mit Pause beim Nulldurchgang')]),
            el('tr', {}, [el('td', {}, [el('strong', {}, '(c) Diode parallel')]), el('td', {}, 'leitet → u_R = 0.7 V'), el('td', {}, 'sperrt → i = u/R'), el('td', {}, 'oben flach bei 0.7 mA')]),
            el('tr', {}, [el('td', {}, [el('strong', {}, '(d) Diode in Serie')]), el('td', {}, 'leitet: i = (u − 0.7 V)/R'), el('td', {}, 'sperrt → 0'), el('td', {}, 'Halbwelle bis 5.3 mA')]),
            el('tr', {}, [el('td', {}, [el('strong', {}, '(e) Zener parallel')]), el('td', {}, 'ab 4 V: hält 4 V'), el('td', {}, 'ab −0.7 V: leitet vorwärts'), el('td', {}, 'abgeschnitten bei 4 mA und −0.7 mA')]),
            el('tr', {}, [el('td', {}, [el('strong', {}, '(f) gegeneinander in Serie')]), el('td', {}, 'eine sperrt'), el('td', {}, 'die andere sperrt'), el('td', {}, 'i = 0')]),
          ]),
        ]),
      ]));

      // ===================== 3 · Zener-Stabilisator =====================
      container.appendChild(el('h2', {}, [el('span', { class: 'h2-num' }, '3 ·'), 'Zusatzaufgabe: der Zener-Stabilisator']));
      container.appendChild(el('p', {}, 'Wofür braucht man eine Diode, die rückwärts leitet? Um eine Spannung konstant zu halten — auch wenn die Quelle schwankt. Die Zener-Diode liegt parallel zur Last R_L, davor ein Vorwiderstand R_V.'));

      const zPanel = el('div', { class: 'sim-panel ds-panel' });
      container.appendChild(zPanel);
      const zGrid = el('div', { class: 'ds-grid' });
      zPanel.appendChild(zGrid);
      const zmk = (cap, h) => {
        const box = el('div'); box.appendChild(el('div', { class: 'ds-cap' }, cap));
        const wrap = el('div', { class: 'sim-canvas-wrap' }); const cv = el('canvas');
        wrap.appendChild(cv); box.appendChild(wrap); zGrid.appendChild(box);
        return { cv, ctx: setupCanvas(cv, h), h };
      };
      const ZC = zmk('Schaltung', 240);
      const ZP = zmk('Lastspannung U_L in Abhängigkeit von U₀', 240);
      zPanel.appendChild(el('div', { class: 'readout-row' }, [
        readout('U_L', 'zs-ul'), readout('I durch R_V', 'zs-ir'), readout('I durch R_L', 'zs-il'), readout('I durch Z', 'zs-iz'), readout('Zener', 'zs-st'),
      ]));
      const zcg = el('div', { class: 'controls-grid' });
      const sU0 = slider({ id: 'zs-u0', label: 'Quellspannung U₀', min: 0, max: 15, step: 0.1, value: 9, unit: ' V', format: (v) => v.toFixed(1) });
      const sRL = slider({ id: 'zs-rl', label: 'Last R_L', min: 100, max: 2000, step: 10, value: 1000, unit: ' Ω' });
      [sU0, sRL].forEach((s) => zcg.appendChild(s.row));
      zPanel.appendChild(zcg);
      const zmsg = el('div', { class: 'ds-msg' });
      zPanel.appendChild(zmsg);
      const RV = 500, UZS = 5.1;

      function zSolve(U0, RL) {
        const open = U0 * RL / (RV + RL);
        if (open > UZS) {
          const IR = (U0 - UZS) / RV, IL = UZS / RL;
          return { UL: UZS, IR, IL, IZ: IR - IL, on: true, open };
        }
        return { UL: open, IR: U0 / (RV + RL), IL: open / RL, IZ: 0, on: false, open };
      }

      function zFrame() {
        if (!ZC.cv.isConnected) return;
        const U0 = +sU0.input.value, RL = +sRL.input.value;
        const s = zSolve(U0, RL);
        // Schaltung
        { const { cv, ctx, h } = ZC; const W = cssW(cv); ctx.clearRect(0, 0, W, h);
          const x0 = W * 0.12, x1 = W * 0.84, xz = W * 0.58, y0 = 40, y1 = h - 34, ym = (y0 + y1) / 2;
          const d = (a, b, c, e) => drawWire(ctx, a, b, c, e, COLORS.dim, 2);
          d(x0, y0, x0, y1); d(x0, y1, x1, y1); d(x1, y0, x1, y1);
          d(x0, y0, x0 + 40, y0); d(x0 + 110, y0, x1, y0);
          drawResistor(ctx, x0 + 75, y0, 70, COLORS.fg, 'R_V = 500 Ω');
          d(xz, y0, xz, ym - 10); d(xz, ym + 10, xz, y1);
          drawDiode(ctx, xz, ym, 'up', s.on ? COLORS.green : COLORS.mute, true, 10);
          ctx.fillStyle = COLORS.dim; [y0, y1].forEach((yy) => { ctx.beginPath(); ctx.arc(xz, yy, 3, 0, Math.PI * 2); ctx.fill(); });
          const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
          ctx.fillStyle = bg; ctx.fillRect(x1 - 7, ym - 28, 14, 56);
          ctx.strokeStyle = COLORS.fg; ctx.lineWidth = 2; ctx.strokeRect(x1 - 6, ym - 27, 12, 54);
          ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(x0, ym, 16, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = COLORS.fg; ctx.beginPath(); ctx.arc(x0, ym, 16, 0, Math.PI * 2); ctx.stroke();
          ctx.font = '12px ui-monospace, monospace'; ctx.fillStyle = COLORS.fg; ctx.textAlign = 'center';
          ctx.fillText('+', x0, ym - 3); ctx.fillText('−', x0, ym + 11);
          ctx.textAlign = 'right'; ctx.fillStyle = COLORS.cyan; ctx.fillText('U₀', x0 - 22, ym + 4);
          ctx.textAlign = 'left'; ctx.fillStyle = COLORS.fg; ctx.fillText('R_L', x1 + 10, ym - 4);
          ctx.fillStyle = COLORS.green; ctx.fillText('U_L = ' + s.UL.toFixed(2) + ' V', x1 - 40, y1 + 20);
          ctx.fillStyle = s.on ? COLORS.green : COLORS.mute; ctx.fillText('Z (5.1 V)', xz + 14, ym + 4); }
        // Kennlinie U_L(U0)
        { const { cv, ctx, h } = ZP; const W = cssW(cv); ctx.clearRect(0, 0, W, h);
          const x0 = 40, y0 = 12, w = W - 56, hh = h - 40;
          const X = (u) => x0 + u / 15 * w, Y = (u) => y0 + hh - u / 15 * hh;
          ctx.strokeStyle = COLORS.line; ctx.lineWidth = 1; ctx.font = '10px ui-monospace, monospace'; ctx.fillStyle = COLORS.mute;
          for (let v = 0; v <= 15; v += 5) {
            ctx.beginPath(); ctx.moveTo(X(v), y0); ctx.lineTo(X(v), y0 + hh); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(x0, Y(v)); ctx.lineTo(x0 + w, Y(v)); ctx.stroke();
            ctx.textAlign = 'center'; ctx.fillText(String(v), X(v), y0 + hh + 13);
            ctx.textAlign = 'right'; ctx.fillText(String(v), x0 - 5, Y(v) + 3);
          }
          ctx.strokeRect(x0, y0, w, hh);
          ctx.fillStyle = COLORS.dim; ctx.textAlign = 'center'; ctx.fillText('U₀ [V]', x0 + w / 2, h - 4);
          ctx.save(); ctx.translate(11, y0 + hh / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('U_L [V]', 0, 0); ctx.restore();
          // ohne Zener (Spannungsteiler)
          ctx.strokeStyle = COLORS.mute; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.4; ctx.beginPath();
          ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(15), Y(15 * RL / (RV + RL))); ctx.stroke(); ctx.setLineDash([]);
          ctx.strokeStyle = COLORS.green; ctx.lineWidth = 2.6; ctx.beginPath();
          for (let k = 0; k <= 150; k++) { const u = k / 10; const v = zSolve(u, RL).UL; k ? ctx.lineTo(X(u), Y(v)) : ctx.moveTo(X(u), Y(v)); }
          ctx.stroke();
          ctx.fillStyle = COLORS.green; ctx.beginPath(); ctx.arc(X(U0), Y(s.UL), 5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = COLORS.mute; ctx.textAlign = 'left'; ctx.fillText('ohne Zener', X(10), Y(10 * RL / (RV + RL)) - 8); }

        document.getElementById('zs-ul').textContent = s.UL.toFixed(2) + ' V';
        document.getElementById('zs-ir').textContent = (s.IR * 1000).toFixed(1) + ' mA';
        document.getElementById('zs-il').textContent = (s.IL * 1000).toFixed(1) + ' mA';
        document.getElementById('zs-iz').textContent = (s.IZ * 1000).toFixed(1) + ' mA';
        document.getElementById('zs-st').textContent = s.on ? 'leitet' : 'sperrt';
        zmsg.innerHTML = s.on
          ? `Ohne Zener-Diode wären an R_L <b>${s.open.toFixed(2)} V</b> — mehr als U_Z. Also leitet sie und hält <b>U_L = 5.1 V</b>. Der überschüssige Strom fliesst durch die Zener-Diode: I_Z = ${(s.IR * 1000).toFixed(1)} − ${(s.IL * 1000).toFixed(1)} = <b>${(s.IZ * 1000).toFixed(1)} mA</b>.`
          : `Ohne Zener-Diode wären an R_L nur <b>${s.open.toFixed(2)} V</b> — weniger als U_Z = 5.1 V. Also <b>sperrt</b> sie, und es gilt einfach der Spannungsteiler.`;
        requestAnimationFrame(zFrame);
      }
      requestAnimationFrame(zFrame);

      container.appendChild(exampleBox({
        given: [['U₀', '9 V'], ['R_V', '500 Ω'], ['U_Z', '5.1 V'], ['R_L', 'a) 1 kΩ, b) 250 Ω']],
        steps: [
          { text: 'Erst prüfen, ob die Zener-Diode leitet: Spannung an R_L ohne Zener (Spannungsteiler).', formula: 'U_{L,\\text{ohne}} = 9\\,\\text{V}\\cdot\\dfrac{1000}{500+1000} = 6\\,\\text{V} > 5.1\\,\\text{V} \\;\\Rightarrow\\; \\text{Zener leitet}' },
          { text: 'a) Dann gilt U_L = U_Z, und die Ströme folgen aus dem Ohmschen Gesetz.', formula: 'I_{R_V} = \\dfrac{9 - 5.1}{500} = 7.8\\,\\text{mA},\\quad I_L = \\dfrac{5.1}{1000} = 5.1\\,\\text{mA},\\quad I_Z = 2.7\\,\\text{mA}' },
          { text: 'b) Mit R_L = 250 Ω wieder zuerst den Test ohne Zener.', formula: 'U_{L,\\text{ohne}} = 9\\,\\text{V}\\cdot\\dfrac{250}{750} = 3\\,\\text{V} < 5.1\\,\\text{V} \\;\\Rightarrow\\; \\text{Zener sperrt}' },
        ],
        result: { label: 'Ergebnis', value: 'a) U_L = 5.1 V, I_Z = 2.7 mA · b) U_L = 3 V, I_Z = 0' },
      }));

      container.appendChild(el('div', { class: 'callout bad' }, [
        el('span', { class: 'callout-label' }, 'Prüfungsfallen'),
        el('ul', {}, [
          el('li', {}, ['Die Zener-Diode in Durchlassrichtung vergessen: Bei (e) wird die negative Halbwelle bei ', el('strong', {}, '−0.7 V'), ' abgeschnitten, nicht bei −4 V.']),
          el('li', {}, ['Serie und parallel verwechseln: In Serie «frisst» die Diode 0.7 V (Amplitude 5.3 statt 6 mA). Parallel hält sie die Spannung an R fest (Kurve wird flach abgeschnitten).']),
          el('li', {}, ['Beim Zener-Stabilisator zuerst prüfen, ob die Zener-Diode überhaupt leitet — sonst gilt einfach der Spannungsteiler.']),
          el('li', {}, ['Die Diodenrichtung im Symbol: Der Pfeil zeigt die Richtung, in der Strom fliessen ', el('strong', {}, 'darf'), ' (Anode → Kathode).']),
        ]),
      ]));
    },
  });
})();
