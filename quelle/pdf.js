/* ===== Rechnungsblatt: ein Aufbau, zwei Ausgaben (Vorschau als SVG und PDF), damit beides gleich aussieht. Maße in mm ===== */
const PT = 0.352778, PAPIER = [253, 236, 240]; /* das ganze Blatt gleichmäßig zartrosa */
[['400', CR], ['700', CB]].forEach(([weight, d]) => { const f = new FontFace('Carlito', b64d(d), { weight }); document.fonts.add(f); f.load(); });
function neuesPdf() {
  const d = new jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
  d.addFileToVFS('r.ttf', CR); d.addFont('r.ttf', 'Carlito', 'normal'); d.addFileToVFS('b.ttf', CB); d.addFont('b.ttf', 'Carlito', 'bold');
  return d;
}
let messer = null;
function umbruch(t, breite, g = 10) { messer = messer || neuesPdf(); messer.setFont('Carlito', 'normal'); messer.setFontSize(g); return t.split('\n').flatMap((z) => (z.trim() ? messer.splitTextToSize(z, breite) : [''])); }
function breite(t, g, fett) { messer = messer || neuesPdf(); messer.setFont('Carlito', fett ? 'bold' : 'normal'); messer.setFontSize(g); return messer.getTextWidth(String(t || '')); }
function blatt(r) {
  const f = r.absender || firma(), k = r.kunde || {}, S = [], L = 18, R = 192, storno = r.art === 'storno'; let s, y;
  const T = (x, yy, t, o = {}) => s.push(Object.assign({ x, y: yy, t: String(t == null ? '' : t), g: 10 }, o));
  const seite = () => { s = []; S.push(s); y = 24; };
  const SP = [L + 2, 95, 121, 143, 161, R - 2]; /* Bezeichnung, Datum, Einzelpreis, Menge, Einheit, Betrag */
  const wochen = r.pos.some((p) => p.kw), P = wochen ? [...r.pos].sort((a, b) => (a.kw < b.kw ? -1 : a.kw > b.kw ? 1 : 0)) : r.pos;
  const kopf = () => {
    const yy = y + 4.8;
    T(SP[0], yy, 'Bezeichnung', { b: 1 }); T(SP[1], yy, wochen ? 'Woche' : 'Datum', { b: 1, a: 'middle' }); T(SP[2], yy, 'Einzelpreis (€)', { b: 1, a: 'middle' }); T(SP[3], yy, 'Menge', { b: 1, a: 'middle' }); T(SP[4], yy, 'Einheit', { b: 1, a: 'middle' }); T(SP[5], yy, 'Betrag', { b: 1, a: 'end' });
    s.push({ linie: 1, x: L, y: y + 7, x2: R }); y += 8;
  };
  seite();
  s.push({ logo: 1, x: R - 66, y: 20, w: 66, h: 38 });
  T(L, 46, [f.name, f.strasse, (f.plz + ' ' + f.ort).trim()].filter(Boolean).join('  ·  '), { g: 8 });
  T(L, 56, 'An:');
  [k.name || 'Name', k.zusatz, k.strasse, ((k.plz || '') + ' ' + (k.ort || '')).trim(), k.land].filter(Boolean).forEach((z, i) => T(L, 61 + i * 4.9, z, k.name ? {} : { hell: 1 }));
  [['Kundennummer:', k.nr || ''], ['Leistungsdatum:', 's.u.'], ['Rechnungsdatum:', dat(r.datum)], ['Rechnungsnummer:', r.nr || naechsteNr()]].forEach(([a, b], i) => { const x = L + 21.75 + i * 43.5; T(x, 88, a, { b: 1, a: 'middle' }); T(x, 93, b, { a: 'middle' }); });
  T(L, 105, storno ? 'Stornorechnung zu Rechnung Nr. ' + r.stornoNr + ' vom ' + dat(r.stornoDatum) : 'Rechnung', { b: 1, g: 12 });
  y = 112; kopf();
  for (const p of P) {
    const z = umbruch(p.text || "", 62), h = Math.max(z.length, p.kw ? 2 : 1) * 4.6 + 1.8; if (y + h > 252) { seite(); kopf(); }
    z.forEach((t, i) => T(SP[0], y + 4.2 + i * 4.6, t)); const yy = y + 4.2;
    if (p.kw) { T(SP[1], yy, 'KW ' + kwNr(p.kw), { a: 'middle' }); T(SP[1], yy + 4.1, kwZeit(p.kw, '–'), { a: 'middle', g: 8 }); } else T(SP[1], yy, dat(p.datum), { a: 'middle' }); T(SP[2], yy, euro(p.preis || 0), { a: 'middle' }); T(SP[3], yy, zahl(p.menge), { a: 'middle' }); T(SP[4], yy, p.einheit || '', { a: 'middle' }); T(SP[5], yy, euro(betrag(p)), { a: 'end' }); y += h;
  }
  if (y > 250) seite();
  s.push({ linie: 1, x: 136, y: y + .4, x2: R }); T(138, y + 4.6, 'Rechnungsbetrag', { b: 1 }); T(SP[5], y + 4.6, euro(summe(r)), { b: 1, a: 'end' }); y += 18;
  const txt = umbruch(storno ? 'Hiermit storniere ich die oben genannte Rechnung vollständig. Sie muss nicht bezahlt werden.\n\nMit den liebsten Grüßen\n' + f.name : rText(r), R - L);
  for (const z of txt) { if (y > 258) seite(); T(L, y, z); y += 4.9; }
  y += 7; if (y > 260) seite();
  T(L, y, 'Im ausgewiesenen Rechnungsbetrag ist gemäß §19 UStG keine Umsatzsteuer enthalten.', { g: 8 });
  S.forEach((_, i) => {
    s = S[i]; s.push({ linie: 1, x: L, y: 270, x2: R });
    const sp = [[[f.inhaber || f.name], [f.strasse], [(f.plz + ' ' + f.ort).trim()]], [['BIC / SWIFT', 1], [f.bic], [f.bank]], [['Kontonummer / IBAN', 1], [f.iban.replace(/\s/g, '').replace(/(.{4})(?=.)/g, '$1 ')], [f.steuernr ? (/^DE/i.test(f.steuernr) ? 'USt-IdNr.: ' : 'Steuernummer: ') + f.steuernr : '']], [[f.tel ? 'Tel.: ' + f.tel : ''], [f.mail], [f.web]]];
    /* Spalten nach ihrer echten Breite setzen, dazwischen überall derselbe Abstand, rechts das kleine Logo */
    const LB = 21, LH = LB * 250 / 434; let g = 8, br, luecke;
    for (;; g -= .5) { br = sp.map((z) => Math.max(...z.map(([t, b]) => breite(t, g, b)))); luecke = (R - L - LB - br.reduce((a, b) => a + b, 0)) / 4; if (luecke >= 5 || g <= 6) break; }
    let x = L; sp.forEach((z, c) => { z.forEach(([t, b], n) => T(x, 276.5 + n * 4.6, t, { g, b })); x += br[c] + luecke; });
    s.push({ logo: 1, x: R - LB, y: 280 - LH / 2, w: LB, h: LH });
    if (S.length > 1) T(R, 292, 'Seite ' + (i + 1) + ' von ' + S.length, { g: 8, a: 'end' });
  });
  return S;
}
function vorschau(r) {
  const N = 'http://www.w3.org/2000/svg', el = (n, a, t) => { const e = document.createElementNS(N, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; return e; };
  const box = document.createElement('div'); box.className = 'blaetter'; box.setAttribute('role', 'img'); box.setAttribute('aria-label', 'Vorschau der Rechnung');
  for (const s of blatt(r)) {
    const v = el('svg', { viewBox: '0 0 210 297', class: 'blatt' });
    for (const o of s) v.append(o.linie ? el('line', { x1: o.x, x2: o.x2, y1: o.y, y2: o.y, stroke: '#000', 'stroke-width': .25 }) : o.logo ? el('image', { x: o.x, y: o.y, width: o.w, height: o.h, href: LOGO }) : el('text', { x: o.x, y: o.y, 'font-size': o.g * PT, 'font-weight': o.b ? 700 : 400, 'text-anchor': o.a || 'start', fill: o.hell ? '#999' : '#000' }, o.t));
    box.append(v);
  }
  return box;
}
function pdfDatei(r) {
  const d = neuesPdf(); d.setProperties({ title: dateiname(r).slice(0, -4), author: (r.absender || firma()).name });
  blatt(r).forEach((s, i) => { if (i) d.addPage(); d.setFillColor(...PAPIER); d.rect(-2, -2, 214, 301, 'F'); for (const o of s) {
    if (o.linie) { d.setLineWidth(.25); d.line(o.x, o.y, o.x2, o.y); } else if (o.logo) d.addImage(LOGO, 'PNG', o.x, o.y, o.w, o.h, 'logo', 'FAST');
    else if (o.t) { d.setFont('Carlito', o.b ? 'bold' : 'normal'); d.setFontSize(o.g); d.text(o.t, o.x, o.y, { align: o.a === 'middle' ? 'center' : o.a === 'end' ? 'right' : 'left' }); }
  } });
  return new File([d.output('blob')], dateiname(r), { type: 'application/pdf' });
}
