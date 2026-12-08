// Kennlinien addieren (Woche 13, Prüfungsaufgabe Summer 21)
// Diode + Widerstand in Serie oder parallel: Die Summenkennlinie entsteht Punkt für Punkt.
// Serie:    gleicher Strom, Spannungen addieren  → horizontal addieren
// Parallel: gleiche Spannung, Ströme addieren    → vertikal addieren
// Diodenmodell wie in Abb. 8a: I_D = I_S (e^{U/(nU_T)} − 1), angepasst an I(0.5 V) ≈ 0.1 A.

(function () {
  const NUT = 0.072;                                   // n·U_T [V] (passt zu Abb. 8a der Prüfung)
  const IS = 0.1 / (Math.exp(0.5 / NUT) - 1);          // ≈ 0.1 mA
  const ID = (U) => IS * (Math.exp(Math.min(U, 2) / NUT) - 1);
  const UDinv = (I) => NUT * Math.log(1 + I / IS);     // nur für I > −I_S
  const AX = { uMin: -1, uMax: 1.5, iMin: -0.1, iMax: 0.1 };

  function injectCSS() {
    if (document.getElementById('ka-style')) return;
    document.head.appendChild(el('style', { id: 'ka-style' }, `
.ka-modes{display:flex;gap:6px;flex-wrap:wrap}
.ka-msg{min-height:44px;margin-top:12px;padding:9px 12px;border-radius:8px;background:var(--bg);border:1px solid var(--line);border-left:4px solid var(--c4);font-size:13.5px;color:var(--fg-dim)}
.ka-msg b{color:var(--fg)}
.ka-panel .rlabel{text-transform:none}
.ka-row2{display:flex;gap:6px;flex-wrap:wrap;margin-left:auto}
`));
  }

  window.PAGES = window.PAGES || [];
  window.PAGES.push({
    id: 'kennlinien-addition',
    category: 'Halbleiter',
    order: 9.3,
    num: '5.4',
    week: 'Woche 13',
    formelsammlung: 'Kap. 8 „pn-Diode", S. 18–19',
    navTitle: 'Kennlinien addieren (S21)',
    title: 'Kennlinien addieren: Diode und Widerstand in Serie oder parallel',
    subtitle: 'In Serie fliesst derselbe Strom — also werden die Spannungen addiert. Parallel liegt dieselbe Spannung an — also werden die Ströme addiert. Klingt simpel, ist aber eine der häufigsten 2-Punkte-Fallen.',
    teaser: 'Die Summenkennlinie aus Summer 21 Punkt für Punkt selbst konstruieren — in Serie und parallel.',

    render(container) {
      injectCSS();

      container.appendChild(el('div', { class: 'callout warn' }, [
        el('span', { class: 'callout-label' }, 'Warum das verwirrt'),
        el('p', {}, ['Wer zwei Kennlinien im selben Diagramm sieht, will sie oft einfach «übereinanderlegen» — also bei gleicher Spannung die Ströme addieren. Das stimmt aber nur ', el('strong', {}, 'parallel'), '. In ', el('strong', {}, 'Serie'), ' fliesst durch beide Bauteile derselbe Strom, und man muss für jeden Strom die beiden Spannungen addieren: ', el('em', {}, 'horizontal'), ' statt vertikal.']),
      ]));

      // ===================== 1 · Konstruktion =====================
      container.appendChild(el('h2', {}, [el('span', { class: 'h2-num' }, '1 ·'), 'Die Summenkurve konstruieren']));
      container.appendChild(el('p', {}, ['Wähle Serie oder parallel und zieh am Regler. Die gestrichelte Linie zeigt, ', el('strong', {}, 'was gleich ist'), ' (in Serie der Strom, parallel die Spannung). Die farbigen Balken zeigen, ', el('strong', {}, 'was addiert wird'), '. Blende die Lösung aus und zeichne die Summenkurve selbst als Spur.']));

      const panel = el('div', { class: 'sim-panel ka-panel' });
      container.appendChild(panel);

      const tb = el('div', { class: 'sim-toolbar' });
      const modes = el('div', { class: 'ka-modes' });
      const bSer = el('button', { class: 'btn', type: 'button' }, 'Serie (wie S21)');
      const bPar = el('button', { class: 'btn', type: 'button' }, 'Parallel');
      modes.appendChild(bSer); modes.appendChild(bPar);
      tb.appendChild(modes);
      const row2 = el('div', { class: 'ka-row2' });
      const bSol = el('button', { class: 'btn', type: 'button' }, 'Lösung ausblenden');
      const bClr = el('button', { class: 'btn', type: 'button' }, 'Spur löschen');
      const bS21 = el('button', { class: 'btn', type: 'button', title: 'R = 10 Ω, Serie' }, 'Werte S21');
      [bSol, bClr, bS21].forEach((b) => row2.appendChild(b));
      tb.appendChild(row2);
      panel.appendChild(tb);

      const wrap = el('div', { class: 'sim-canvas-wrap' });
      const cv = el('canvas'); wrap.appendChild(cv); panel.appendChild(wrap);

      panel.appendChild(el('div', { class: 'legend' }, [
        legendItem(COLORS.cyan, 'Diode', 'line'),
        legendItem(COLORS.amber, 'Widerstand R', 'line'),
        legendItem(COLORS.green, 'Summe (Serie bzw. parallel)', 'line'),
        legendItem(COLORS.violet, 'deine Spur'),
      ]));

      const rr = el('div', { class: 'readout-row' }, [
        readout('gleich', 'ka-r0'), readout('Diode', 'ka-r1'), readout('Widerstand', 'ka-r2'), readout('Summe', 'ka-r3'),
      ]);
      panel.appendChild(rr);

      const cg = el('div', { class: 'controls-grid' });
      const sR = slider({ id: 'ka-R', label: 'Widerstand R', min: 1, max: 100, step: 1, value: 10, unit: ' Ω' });
      const sI = slider({ id: 'ka-I', label: 'Strom I (Serie)', min: 0, max: 0.1, step: 0.001, value: 0.05, unit: ' A', format: (v) => v.toFixed(3) });
      const sU = slider({ id: 'ka-U', label: 'Spannung U (parallel)', min: -1, max: 1.5, step: 0.01, value: 0.35, unit: ' V', format: (v) => v.toFixed(2) });
      [sR, sI, sU].forEach((s) => cg.appendChild(s.row));
      panel.appendChild(cg);
      const msg = el('div', { class: 'ka-msg' });
      panel.appendChild(msg);

      const st = { mode: 'ser', showSol: true, trail: [] };
      const setS = (s, v) => { s.input.value = v; s.input.dispatchEvent(new Event('input')); };

      function syncUI() {
        bSer.classList.toggle('active', st.mode === 'ser');
        bPar.classList.toggle('active', st.mode === 'par');
        sI.row.style.display = st.mode === 'ser' ? '' : 'none';
        sU.row.style.display = st.mode === 'par' ? '' : 'none';
        bSol.textContent = st.showSol ? 'Lösung ausblenden' : 'Lösung zeigen';
      }
      bSer.addEventListener('click', () => { st.mode = 'ser'; st.trail = []; syncUI(); });
      bPar.addEventListener('click', () => { st.mode = 'par'; st.trail = []; syncUI(); });
      bSol.addEventListener('click', () => { st.showSol = !st.showSol; syncUI(); });
      bClr.addEventListener('click', () => { st.trail = []; });
      bS21.addEventListener('click', () => { st.mode = 'ser'; st.trail = []; setS(sR, 10); syncUI(); });
      sR.input.addEventListener('input', () => { st.trail = []; });
      const addTrail = () => {
        const R = +sR.input.value;
        if (st.mode === 'ser') { const I = +sI.input.value; st.trail.push([UDinv(I) + R * I, I]); }
        else { const U = +sU.input.value; st.trail.push([U, ID(U) + U / R]); }
        if (st.trail.length > 400) st.trail.shift();
      };
      sI.input.addEventListener('input', addTrail);
      sU.input.addEventListener('input', addTrail);
      syncUI();

      const H = 380;
      const ctx = setupCanvas(cv, H);

      function axes(W) {
        const pad = { l: 58, r: 18, t: 16, b: 40 };
        const x0 = pad.l, y0 = pad.t, w = W - pad.l - pad.r, h = H - pad.t - pad.b;
        const X = (u) => x0 + (u - AX.uMin) / (AX.uMax - AX.uMin) * w;
        const Y = (i) => y0 + h - (i - AX.iMin) / (AX.iMax - AX.iMin) * h;
        ctx.strokeStyle = COLORS.line; ctx.lineWidth = 1;
        ctx.font = '11px ui-monospace, monospace'; ctx.fillStyle = COLORS.mute;
        for (let u = -1; u <= 1.5001; u += 0.5) {
          ctx.beginPath(); ctx.moveTo(X(u), y0); ctx.lineTo(X(u), y0 + h); ctx.stroke();
          ctx.textAlign = 'center'; ctx.fillText(u.toFixed(1).replace('.0', ''), X(u), y0 + h + 15);
        }
        for (let i = -0.1; i <= 0.1001; i += 0.05) {
          ctx.beginPath(); ctx.moveTo(x0, Y(i)); ctx.lineTo(x0 + w, Y(i)); ctx.stroke();
          ctx.textAlign = 'right'; ctx.fillText(Math.abs(i) < 1e-9 ? '0' : i.toFixed(2), x0 - 6, Y(i) + 4);
        }
        ctx.strokeStyle = COLORS.dim; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(X(0), y0); ctx.lineTo(X(0), y0 + h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x0, Y(0)); ctx.lineTo(x0 + w, Y(0)); ctx.stroke();
        ctx.strokeStyle = COLORS.line; ctx.strokeRect(x0, y0, w, h);
        ctx.fillStyle = COLORS.dim; ctx.textAlign = 'center';
        ctx.fillText('U [V]', x0 + w / 2, H - 6);
        ctx.save(); ctx.translate(14, y0 + h / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('I [A]', 0, 0); ctx.restore();
        return { X, Y, x0, y0, w, h };
      }

      function curve(A, pts, color, width = 2.2, dash) {
        ctx.save();
        ctx.beginPath(); ctx.rect(A.x0, A.y0, A.w, A.h); ctx.clip();
        ctx.strokeStyle = color; ctx.lineWidth = width; if (dash) ctx.setLineDash(dash);
        ctx.beginPath();
        let started = false;
        for (const [u, i] of pts) {
          if (!isFinite(u) || !isFinite(i)) { started = false; continue; }
          const cu = Math.max(AX.uMin - 1, Math.min(AX.uMax + 1, u));
          const ci = Math.max(AX.iMin - 0.05, Math.min(AX.iMax + 0.05, i));
          const px = A.X(cu), py = A.Y(ci);
          if (!started) { ctx.moveTo(px, py); started = true; } else ctx.lineTo(px, py);
        }
        ctx.stroke(); ctx.restore();
      }
      const pt = (A, u, i, color, r = 5) => {
        if (u < AX.uMin || u > AX.uMax || i < AX.iMin || i > AX.iMax) return;
        ctx.fillStyle = color; ctx.beginPath(); ctx.arc(A.X(u), A.Y(i), r, 0, Math.PI * 2); ctx.fill();
      };

      function sumSeries(R) {
        const pts = [];
        for (let k = 160; k >= 1; k--) { const I = -IS * (1 - 10 ** (-k / 16)); pts.push([UDinv(I) + R * I, I]); }
        for (let k = 0; k <= 300; k++) { const I = (k / 300) * 0.14; pts.push([UDinv(I) + R * I, I]); }
        return pts;
      }
      function sumParallel(R) {
        const pts = [];
        for (let k = 0; k <= 400; k++) { const U = AX.uMin + (k / 400) * (AX.uMax - AX.uMin); pts.push([U, ID(U) + U / R]); }
        return pts;
      }

      function draw() {
        if (!cv.isConnected) return;
        const W = cssW(cv);
        ctx.clearRect(0, 0, W, H);
        const A = axes(W);
        const R = +sR.input.value;

        // Einzelkennlinien
        const dPts = [], rPts = [];
        for (let k = 0; k <= 400; k++) {
          const U = AX.uMin + (k / 400) * (AX.uMax - AX.uMin);
          dPts.push([U, ID(U)]); rPts.push([U, U / R]);
        }
        curve(A, rPts, COLORS.amber, 2, [5, 4]);
        curve(A, dPts, COLORS.cyan, 2.4);
        if (st.showSol) curve(A, st.mode === 'ser' ? sumSeries(R) : sumParallel(R), COLORS.green, 3);
        st.trail.forEach(([u, i]) => pt(A, u, i, COLORS.violet, 3));
        if (st.showSol && st.mode === 'ser') {
          ctx.fillStyle = COLORS.green; ctx.font = '11px ui-monospace, monospace'; ctx.textAlign = 'left';
          ctx.fillText('≈ −I_S (Sperrstrom, winzig)', A.X(-0.95), A.Y(0) + 16);
        }

        const r0 = document.getElementById('ka-r0'), r1 = document.getElementById('ka-r1');
        const r2 = document.getElementById('ka-r2'), r3 = document.getElementById('ka-r3');
        r0.previousSibling.textContent = st.mode === 'ser' ? 'gleich: Strom I' : 'gleich: Spannung U';
        r1.previousSibling.textContent = st.mode === 'ser' ? 'U an der Diode' : 'I durch die Diode';
        r2.previousSibling.textContent = st.mode === 'ser' ? 'U am Widerstand' : 'I durch R';
        r3.previousSibling.textContent = st.mode === 'ser' ? 'U gesamt = U_D + U_R' : 'I gesamt = I_D + I_R';

        ctx.save(); ctx.beginPath(); ctx.rect(A.x0, A.y0, A.w, A.h); ctx.clip();
        if (st.mode === 'ser') {
          const I = +sI.input.value;
          const Ud = UDinv(I), Ur = R * I, Us = Ud + Ur;
          // gleicher Strom: waagrechte Linie
          ctx.strokeStyle = COLORS.dim; ctx.setLineDash([4, 4]); ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(A.x0, A.Y(I)); ctx.lineTo(A.x0 + A.w, A.Y(I)); ctx.stroke(); ctx.setLineDash([]);
          // Balken: Spannungen aneinanderhängen (knapp unter der Linie)
          const yb = A.Y(I) + 9;
          ctx.lineWidth = 6; ctx.lineCap = 'butt';
          ctx.strokeStyle = COLORS.cyan; ctx.beginPath(); ctx.moveTo(A.X(0), yb); ctx.lineTo(A.X(Ud), yb); ctx.stroke();
          ctx.strokeStyle = COLORS.amber; ctx.beginPath(); ctx.moveTo(A.X(Ud), yb); ctx.lineTo(A.X(Us), yb); ctx.stroke();
          ctx.restore();
          pt(A, Ud, I, COLORS.cyan); pt(A, Ur, I, COLORS.amber); pt(A, Us, I, COLORS.green, 6);
          r0.textContent = I.toFixed(3) + ' A';
          r1.textContent = Ud.toFixed(2) + ' V'; r2.textContent = Ur.toFixed(2) + ' V'; r3.textContent = Us.toFixed(2) + ' V';
          msg.innerHTML = `Bei <b>I = ${(I * 1000).toFixed(0)} mA</b> braucht die Diode <b>${Ud.toFixed(2)} V</b> und der Widerstand <b>${R} Ω · ${(I * 1000).toFixed(0)} mA = ${Ur.toFixed(2)} V</b>. Zusammen: <b>U = ${Us.toFixed(2)} V</b> → das ist der grüne Punkt. ` +
            (I > 0.03 ? 'Die Diodenspannung ändert sich kaum noch — jedes zusätzliche Volt landet am Widerstand. Darum wird die Summe eine Gerade mit Steigung 1/R.' : 'Bei kleinen Strömen liegt fast die ganze Spannung an der Diode.');
        } else {
          const U = +sU.input.value;
          const Id = ID(U), Ir = U / R, Is = Id + Ir;
          ctx.strokeStyle = COLORS.dim; ctx.setLineDash([4, 4]); ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(A.X(U), A.y0); ctx.lineTo(A.X(U), A.y0 + A.h); ctx.stroke(); ctx.setLineDash([]);
          const xb = A.X(U) + 9;
          const cl = (i) => Math.max(AX.iMin - 0.05, Math.min(AX.iMax + 0.05, i));
          ctx.lineWidth = 6;
          ctx.strokeStyle = COLORS.amber; ctx.beginPath(); ctx.moveTo(xb, A.Y(0)); ctx.lineTo(xb, A.Y(cl(Ir))); ctx.stroke();
          ctx.strokeStyle = COLORS.cyan; ctx.beginPath(); ctx.moveTo(xb, A.Y(cl(Ir))); ctx.lineTo(xb, A.Y(cl(Is))); ctx.stroke();
          ctx.restore();
          pt(A, U, Id, COLORS.cyan); pt(A, U, Ir, COLORS.amber); pt(A, U, Is, COLORS.green, 6);
          const f = (i) => (Math.abs(i) >= 1 ? i.toFixed(1) : i.toFixed(3)) + ' A';
          r0.textContent = U.toFixed(2) + ' V';
          r1.textContent = f(Id); r2.textContent = f(Ir); r3.textContent = f(Is);
          msg.innerHTML = `Bei <b>U = ${U.toFixed(2)} V</b> fliessen durch die Diode <b>${f(Id)}</b> und durch R <b>${f(Ir)}</b>. Zusammen: <b>I = ${f(Is)}</b>. ` +
            (U < 0.3 ? 'Die Diode sperrt hier praktisch — der ganze Strom fliesst durch R.' : 'Die Diode leitet und übernimmt immer mehr Strom: Parallel bestimmt das Bauteil mit dem <b>grösseren</b> Strom.');
        }
        requestAnimationFrame(draw);
      }
      requestAnimationFrame(draw);

      container.appendChild(el('div', { class: 'callout info' }, [
        el('span', { class: 'callout-label' }, 'Was du sehen solltest'),
        el('ul', {}, [
          el('li', {}, [el('strong', {}, 'Serie:'), ' Für U < 0 sperrt die Diode, und es fliesst nur der winzige Sperrstrom −I_S — egal, wie viel Strom R allein zulassen würde. In Serie bestimmt das Bauteil, das ', el('strong', {}, 'weniger'), ' Strom durchlässt.']),
          el('li', {}, [el('strong', {}, 'Serie, U > 0.5 V:'), ' Die Summe ist eine Gerade parallel zur Widerstandsgeraden, aber um ≈ 0.5 V nach rechts verschoben. Steiler als 1/R kann sie nie werden.']),
          el('li', {}, [el('strong', {}, 'Parallel:'), ' Für U < 0 fliesst der Strom einfach durch R. Für U > 0.5 V übernimmt die Diode — die Summe schiesst nach oben. Parallel bestimmt das Bauteil, das ', el('strong', {}, 'mehr'), ' Strom durchlässt.']),
        ]),
      ]));

      // ===================== 2 · Regel =====================
      container.appendChild(el('h2', {}, [el('span', { class: 'h2-num' }, '2 ·'), 'Die Regel']));
      container.appendChild(el('div', { class: 'table-wrap' }, [
        el('table', {}, [
          el('thead', {}, el('tr', {}, [el('th', {}, ''), el('th', {}, 'Serie'), el('th', {}, 'Parallel')])),
          el('tbody', {}, [
            el('tr', {}, [el('td', {}, [el('strong', {}, 'Was ist gleich?')]), el('td', {}, 'der Strom I'), el('td', {}, 'die Spannung U')]),
            el('tr', {}, [el('td', {}, [el('strong', {}, 'Was wird addiert?')]), el('td', {}, 'die Spannungen: U = U_D(I) + R·I'), el('td', {}, 'die Ströme: I = I_D(U) + U/R')]),
            el('tr', {}, [el('td', {}, [el('strong', {}, 'Im Diagramm')]), el('td', {}, 'horizontal addieren (nach rechts schieben)'), el('td', {}, 'vertikal addieren (nach oben schieben)')]),
            el('tr', {}, [el('td', {}, [el('strong', {}, 'Wer bestimmt?')]), el('td', {}, 'das Bauteil mit dem kleineren Strom'), el('td', {}, 'das Bauteil mit dem grösseren Strom')]),
          ]),
        ]),
      ]));
      container.appendChild(el('div', { class: 'callout ok' }, [
        el('span', { class: 'callout-label' }, 'Merksatz für die Serie'),
        el('p', {}, [el('strong', {}, '«Die Diode bestimmt, ob Strom fliesst. Der Widerstand bestimmt, wie viel.»')]),
      ]));

      // ===================== 3 · Prüfungsaufgabe =====================
      container.appendChild(el('h2', {}, [el('span', { class: 'h2-num' }, '3 ·'), 'Prüfungsaufgabe Summer 21']));
      container.appendChild(el('p', {}, 'Eine Diode (Kennlinie wie oben) und ein 10-Ω-Widerstand sind in Serie geschaltet. Skizziere qualitativ den Strom I in Abhängigkeit der Spannung U (2 Punkte).'));
      container.appendChild(exampleBox({
        given: [['Diode', 'Kennlinie Abb. 8a'], ['R', '10 Ω'], ['Schaltung', 'Serie'], ['gesucht', 'I(U)']],
        steps: [
          { text: 'Serie → gleicher Strom, Spannungen addieren. Für einige Ströme die Diodenspannung ablesen und R·I dazuzählen.', formula: 'U = U_D(I) + R\\cdot I' },
          'I = 0 → U = 0 (Nulldurchgang).  I = 0.01 A → U ≈ 0.3 V + 0.1 V = 0.4 V.  I = 0.05 A → U ≈ 0.45 V + 0.5 V = 0.95 V.  I = 0.1 A → U ≈ 0.5 V + 1.0 V = 1.5 V.',
          'U < 0: Die Diode sperrt, es fliesst nur −I_S (die Kurve liegt ganz knapp unter null).',
          'Für U > 0.5 V: Gerade mit Steigung 1/R = 0.1 A/V, um ≈ 0.5 V nach rechts verschoben.',
        ],
        result: { label: 'Skizze', value: 'durch (0|0), weicher Knick, Gerade bis (1.5 V | 0.1 A)' },
      }));
      container.appendChild(el('div', { class: 'table-wrap' }, [
        el('table', {}, [
          el('thead', {}, el('tr', {}, [el('th', {}, 'Bewertung (offizielle Lösung)'), el('th', {}, 'Punkte'), el('th', {}, 'Warum?')])),
          el('tbody', {}, [
            el('tr', {}, [el('td', {}, 'Sperrstrom −I_S für U < 0'), el('td', {}, '0.5'), el('td', {}, 'In Serie lässt die sperrende Diode nur I_S durch.')]),
            el('tr', {}, [el('td', {}, 'Nulldurchgang'), el('td', {}, '0.5'), el('td', {}, 'Ohne Spannung kein Strom.')]),
            el('tr', {}, [el('td', {}, 'linear für U > 0.5 V'), el('td', {}, '0.5'), el('td', {}, 'Die Diode hält ≈ 0.5 V, der Rest fällt an R ab.')]),
            el('tr', {}, [el('td', {}, 'Vorwärtsspannung sichtbar'), el('td', {}, '0.5'), el('td', {}, 'Die Gerade ist gegenüber R um ≈ 0.5 V verschoben.')]),
          ]),
        ]),
      ]));

      container.appendChild(el('div', { class: 'callout bad' }, [
        el('span', { class: 'callout-label' }, 'Prüfungsfallen'),
        el('ul', {}, [
          el('li', {}, ['In Serie die Ströme addieren (vertikal) — das ist die Parallel-Regel. Dann käme für U < 0 ein grosser negativer Strom heraus, obwohl die Diode sperrt.']),
          el('li', {}, ['Die Summenkurve steiler zeichnen als die Diode: In Serie wird die Kurve durch R immer ', el('strong', {}, 'flacher'), ', nie steiler.']),
          el('li', {}, ['Den Knick bei genau 0.7 V zeichnen: Bei dieser Diode beginnt der Strom schon ab ≈ 0.2–0.3 V langsam zu steigen. Lies die Werte aus der gegebenen Kennlinie ab.']),
        ]),
      ]));
    },
  });
})();
