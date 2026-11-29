// PVK-Seite: Skript zum Herunterladen, Kochrezepte pro Aufgabentyp, passende Visualisierungen.
// Die PDFs liegen im Ordner pvk/ neben index.html. Neue Version hochladen = Datei ersetzen und
// unten STAND anpassen.

(function () {
  const STAND = '28.11.2026';

  const DOWNLOADS = [
    {
      file: 'pvk/skript_ueben.pdf',
      title: 'Skript üben',
      tag: 'empfohlen zum Üben',
      text: 'Theorie und Herleitungen ausgeschrieben, die Prüfungsaufgaben mit leeren Kästen zum Selberrechnen. Alle Lösungen stehen gesammelt im Anhang — jeder Kasten ist mit seiner Lösung verlinkt.',
    },
    {
      file: 'pvk/skript_lesen.pdf',
      title: 'Skript lesen',
      tag: 'zum Nachschlagen',
      text: 'Gleicher Inhalt, aber die Lösung steht direkt unter jeder Aufgabe. Gut zum Nacharbeiten und Wiederholen.',
    },
  ];

  // Kochrezepte aus dem Skript (Anhang B), nach Kapitel; links = passende Seiten dieser Website
  const KAPITEL = [
    {
      name: 'Elektrostatik, Kondensatoren und Strömungsfeld', links: ['efeld'],
      rezepte: [
        { t: 'Feldbild skizzieren', s: [
          'Ladungen und Leiter markieren. Wo sitzt welche Ladung (Influenz)?',
          'Linien von $+$ nach $-$, nie kreuzen.',
          'Auf Leiteroberflächen **senkrecht**, im Leiter $\\vec E = 0$.',
          'Aussen: Gesamtladung bestimmt das Feld (wie Punktladung).'] },
        { t: 'Feld, Potential, Kapazität mit Gauss', s: [
          'Symmetrie wählen: Kugel, Zylinder, Platte.',
          'Gaussfläche durch den gesuchten Punkt, $Q_{\\text{innen}}$ bestimmen.',
          '$D\\cdot A = Q_{\\text{innen}}$, dann $E = D/\\varepsilon$.',
          '$U = \\int\\vec E\\cdot\\mathrm{d}\\vec s$ zwischen den Leitern, $C = Q/U$.'] },
        { t: 'Widerstand eines Körpers (Strömungsfeld)', s: [
          'Gleich wie Kapazität rechnen, $\\varepsilon \\to \\kappa$, $Q \\to I$.',
          'Oder Trick: $R = \\varepsilon/(\\kappa C)$ bei gleicher Geometrie.'] },
      ],
    },
    {
      name: 'Gleichstromnetzwerke', links: ['kirchhoff'],
      rezepte: [
        { t: 'Netzwerk vereinfachen / $R_{\\mathrm{in}}$', s: [
          'DC: $C$ offen, $L$ Kurzschluss.',
          'Knoten mit gleichem Potential färben, Kurzschlüsse zusammenziehen.',
          'Neu zeichnen, von innen nach aussen zusammenfassen.',
          'Kontrolle: $R_{\\mathrm{in}}$ liegt zwischen kleinstem und Summe.'] },
        { t: 'Ersatzquelle (Thévenin/Norton)', s: [
          'Last entfernen, Klemmen A, B markieren.',
          '$R_i$: Quellen aus ($U$ kurz, $I$ offen), Widerstand A–B.',
          '$U_{\\mathrm{LL}}$ (offen) **oder** $I_{\\mathrm K}$ (kurz) rechnen.',
          '$U_{\\mathrm{LL}} = R_i I_{\\mathrm K}$ als Kontrolle.'] },
        { t: 'Superposition', s: [
          'Je eine Quelle aktiv, alle anderen aus.',
          'Teilgrösse mit Teilern berechnen.',
          'Mit Vorzeichen addieren (gleiche Zählpfeile!).'] },
        { t: 'Leistung und Wirkungsgrad', s: [
          'Quelle als Ersatzquelle schreiben.',
          '$P_{\\mathrm L} = I^2R_{\\mathrm L}$, $\\eta = P_{\\mathrm L}/P_{\\text{Quelle}}$.',
          '$P_{\\max}$ bei $R_{\\mathrm L} = R_i$.'] },
      ],
    },
    {
      name: 'Magnetostatik und magnetische Kreise', links: ['lorentzkraft'],
      rezepte: [
        { t: 'Lorentzkraft (MC)', s: [
          '$\\vec B$ am Ort bestimmen (Rechte-Hand-Regel, Beträge addieren).',
          '$\\vec F = Q\\vec v\\times\\vec B$ bzw. $I\\vec l\\times\\vec B$ komponentenweise.',
          'Vorzeichen der Ladung nicht vergessen.'] },
        { t: 'Magnetischer Kreis / Induktivität', s: [
          'Kern in Stücke teilen, $R_m = l/(\\mu_0\\mu_r A)$; $\\mu_r\\to\\infty$: $R_m = 0$.',
          'Ersatzschaltbild: $\\Theta = NI$ als Quelle, $R_m$ wie Widerstände.',
          '$\\Phi = \\Theta/R_{m,\\text{ges}}$, $B = \\Phi/A$.',
          '$L = N^2/R_{m,\\text{ges}}$, $M = N_1N_2/R_m$ (gemeinsamer Pfad).'] },
      ],
    },
    {
      name: 'Induktion, Induktivität und Transformator', links: ['induktion', 'gegeninduktion', 'transformator', 'punktregel', 'rc-glied'],
      rezepte: [
        { t: 'Bewegte oder rotierende Schleife', s: [
          'Positive Flussrichtung festlegen → Umlaufsinn (Rechte Hand).',
          '$\\Phi(t) = \\int\\vec B\\cdot\\mathrm{d}\\vec A$ (nur Fläche im Feld).',
          '$u = -\\mathrm{d}\\Phi/\\mathrm{d}t$, $i = u/R$.',
          'Kraft $i\\vec l\\times\\vec B$ nur auf Stücke im Feld; Lenz prüfen.'] },
        { t: 'Transformator-Vorzeichen', s: [
          'Punkte bzw. Wickelsinn bestimmen.',
          'Standard: Ströme in den Punkt, Spannungspfeile vom Punkt weg.',
          'Jeder Unterschied: Vorzeichen wechseln.',
          '$R\' = \\ddot u^2 R$ für die Primärseite.'] },
        { t: 'Schaltvorgang', s: [
          'Vor dem Schalten: $L$ kurz, $C$ offen → $i_L(0)$, $u_C(0)$.',
          'Diese Grössen sind stetig, alles andere darf springen.',
          'Endzustand, $\\tau = L/R$ bzw. $RC$ ($R$ aus Sicht von $L$/$C$).',
          'Ideale Quelle direkt an $L$/$C$: lineare Rampe.'] },
      ],
    },
    {
      name: 'Wechselstrom', links: ['zeigerdiagramm', 'zeiger-baukasten', 'schaltungs-baukasten', 'filter'],
      rezepte: [
        { t: 'Übertragungsfunktion und Filtertyp', s: [
          'Impedanzen hinschreiben, Spannungsteiler aufstellen.',
          'Doppelbrüche mit $j\\omega C$ bzw. $(1+j\\omega RC)$ erweitern.',
          'In die verlangte Form bringen (sonst Punktabzug).',
          '$\\omega\\to0$ und $\\omega\\to\\infty$ → TP, HP, BP oder Bandsperre.'] },
        { t: 'Zeigerdiagramm', s: [
          'Mit der gemeinsamen Grösse starten (parallel: $u$, Serie: $i$).',
          '$R$: parallel, $L$: $+90^\\circ$, $C$: $-90^\\circ$ zum Strom.',
          'Pfeile aneinanderhängen (Knoten- und Maschenregel), beschriften.'] },
        { t: 'Mittelwert, Effektivwert, Leistung', s: [
          'Periode $T$ ablesen, Kurve stückweise aufschreiben.',
          '$\\bar u = \\frac1T\\int u\\,\\mathrm{d}t$, $U_{\\mathrm{eff}}^2 = \\frac1T\\int u^2\\,\\mathrm{d}t$.',
          '$\\underline S = \\frac12\\underline{\\hat u}\\,\\underline{\\hat\\imath}^*$; $P = \\mathrm{Re}$, $Q = \\mathrm{Im}$.'] },
      ],
    },
    {
      name: 'Halbleiter und Dioden', links: ['halbleiter'],
      rezepte: [
        { t: 'Diodenschaltung / Kennlinie', s: [
          'Modell wählen: sperrt ($I=0$) oder leitet ($U_D$ fest, Zener $U_Z$).',
          'Zustand annehmen, rechnen, Annahme prüfen.',
          'Serie: Kennlinien horizontal addieren.',
          'Zuordnung: erst eindeutige Fälle (voller Sinus, null).'] },
      ],
    },
  ];

  // Text mit $...$ (KaTeX) und **fett** in HTML umwandeln
  function rich(text) {
    const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return text.split(/(\$[^$]+\$)/).map((part) => {
      if (part.startsWith('$') && part.endsWith('$') && part.length > 1) {
        const tex = part.slice(1, -1);
        if (window.katex) {
          try { return katex.renderToString(tex, { throwOnError: false, strict: false }); } catch (e) { /* fällt auf Text zurück */ }
        }
        return esc(tex);
      }
      return esc(part).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    }).join('');
  }

  function injectCSS() {
    if (document.getElementById('pvk-style')) return;
    const css = `
.pvk-dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;margin:12px 0 6px}
.pvk-dl-card{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:16px 18px;display:flex;flex-direction:column;gap:8px}
.pvk-dl-card h3{margin:0;font-size:18px}
.pvk-dl-tag{font:600 11px var(--mono);text-transform:uppercase;letter-spacing:.06em;color:var(--c2)}
.pvk-dl-card p{margin:0;color:var(--fg-dim);font-size:14px;flex:1}
.pvk-dl-btn{align-self:flex-start;text-decoration:none;display:inline-flex;gap:8px;align-items:center}
.pvk-kap{margin:18px 0 8px}
.pvk-kap-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px 14px;margin-bottom:8px}
.pvk-kap-head h3{margin:0;font-size:16px}
.pvk-kap-num{font:600 12px var(--mono);color:var(--fg-mute)}
.pvk-links{display:flex;flex-wrap:wrap;gap:6px}
.pvk-link{font:600 12px var(--sans);text-decoration:none;color:var(--fg);background:var(--panel-2);border:1px solid var(--line-2);border-radius:999px;padding:4px 10px}
.pvk-link:hover{border-color:var(--c2);color:var(--c2)}
.pvk-rez{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px}
.pvk-card{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:12px 14px}
.pvk-card h4{margin:0 0 6px;font-size:14.5px;color:var(--c1)}
.pvk-card ol{margin:0;padding-left:20px}
.pvk-card li{font-size:13.5px;margin:3px 0;color:var(--fg)}
.pvk-card .katex{font-size:1.02em}
`;
    document.head.appendChild(el('style', { id: 'pvk-style' }, css));
  }

  window.PAGES = window.PAGES || [];
  window.PAGES.push({
    id: 'pvk',
    category: 'PVK',
    order: 0.5,
    num: 'PVK',
    week: 'Prüfungsvorbereitung',
    navTitle: 'Skript & Kochrezepte',
    title: 'PVK Elektrotechnik I: Skript und Kochrezepte',
    subtitle: 'Alles für die Prüfungsvorbereitung an einem Ort: das PVK-Skript zum Herunterladen, das Vorgehen für jeden Aufgabentyp und die passenden Simulationen auf dieser Website.',
    teaser: 'PVK-Skript herunterladen, Kochrezepte pro Aufgabentyp, passende Simulationen.',

    render(container) {
      injectCSS();

      // 1) Downloads
      container.appendChild(el('h2', {}, [el('span', { class: 'h2-num' }, '1 ·'), 'Skript herunterladen']));
      const dl = el('div', { class: 'pvk-dl' });
      DOWNLOADS.forEach((d) => {
        const name = d.file.split('/').pop();
        dl.appendChild(el('div', { class: 'pvk-dl-card' }, [
          el('span', { class: 'pvk-dl-tag' }, d.tag),
          el('h3', {}, d.title),
          el('p', {}, d.text),
          el('a', { class: 'btn primary pvk-dl-btn', href: d.file, download: name, target: '_blank', rel: 'noopener' }, '⬇ PDF herunterladen'),
        ]));
      });
      container.appendChild(dl);
      container.appendChild(el('p', { class: 'note' }, `Stand: ${STAND}. Tipp: Erst die Aufgabe im leeren Kasten rechnen, dann über den Link im Kasten die Lösung im Anhang anschauen.`));

      // 2) Kochrezepte + passende Seiten
      container.appendChild(el('h2', {}, [el('span', { class: 'h2-num' }, '2 ·'), 'Kochrezepte pro Aufgabentyp']));
      container.appendChild(el('p', {}, 'Für jeden Aufgabentyp, der regelmässig an der Prüfung kommt, das Vorgehen in wenigen Schritten (wie im Anhang B des Skripts). Bei jedem Kapitel findest du die Simulationen auf dieser Website, mit denen du das Thema interaktiv üben kannst.'));

      const pageById = (id) => (window.PAGES || []).find((p) => p.id === id);
      KAPITEL.forEach((k, i) => {
        const box = el('div', { class: 'pvk-kap' });
        const head = el('div', { class: 'pvk-kap-head' }, [
          el('span', { class: 'pvk-kap-num' }, 'Kapitel ' + (i + 1)),
          el('h3', {}, k.name),
        ]);
        const links = el('div', { class: 'pvk-links' });
        k.links.forEach((id) => {
          const p = pageById(id);
          if (!p) return;
          links.appendChild(el('a', { class: 'pvk-link', href: '#' + p.id }, '▶ ' + p.num + ' ' + (p.navTitle || p.title)));
        });
        if (links.childNodes.length) head.appendChild(links);
        box.appendChild(head);
        const grid = el('div', { class: 'pvk-rez' });
        k.rezepte.forEach((r) => {
          const ol = el('ol', {});
          r.s.forEach((s) => ol.appendChild(el('li', { html: rich(s) })));
          grid.appendChild(el('div', { class: 'pvk-card' }, [el('h4', { html: rich(r.t) }), ol]));
        });
        box.appendChild(grid);
        container.appendChild(box);
      });

      container.appendChild(el('div', { class: 'callout info', style: 'margin-top:22px' }, [
        el('span', { class: 'callout-label' }, 'An der Prüfung'),
        el('p', {}, 'Die offizielle Formelsammlung bekommst du an der Prüfung, ein Taschenrechner ist nicht erlaubt. Rechne deshalb beim Üben mit Brüchen und Wurzeln statt mit Dezimalzahlen.'),
      ]));
    },
  });
})();
