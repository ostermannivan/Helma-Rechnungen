/* ===== Oberfläche ===== */
const $ = (s) => document.querySelector(s);
function h(tag, a, ...kinder) {
  const [n, ...kl] = tag.split('.'), e = document.createElement(n || 'div'); if (kl.length) e.className = kl.join(' ');
  if (n === 'button') e.type = 'button';
  for (const k in a || {}) { const v = a[k]; if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...kinder.flat(9).filter((x) => x != null && x !== false)); return e;
}
const SYM = { r: 'M6 3h9l4 4v14H6zM9 11h7M9 15h7', k: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.5-6 8-6s8 2 8 6', a: 'M4 4h8l8 8-8 8-8-8zM8 8h.01', m: 'M4 7h16M4 12h16M4 17h16' };
const sym = (k) => { const d = h('span', { 'aria-hidden': 'true' }); d.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' + SYM[k] + '"/></svg>'; return d.firstChild; };
let mt;
function melde(t, knopf, fn) { clearTimeout(mt); const weg = () => $('#meldung').replaceChildren(); $('#meldung').replaceChildren(h('div', null, h('span', null, t), knopf && h('button', { onclick: () => { weg(); fn(); } }, knopf))); mt = setTimeout(weg, knopf ? 7000 : 3200); }
function bogen(titel, ...inhalt) {
  const vorher = document.activeElement, zu = () => { s.remove(); document.removeEventListener('keydown', esc); if (vorher && vorher.isConnected) vorher.focus({ preventScroll: true }); };
  const esc = (e) => { if (e.key === 'Escape') zu(); };
  const s = h('div.schleier', { onclick: (e) => { if (e.target === s) zu(); } }, h('div.bogen', { role: 'dialog', 'aria-modal': 'true', 'aria-label': titel, tabindex: '-1' }, h('div.kopf', null, h('h2', null, titel), h('button.zurueck', { onclick: () => zu() }, 'Schließen')), ...inhalt));
  $('#ebene').append(s); document.addEventListener('keydown', esc); s.firstChild.focus({ preventScroll: true }); return zu;
}
const knopf = (t, fn, art = '') => h('button.knopf' + (art && '.' + art), { onclick: fn }, t);
function feld(name, wert, auf, o = {}) {
  const { hilfe, mehrzeilig, ...attr } = o;
  return h('label.feld', null, h('span', null, name), h(mehrzeilig ? 'textarea' : 'input', Object.assign({ value: wert == null ? '' : wert, oninput: (e) => { e.target.parentNode.classList.remove('fehlt'); auf(e.target.value); }, autocomplete: 'off' }, attr)), hilfe && h('small.klein', null, hilfe));
}
function fehlt(el, text) { el.classList.add('fehlt'); let m = el.querySelector(':scope > .fmsg'); if (!m) { m = h('p.fmsg', { role: 'alert' }); el.append(m); } m.textContent = text; el.scrollIntoView({ block: 'center', behavior: 'smooth' }); const i = el.querySelector('input,textarea'); if (i) i.focus({ preventScroll: true }); }
const standZeile = () => { const s = Abgleich.status(); return h('div.stand' + (s.ok ? '' : '.nein'), { 'data-stand': true }, s.text); };
document.addEventListener('abgleich', () => document.querySelectorAll('[data-stand]').forEach((e) => e.replaceWith(standZeile())));

let ansicht = { n: 'r' };
function geh(n, id) { ansicht = { n, id }; zeichne(true); }
/* Nach dem Tippen schiebt iOS die Seite manchmal nicht zurück */
addEventListener('focusout', () => setTimeout(() => { if (!document.activeElement || !document.activeElement.matches('input,textarea')) scrollTo(0, 0); }, 100));
function zeichne(oben) {
  const vor = $('main'), y = vor && oben !== true ? vor.scrollTop : 0;
  if (!hole('e', 'firma')) return $('#app').replaceChildren(startAnsicht());
  const A = { r: rechnungen, k: kunden, a: artikel, m: mehr, bearbeiten: editor, zeigen: detail };
  $('#app').replaceChildren(...[A[ansicht.n](ansicht.id)].flat()); $('main').scrollTop = y;
}
/* Neues von einem anderen Gerät: nicht mitten ins Tippen hinein neu zeichnen */
document.addEventListener('neuedaten', function neu() { if ((document.activeElement && document.activeElement.matches('input,textarea')) || $('#ebene').childElementCount) return void setTimeout(neu, 1500); zeichne(); });
const leiste = () => h('nav.unten', { 'aria-label': 'Bereiche' }, h('div', null, [['r', 'Rechnungen'], ['k', 'Kunden'], ['a', 'Artikel'], ['m', 'Mehr']].map(([k, t]) => h('button.tab', { 'aria-current': ansicht.n === k && 'page', onclick: () => geh(k) }, sym(k), t))));

/* ----- Start ----- */
function startAnsicht() {
  const datei = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async (e) => { const f = e.target.files[0]; if (f) { try { await importiere(JSON.parse(await f.text())); ersterStart(); } catch (x) { melde('Diese Datei passt nicht. Bitte wähle die Startdatei oder eine Sicherung.'); } } } });
  return h('main.start', null, h('img', { src: LOGO, alt: 'POLE YOU UP, Helma Ostermann' }), h('h1', { style: 'text-align:center' }, 'Rechnungen'),
    DB_URL && h('div.block', null, knopf('Mit Code verbinden', codeEingabe, 'haupt'), h('p.klein', { style: 'text-align:center' }, 'Wenn die App schon auf einem anderen Gerät läuft.')),
    h('div.block', null, knopf('Startdatei oder Sicherung laden', () => datei.click()), knopf('Alles selbst eintippen', () => { const f = Object.assign({}, LEER); firmaBogen(f, async () => { sichere('e', f); ersterStart(); }); }, 'leise')), datei);
}
async function ersterStart() { geh('r'); if (!DB_URL) return; await Abgleich.einschalten(); codeBogen(); }
function codeEingabe() {
  let c = ''; const f = feld('Code', '', (v) => { c = v; }, { placeholder: 'XXXX-XXXX-XXXX-XXXX', autocapitalize: 'characters', spellcheck: 'false', hilfe: 'Er steht auf dem anderen Gerät unter »Mehr«.' });
  const b = knopf('Verbinden', async () => {
    if (c.replace(/[^a-z0-9]/gi, '').length !== 16) return fehlt(f, 'Der Code hat 16 Zeichen.');
    b.disabled = true; b.textContent = 'Daten werden geladen …';
    try { await Abgleich.verbinden(c); zu(); geh('r'); melde('Verbunden. Alles ist da.'); } catch (e) { fehlt(f, e.message); b.disabled = false; b.textContent = 'Verbinden'; }
  }, 'haupt'); const zu = bogen('Mit Code verbinden', f, b);
}
function codeBogen() {
  const zu = bogen('Dein Code', h('p', null, 'Ab jetzt wird alles automatisch gesichert. Mit diesem Code holst du deine Daten auf ein anderes oder neues Gerät.'), h('div.code', null, Abgleich.code),
    h('p.klein', null, 'Bewahre ihn gut auf, zum Beispiel in der Passwörter-App. Wer ihn kennt, kann die Rechnungen sehen. Ohne Code und ohne Gerät sind sie nicht wiederherstellbar.'),
    knopf('Code kopieren', () => navigator.clipboard.writeText(Abgleich.code).then(() => melde('Kopiert'), () => melde('Bitte den Code gedrückt halten und kopieren.'))), knopf('Ich habe ihn aufbewahrt', () => { LS.set('codeGesehen', 1); zu(); zeichne(); }, 'haupt'));
}

/* ----- Rechnungen ----- */
const rZeile = (r) => {
  const e = r.status === 'entwurf', s = e ? 'Entwurf, antippen zum Weitermachen' : r.art === 'storno' ? 'Storno zu ' + r.stornoNr : r.storniert ? 'Storniert' : r.bezahlt ? 'Bezahlt am ' + dat(r.bezahlt) : !r.gesendet ? 'Noch nicht gesendet' : ueberfaellig(r) ? 'Seit ' + dat(faellig(r)) + ' fällig' : 'Offen bis ' + dat(faellig(r));
  return h('button.zeile', { onclick: () => geh(e ? 'bearbeiten' : 'zeigen', r.id) }, h('span.m', null, h('strong', null, (r.kunde && r.kunde.name) || 'Noch ohne Kunde'), h('small' + (ueberfaellig(r) ? '.spaet' : r.bezahlt ? '.gut' : ''), null, (r.nr ? 'Nr. ' + r.nr + ' · ' : '') + s)), h('span.b', null, euro(summe(r))));
};
const block = (t, L, f) => L.length > 0 && h('section.block', null, h('h2', null, t), h('div.liste', null, L.map(f)));
function neueRechnung(kunde, vorlage) {
  const r = { id: uid(), status: 'entwurf', art: 'rechnung', datum: heute(), erstellt: Date.now(), kundeId: null, kunde: null, text: null, pos: vorlage ? vorlage.pos.map((p) => Object.assign({}, p, { datum: heute() })) : [] };
  const l = kunde && letzteWochenR(kunde.id);
  if (vorlage && vorlage.wochen) { /* gleiche Leistungen, aber in den nächsten noch offenen Wochen */
    const K = [...new Set(vorlage.pos.map((p) => p.kw))].sort(), um = Math.round((new Date(startwoche(kunde && kunde.id) + 'T12:00') - new Date(K[0] + 'T12:00')) / 86400000);
    r.wochen = true; r.pos.forEach((p) => { p.kw = plusTage(p.kw, um); p.datum = p.kw; }); r.kws = K.map((k) => plusTage(k, um));
  } else if (!vorlage && l && l.wochen) { r.wochen = true; r.kws = [startwoche(kunde.id)]; }
  if (kunde) nimmKunde(r, kunde); sichere('r', r); geh('bearbeiten', r.id);
}
const nimmKunde = (r, k) => { r.kundeId = k.id; r.kunde = { name: k.name, zusatz: k.zusatz, strasse: k.strasse, plz: k.plz, ort: k.ort, land: k.land, nr: k.nr, gruss: k.gruss }; };
function rechnungen() {
  const J = heute().slice(0, 4), R = alle('r'), neu = (a, b) => (b.nr || 0) - (a.nr || 0) || b.erstellt - a.erstellt;
  const of = R.filter(offen).sort((a, b) => ueberfaellig(b) - ueberfaellig(a) || neu(a, b)), rest = R.filter((r) => r.status === 'fertig' && !offen(r)).sort(neu), ent = R.filter((r) => r.status === 'entwurf').sort(neu);
  const bez = R.filter((r) => r.bezahlt && r.bezahlt.startsWith(J)).reduce((s, r) => s + summe(r), 0);
  const nrn = fertig().map((r) => r.nr), doppelt = nrn.find((n, i) => nrn.indexOf(n) !== i);
  const listen = h('div', { style: 'display:contents' }); let q = '', voll = false;
  const mal = () => { const p = (r) => !q || ((r.kunde && r.kunde.name) + ' ' + r.nr + ' ' + r.pos.map((x) => x.text).join(' ')).toLowerCase().includes(q); const a = rest.filter(p);
    listen.replaceChildren(...[block('Angefangen', ent.filter(p), rZeile), block('Offen', of.filter(p), rZeile), block('Erledigt', voll || q ? a : a.slice(0, 15), rZeile), !q && !voll && a.length > 15 && knopf('Alle ' + a.length + ' zeigen', () => { voll = true; mal(); }, 'leise'), q && ![...ent, ...of, ...rest].some(p) && h('p.leer', null, 'Nichts gefunden.')].filter(Boolean)); };
  mal();
  return [h('main', null, h('div.kopf', null, h('h1', null, 'Rechnungen'), standZeile()),
    Abgleich.ort && !LS.get('codeGesehen') && h('div.hinweis', null, 'Bewahre deinen Code auf. Nur damit kommst du auf einem neuen Handy wieder an deine Rechnungen.', knopf('Code zeigen', codeBogen)),
    doppelt && h('div.hinweis', { role: 'alert' }, 'Die Rechnungsnummer ' + doppelt + ' gibt es zweimal. Storniere bitte eine der beiden und schreib sie neu.'),
    h('div.zahlen', null, h('div', null, h('b', null, euro(of.reduce((s, r) => s + summe(r), 0))), h('span', null, 'noch offen')), h('div', null, h('b', null, euro(bez)), h('span', null, 'bezahlt ' + J))),
    knopf('Neue Rechnung', () => neueRechnung(), 'haupt'),
    R.length > 8 && h('input', { type: 'search', placeholder: 'Name, Nummer oder Artikel', 'aria-label': 'Rechnungen suchen', oninput: (e) => { q = e.target.value.trim().toLowerCase(); mal(); } }),
    listen, !R.length && h('p.leer', null, 'Hier stehen bald deine Rechnungen. Die erste bekommt die Nummer ' + naechsteNr() + '.')), leiste()];
}

/* ----- Rechnung schreiben: jede Eingabe wird sofort gesichert ----- */
function editor(id) {
  const r = hole('r', id); if (!r || r.status !== 'entwurf') { ansicht = { n: r ? 'zeigen' : 'r', id }; return r ? detail(id) : rechnungen(); }
  if (r.text != null && ALTTEXT.test(r.text)) { r.text = null; sichere('r', r); }
  let pt; const vs = h('div'), sum = h('b'), kBox = h('div.block'), pBox = h('div.block');
  const mal = () => { vs.replaceChildren(vorschau(r)); };
  const gesichert = () => { sichere('r', r); sum.textContent = euro(summe(r)); clearTimeout(pt); pt = setTimeout(mal, 250); };
  const zurueck = () => { if (!r.kunde && !r.pos.length && r.text == null) loesche('r', r.id); geh('r'); };
  const textFeld = feld('Text auf der Rechnung', rText(r), (v) => { r.text = v; gesichert(); auto.hidden = false; }, { mehrzeilig: true, rows: 8 });
  const auto = knopf('Wieder den Standardtext nehmen', () => { r.text = null; neuText(); gesichert(); }, 'leise'); auto.hidden = r.text == null;
  /* Selbst geänderter Text bleibt, nur der Name in der Begrüßung zieht mit */
  let gruss = (r.kunde && r.kunde.gruss) || '';
  const neuText = () => {
    const neu = (r.kunde && r.kunde.gruss) || '', an = (g) => 'Hallo' + (g ? ' ' + g : '') + ',';
    if (r.text != null && r.text.startsWith(an(gruss))) { r.text = an(neu) + r.text.slice(an(gruss).length); textFeld.querySelector('textarea').value = r.text; gesichert(); }
    gruss = neu;
    if (r.text == null) { textFeld.querySelector('textarea').value = rText(r); auto.hidden = true; } };

  function malKunde() { kBox.classList.remove('fehlt');
    if (r.kunde) { const k = hole('k', r.kundeId);
      kBox.replaceChildren(h('h2', null, 'Für wen?'), h('div.liste', null, h('div.zeile', null, h('span.m', null, h('strong', null, r.kunde.name), h('small', null, [r.kunde.strasse, (r.kunde.plz + ' ' + r.kunde.ort).trim()].filter(Boolean).join(', ') || 'Ohne Adresse')))),
        h('div.reihe', null, k && knopf('Adresse ändern', () => kundeBogen(k, (n) => { nimmKunde(r, n); gesichert(); malKunde(); neuText(); }), 'leise'), knopf('Andere Person', () => { r.kunde = null; r.kundeId = null; gesichert(); malKunde(); neuText(); }, 'leise'))); return; }
    const treffer = h('div.liste'), such = h('input', { type: 'search', placeholder: 'Name eintippen', 'aria-label': 'Kundin oder Kunde suchen', autocomplete: 'off', autocapitalize: 'words', oninput: () => zeig() });
    const waehl = (k) => { nimmKunde(r, k); if (!r.pos.length) { const l = letzteWochenR(k.id); if (r.wochen == null && l && l.wochen) r.wochen = true; if (r.wochen && (!r.kws || (r.kws.length === 1 && r.kws[0] === montag(heute())))) r.kws = [startwoche(k.id)]; } gesichert(); malKunde(); malPos(); neuText(); };
    const zeig = () => { const q = such.value.trim().toLowerCase(), zl = {}; alle('r').forEach((x) => { if (x.kundeId) zl[x.kundeId] = Math.max(zl[x.kundeId] || 0, x.erstellt); });
      const L = alle('k').filter((k) => !q || (k.name + ' ' + k.ort).toLowerCase().includes(q)).sort((a, b) => (zl[b.id] || 0) - (zl[a.id] || 0) || a.name.localeCompare(b.name, 'de')).slice(0, 5);
      treffer.replaceChildren(...L.map((k) => h('button.zeile', { onclick: () => waehl(k) }, h('span.m', null, h('strong', null, k.name), h('small', null, k.ort || '')))), h('button.zeile', { onclick: () => kundeBogen({ name: such.value.trim() }, waehl) }, h('span.m', { style: 'color:var(--akz);font-weight:600' }, such.value.trim() ? '»' + such.value.trim() + '« neu anlegen' : 'Neu anlegen'))); };
    zeig(); kBox.replaceChildren(h('h2', null, 'Für wen?'), such, treffer);
  }
  /* ----- Wofür? Entweder einzelne Tage oder Kalenderwochen mit beliebig vielen Leistungen je Woche ----- */
  const offenePos = new Set(), komplett = (p) => p.text.trim() && p.preis != null;
  const weg = (p) => { const i = r.pos.indexOf(p); r.pos.splice(i, 1); gesichert(); malPos(); melde('Entfernt', 'Rückgängig', () => { r.pos.splice(i, 0, p); if (!(p.menge > 0)) p.menge = 1; if (p.kw && r.kws && !r.kws.includes(p.kw)) r.kws.push(p.kw); sichere('r', r); if (ansicht.id === r.id) { gesichert(); malPos(); } }); };
  function posZeile(p) {
    const b = h('b', null, euro(betrag(p))), auf = () => { b.textContent = euro(betrag(p)); gesichert(); }, kurz = r.wochen && komplett(p) && !offenePos.has(p);
    const m = h('input', { value: zahl(p.menge), inputmode: 'decimal', 'aria-label': 'Menge', oninput: (e) => { p.menge = lesZahl(e.target.value) || 0; auf(); }, onblur: (e) => { if (!(p.menge > 0)) { p.menge = 1; auf(); } e.target.value = zahl(p.menge); } });
    const schritt = (d) => () => { if (kurz && p.menge + d <= 0) return weg(p); p.menge = Math.max(p.menge < 1 ? p.menge : 1, Math.round((p.menge + d) * 100) / 100); m.value = zahl(p.menge); auf(); };
    const menge = h('div.menge', null, h('button', { 'aria-label': 'Weniger', onclick: schritt(-1) }, '−'), m, h('button', { 'aria-label': 'Mehr', onclick: schritt(1) }, '+')), nr = { 'data-pos': r.pos.indexOf(p) };
    if (kurz) return h('div.pos.kurz', nr, h('div.posfuss', null, h('strong', null, p.text), b), h('div.posfuss', null, h('button', { 'aria-label': p.text + ' ändern', onclick: () => { offenePos.add(p); malPos(); } }, euro(p.preis) + (p.einheit ? ' je ' + p.einheit : '') + ' · Ändern'), menge));
    const einheit = feld('Einheit', p.einheit, (v) => { p.einheit = v; auf(); }, { placeholder: 'z. B. Std.' });
    return h('div.pos', nr, feld('Bezeichnung', p.text, (v) => { p.text = v; p.artikelId = null; auf(); }, { placeholder: r.wochen ? 'z. B. Trainingsstunde' : 'z. B. Gutschein Schnupperkurs' }),
      h('div.reihe', null, feld('Einzelpreis in €', p.preis == null ? '' : euro(p.preis).slice(0, -2), (v) => { const z = lesZahl(v); p.preis = z == null ? null : Math.round(z * 100); auf(); }, { inputmode: 'decimal', placeholder: '0,00', onblur: (e) => { if (p.preis != null) e.target.value = euro(p.preis).slice(0, -2); } }), h('div.feld', null, h('span', null, 'Menge'), menge)),
      r.wochen ? einheit : h('div.reihe', null, feld('Datum der Leistung', p.datum, (v) => { p.datum = v || heute(); auf(); }, { type: 'date' }), einheit),
      h('div.posfuss', null, h('button', { onclick: () => weg(p) }, 'Entfernen'), r.wochen && h('button', { onclick: () => { if (!komplett(p)) { const [t, pr] = pBox.querySelectorAll('[data-pos="' + r.pos.indexOf(p) + '"] label.feld'); return p.text.trim() ? fehlt(pr, 'Der Preis fehlt noch.') : fehlt(t, 'Die Bezeichnung fehlt noch.'); } offenePos.delete(p); malPos(); } }, 'Übernehmen'), b));
  }
  /* Auswahl: gespeicherte Artikel, bei Wochen zuerst das, was auf dieser Rechnung schon steht */
  let alleArtikel = false;
  function auswahl(kw, extra) {
    const art = alle('a').sort((a, b) => (b.n || 0) - (a.n || 0) || a.text.localeCompare(b.text, 'de')).map((a) => ({ artikelId: a.id, text: a.text, preis: a.preis, einheit: a.einheit || '' })), gleich = (a, b) => a.text.trim().toLowerCase() === b.text.trim().toLowerCase() && a.preis === b.preis, L = [];
    for (const a of kw ? [...r.pos.filter(komplett), ...art] : art) if (!L.some((x) => gleich(x, a)) && !(kw && L.some((x) => x.artikelId && x.artikelId === a.artikelId))) L.push(a);
    const dazu = (a) => { const da = r.pos.find((p) => (kw ? p.kw === kw : true) && (kw ? gleich(p, a) : p.artikelId === a.artikelId)); offenePos.clear(); if (da) da.menge = Math.round((da.menge + 1) * 100) / 100; else r.pos.push(Object.assign({ artikelId: a.artikelId || null, text: a.text, preis: a.preis, einheit: a.einheit || '', menge: 1 }, kw ? { kw, datum: kw } : { datum: r.pos.length ? r.pos[r.pos.length - 1].datum : heute() })); gesichert(); malPos(); };
    /* was in der Woche schon steht, hat seinen eigenen Plus-Knopf */
    if (kw) for (const p of r.pos.filter((x) => x.kw === kw && komplett(x))) { const i = L.findIndex((a) => gleich(a, p)); if (i >= 0) L.splice(i, 1); }
    const max = kw ? 5 : 8;
    return h('div.chips', null, extra, L.slice(0, alleArtikel ? 999 : max).map((a) => h('button.chip', { 'aria-label': a.text + ' hinzufügen', onclick: () => dazu(a) }, '+ ' + a.text, h('b', null, euro(a.preis)))), !alleArtikel && L.length > max && h('button.chip', { onclick: () => { alleArtikel = true; malPos(); } }, 'Alle zeigen'));
  }
  const leerPos = (kw) => { const p = Object.assign({ text: '', preis: null, menge: 1, einheit: '' }, kw ? { kw, datum: kw } : { datum: r.pos.length ? r.pos[r.pos.length - 1].datum : heute() }); offenePos.clear(); offenePos.add(p); r.pos.push(p); gesichert(); malPos(); const i = pBox.querySelector('[data-pos="' + r.pos.indexOf(p) + '"] input'); i.focus(); i.scrollIntoView({ block: 'center' }); };
  function stelleUm(w) {
    if (!!r.wochen === w) return; r.wochen = w; offenePos.clear();
    if (w) { for (const p of r.pos) { p.kw = montag(p.datum); p.datum = p.kw; } r.kws = r.pos.length ? [...new Set(r.pos.map((p) => p.kw))] : [startwoche(r.kundeId)]; } else { for (const p of r.pos) delete p.kw; r.kws = null; }
    gesichert(); malPos();
  }
  function wochenKarte(kw, n, alleKw) {
    const P = r.pos.filter((p) => p.kw === kw), vor = alleKw.slice(0, n).reverse().find((k) => r.pos.some((p) => p.kw === k && komplett(p)));
    const W = []; for (let k = plusTage(alleKw[0] < montag(heute()) ? alleKw[0] : montag(heute()), -7 * 20), i = 0; i < 60; i++, k = plusTage(k, 7)) W.push(k); if (!W.includes(kw)) W.push(kw);
    const wahl = h('select', { 'aria-label': 'Kalenderwoche', onchange: (e) => { const zu = e.target.value; for (const p of P) { p.kw = zu; p.datum = zu; } r.kws = r.kws.map((k) => (k === kw ? zu : k)); gesichert(); malPos(); } }, W.map((k) => h('option', { value: k, selected: k === kw, disabled: k !== kw && alleKw.includes(k) }, 'KW ' + kwNr(k) + ' · ' + kwZeit(k))));
    const wie = !P.length && vor && h('button.chip.voll', { onclick: () => { for (const p of r.pos.filter((x) => x.kw === vor && komplett(x))) r.pos.push(Object.assign({}, p, { kw, datum: kw })); gesichert(); malPos(); } }, 'Wie in KW ' + kwNr(vor));
    return h('div.liste.woche', { 'data-kw': kw }, h('div.wkopf', null, wahl), P.map(posZeile), h('div.wfuss', null, auswahl(kw, wie), h('div.posfuss', null, h('button', { onclick: () => leerPos(kw) }, P.length || alle('a').length ? 'Etwas anderes' : 'Leistung eintragen'),
      alleKw.length > 1 && h('button', { onclick: () => { const alt = r.pos.slice(), ak = r.kws.slice(); r.pos = r.pos.filter((p) => p.kw !== kw); r.kws = r.kws.filter((k) => k !== kw); gesichert(); malPos(); melde('KW ' + kwNr(kw) + ' entfernt', 'Rückgängig', () => { r.pos = alt; r.kws = ak; sichere('r', r); if (ansicht.id === r.id) { gesichert(); malPos(); } }); } }, 'Woche entfernen'))));
  }
  function malPos() { pBox.classList.remove('fehlt');
    const art = h('div.umschalter', { role: 'group', 'aria-label': 'Abrechnen nach' }, [[false, 'Einzelne Tage'], [true, 'Kalenderwochen']].map(([w, t]) => h('button', { 'aria-pressed': String(!!r.wochen === w), onclick: () => stelleUm(w) }, t)));
    if (r.wochen) {
      if (!r.kws || !r.kws.length) r.kws = [startwoche(r.kundeId)];
      const K = [...r.kws].sort(), naechste = plusTage(K[K.length - 1], 7);
      pBox.replaceChildren(h('h2', null, 'Wofür?'), art, ...K.map(wochenKarte), knopf('KW ' + kwNr(naechste) + ' hinzufügen', () => { offenePos.clear(); r.kws.push(naechste); gesichert(); malPos(); pBox.querySelector('[data-kw="' + naechste + '"]').scrollIntoView({ block: 'center', behavior: 'smooth' }); })); return;
    }
    pBox.replaceChildren(h('h2', null, 'Wofür?'), art, r.pos.length ? h('div.liste', null, r.pos.map(posZeile)) : '', auswahl(), knopf(alle('a').length ? 'Etwas anderes' : 'Artikel oder Leistung eintragen', () => leerPos()));
  }
  function pruefe() {
    if (!r.kunde) return fehlt(kBox, 'Bitte wähle aus, für wen die Rechnung ist.');
    if (!r.pos.length) return fehlt(pBox, 'Bitte trage ein, wofür die Rechnung ist.');
    for (let i = 0; i < r.pos.length; i++) { const [t, pr] = pBox.querySelectorAll('[data-pos="' + i + '"] label.feld'); if (!r.pos[i].text.trim()) return fehlt(t, 'Die Bezeichnung fehlt noch.'); if (r.pos[i].preis == null) return fehlt(pr, 'Der Preis fehlt noch.'); }
    if (summe(r) <= 0) return fehlt(pBox, 'Der Betrag ist noch 0 €.');
    if (!r.kunde.strasse || !r.kunde.plz || !r.kunde.ort) { const k = hole('k', r.kundeId) || Object.assign({ id: r.kundeId || uid() }, r.kunde); melde('Die Adresse ist noch nicht vollständig.'); return kundeBogen(k, (n) => { nimmKunde(r, n); gesichert(); malKunde(); }, true); }
    const f = firma(); if (!f.iban || !f.name || !f.strasse) { melde('Deine eigenen Angaben sind noch nicht vollständig.'); return firmaBogen(f, () => sichere('e', f)); }
    if (summe(r) > 25000 && !f.steuernr) return steuerBogen(f);
    abschluss();
  }
  function steuerBogen(f) { let v = ''; const e = feld('Steuernummer oder USt-IdNr.', '', (x) => { v = x.trim(); }, { hilfe: 'Sie steht auf dem Steuerbescheid und wird für alle weiteren Rechnungen gespeichert.' }); const zu = bogen('Steuernummer fehlt', h('p', null, 'Über 250 € gehört deine Steuernummer auf die Rechnung.'), e, knopf('Speichern und weiter', () => { if (v.replace(/\D/g, '').length < 9) return fehlt(e, 'Das sieht nicht vollständig aus.'); f.steuernr = v; sichere('e', f); zu(); mal(); pruefe(); }, 'haupt')); }
  function abschluss() {
    const nr = naechsteNr(), inhalt = (x) => JSON.stringify(x.pos.map((p) => [p.text, p.preis, p.menge, p.datum])), gleich = fertig().find((x) => x.kundeId === r.kundeId && !x.storniert && x.art !== 'storno' && inhalt(x) === inhalt(r));
    const fest = (senden) => { if (r.status !== 'entwurf') return; const f = firma();
      if (r.wochen) { r.pos.sort((a, b) => (a.kw < b.kw ? -1 : a.kw > b.kw ? 1 : 0)); r.kws = [...new Set(r.pos.map((p) => p.kw))]; }
      r.nr = naechsteNr(); r.status = 'fertig'; r.tage = +f.tage || 14; r.text = rText(r); r.absender = f; sichere('r', r);
      for (const p of r.pos) { let a = hole('a', p.artikelId) || alle('a').find((x) => x.text.trim().toLowerCase() === p.text.trim().toLowerCase()); if (!a) a = { id: uid(), text: p.text.trim(), n: 0 }; a.preis = p.preis; a.einheit = p.einheit; a.n = (a.n || 0) + 1; sichere('a', a); }
      zu(); geh('zeigen', r.id); if (senden) sende(r); };
    const zu = bogen('Rechnung ' + nr, h('p', null, 'An ' + r.kunde.name + ' über ', h('strong', null, euro(summe(r))), '. Passt alles?'), gleich && h('div.hinweis', { role: 'alert' }, 'Genau diese Rechnung gibt es schon als Nr. ' + gleich.nr + '.'), vorschau(r), knopf('Fertigstellen und senden', () => fest(true), 'haupt'), knopf('Nur fertigstellen', () => fest(false)));
  }
  malKunde(); malPos(); mal(); sum.textContent = euro(summe(r));
  return [h('main', null, h('div.kopf', null, h('button.zurueck', { onclick: zurueck }, '‹ Zurück'), standZeile()), h('h1', null, 'Neue Rechnung'), kBox, pBox, h('section.block', null, h('h2', null, 'Datum und Text'), feld('Rechnungsdatum', r.datum, (v) => { r.datum = v || heute(); gesichert(); }, { type: 'date' }), textFeld, auto),
    h('section.block', null, h('h2', null, 'So sieht sie aus'), vs), knopf('Entwurf löschen', () => { const a = loesche('r', r.id); geh('r'); melde('Entwurf gelöscht', 'Rückgängig', () => { sichere('r', a); geh('bearbeiten', a.id); }); }, 'leise')),
  h('div.unten.abschluss', null, h('div', null, h('span', null, h('small', null, 'Gesamt'), sum), knopf('Fertigstellen', pruefe, 'haupt')))];
}

/* ----- Fertige Rechnung ----- */
async function teile(daten) { try { await navigator.share(daten); return true; } catch (e) { if (e.name !== 'AbortError') melde('Das Teilen hat nicht geklappt. Bitte tippe noch einmal auf Senden.'); return false; } }
async function sende(r) {
  const d = pdfDatei(r), handy = matchMedia('(pointer: coarse)').matches; let ok;
  if (handy && navigator.canShare && navigator.canShare({ files: [d] })) ok = await teile({ files: [d] });
  else { const a = h('a', { href: URL.createObjectURL(d), download: d.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); ok = true; melde('Die PDF liegt bei den Downloads.'); }
  if (ok && !r.gesendet) { const n = hole('r', r.id); n.gesendet = heute(); sichere('r', n); if (ansicht.id === r.id) zeichne(); }
}
/* Ablage in iCloud: Eine Web-App darf keinen Ordner vorgeben. Der Kurzbefehl im Teilen-Menü kennt ihn. Mehrere PDFs gehen auf einmal. */
const ohneAblage = () => fertig().filter((r) => !r.abgelegt).sort((a, b) => a.nr - b.nr);
async function ablegen(L) {
  const P = L.slice(0, 20), F = P.map(pdfDatei); let ok;
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: F })) ok = await teile({ files: F });
  else { for (const d of F) { const a = h('a', { href: URL.createObjectURL(d), download: d.name }); document.body.append(a); a.click(); a.remove(); await new Promise((x) => setTimeout(x, 250)); } ok = true; melde(F.length > 1 ? 'Die PDFs liegen bei den Downloads.' : 'Die PDF liegt bei den Downloads.'); }
  if (!ok) return; for (const r of P) { const n = hole('r', r.id); n.abgelegt = heute(); sichere('r', n); } zeichne();
}
function ablageHilfe() {
  const li = (...t) => h('li', null, ...t), b = (t) => h('strong', null, t);
  bogen('Fester iCloud-Ordner', h('p', null, 'Du wählst deinen Ordner einmal im Kurzbefehl »Rechnung ablegen« aus. Danach landet jede Rechnung ohne Nachfrage dort.'),
    h('ol.schritte', null, li('Öffne die App ', b('Kurzbefehle'), ' und tippe bei ', b('Rechnung ablegen'), ' auf die drei Punkte.'), li('Tippe in der Aktion auf das blaue Wort ', b('Shortcuts'), ' vor »sichern«, das ist der Ordner. Falls ein Menü erscheint, tippe auf ', b('Ersetzen'), '.'), li('Wähle in iCloud Drive deinen Ordner aus und tippe auf ', b('Öffnen'), '.'), li('Tippe oben links auf den Pfeil zurück. Gespeichert wird von selbst.')),
    h('p.klein', null, 'Ab dann: bei einer Rechnung auf »In iCloud ablegen« tippen und im Teilen-Menü »Rechnung ablegen« wählen. Im neuen Jahr stellst du hier einfach den neuen Ordner ein.'),
    h('p.klein', null, 'Kurzbefehl noch nicht da? Dann leg in der App Kurzbefehle mit + einen neuen an, füge die Aktion zum Sichern einer Datei hinzu, schalte darin »Nach Speicherort fragen« aus und in den Infos »Im Share-Sheet anzeigen« ein.'));
}
function detail(id) {
  const r = hole('r', id); if (!r || r.status === 'entwurf') { ansicht = { n: r ? 'bearbeiten' : 'r', id }; return r ? editor(id) : rechnungen(); }
  const st = r.art === 'storno', setz = (o) => { Object.assign(r, o); sichere('r', r); zeichne(); };
  const stand = st ? 'Storno zu Rechnung ' + r.stornoNr : r.storniert ? 'Storniert durch Nr. ' + r.storniert : r.bezahlt ? 'Bezahlt am ' + dat(r.bezahlt) : (r.gesendet ? 'Gesendet am ' + dat(r.gesendet) : 'Noch nicht gesendet') + ' · fällig am ' + dat(faellig(r));
  const storno = (neu) => { zu(); const s = { id: uid(), status: 'fertig', art: 'storno', nr: naechsteNr(), datum: heute(), erstellt: Date.now(), kundeId: r.kundeId, kunde: r.kunde, text: '', absender: r.absender, stornoNr: r.nr, stornoDatum: r.datum, pos: r.pos.map((p) => Object.assign({}, p, { menge: -p.menge })) }; sichere('r', s); r.storniert = s.nr; r.bezahlt = null; sichere('r', r);
    if (neu) { neueRechnung(hole('k', r.kundeId), r); const n = hole('r', ansicht.id); n.pos = r.pos.map((p) => Object.assign({}, p)); n.wochen = r.wochen; n.kws = r.wochen ? [...new Set(r.pos.map((p) => p.kw))] : null; if (!n.kunde) { n.kunde = r.kunde; n.kundeId = r.kundeId; } sichere('r', n); zeichne(); melde('Storniert. Hier kannst du sie richtig schreiben.'); } else { geh('zeigen', s.id); melde('Storniert. Schick die Stornorechnung bitte auch ab.'); } };
  let zu; const fragStorno = () => { zu = bogen('Rechnung ' + r.nr + ' stornieren?', h('p', null, 'Eine verschickte Rechnung darf nicht mehr geändert werden. Die App schreibt deshalb eine Stornorechnung, die sie aufhebt.'), knopf('Stornieren und neu schreiben', () => storno(true), 'haupt'), knopf('Nur stornieren', () => storno(false))); };
  const erinnern = () => { const g = r.kunde.gruss, t = 'Hallo' + (g ? ' ' + g : '') + ', bestimmt ist es nur untergegangen: Die Rechnung Nr. ' + r.nr + ' vom ' + dat(r.datum) + ' über ' + euro(summe(r)) + ' ist noch offen. Magst du sie in den nächsten Tagen überweisen? Vielen Dank! Liebe Grüße, ' + r.absender.name; if (navigator.share) teile({ text: t }); else navigator.clipboard.writeText(t).then(() => melde('Erinnerung kopiert. Du kannst sie jetzt einfügen.'), () => melde('Das Kopieren hat nicht geklappt.')); };
  return [h('main', null, h('div.kopf', null, h('button.zurueck', { onclick: () => geh('r') }, '‹ Zurück'), standZeile()),
    h('div', null, h('h1', null, (st ? 'Stornorechnung ' : 'Rechnung ') + r.nr), h('p' + (ueberfaellig(r) ? '.spaet' : ''), { style: 'margin-top:6px' }, r.kunde.name + ' · ' + euro(summe(r))), h('p.klein' + (r.bezahlt ? '.gut' : ''), null, stand)),
    h('div.block', null, knopf(r.gesendet ? 'Noch einmal senden' : 'Senden', () => sende(r), r.gesendet ? '' : 'haupt'),
      offen(r) && knopf('Ist bezahlt', () => { setz({ bezahlt: heute() }); melde('Als bezahlt notiert', 'Rückgängig', () => setz({ bezahlt: null })); }, r.gesendet ? 'haupt' : ''), ueberfaellig(r) && knopf('Freundlich erinnern', erinnern)),
    vorschau(r),
    h('div.block', null, knopf(r.abgelegt ? 'Noch einmal in iCloud ablegen' : 'In iCloud ablegen', () => ablegen([r])), !st && knopf('Als Vorlage für eine neue Rechnung', () => neueRechnung(hole('k', r.kundeId), r)), r.bezahlt && feld('Bezahlt am', r.bezahlt, (v) => { if (v) { r.bezahlt = v; sichere('r', r); } }, { type: 'date' }), r.bezahlt && knopf('Doch nicht bezahlt', () => setz({ bezahlt: null }), 'leise'),
      !st && !r.storniert && (r.gesendet || r.nr !== naechsteNr() - 1 ? knopf('Fehler drin? Stornieren', fragStorno, 'leise') : knopf('Fehler drin? Noch einmal bearbeiten', () => { r.status = 'entwurf'; r.nr = null; r.absender = null; r.bezahlt = null; r.abgelegt = null; sichere('r', r); geh('bearbeiten', r.id); }, 'leise')))), leiste()];
}

/* ----- Kunden und Artikel ----- */
function kundeBogen(k, danach, nurAdresse) {
  const neu = !k.id || !hole('k', k.id), o = Object.assign({ id: uid(), name: '', zusatz: '', strasse: '', plz: '', ort: '', land: '', gruss: null }, k); let eigen = !neu && o.gruss !== null && o.gruss !== rufname(o.name); if (o.gruss === null) o.gruss = rufname(o.name);
  const F = {}, f = (key, n, a) => (F[key] = feld(n, o[key], (v) => { o[key] = v; if (key === 'name' && !eigen) { o.gruss = rufname(v); F.gruss.querySelector('input').value = o.gruss; } if (key === 'gruss') eigen = true; }, a));
  const fuell = (t) => { const e = lesAdresse(t); for (const x in e) if (e[x]) { o[x] = e[x]; F[x].querySelector('input').value = e[x]; F[x].classList.remove('fehlt'); } if (e.name && !eigen) { o.gruss = rufname(e.name); F.gruss.querySelector('input').value = o.gruss; } };
  const ok = () => { for (const x of ['name', 'strasse', 'plz', 'ort']) o[x] = o[x].trim();
    if (!o.name) return fehlt(F.name, 'Der Name fehlt noch.'); if (nurAdresse) for (const [x, t] of [['strasse', 'Die Straße fehlt noch.'], ['plz', 'Die Postleitzahl fehlt noch.'], ['ort', 'Der Ort fehlt noch.']]) if (!o[x]) return fehlt(F[x], t);
    if (o.plz && !o.land.trim() && !/^\d{5}$/.test(o.plz)) return fehlt(F.plz, 'Eine deutsche Postleitzahl hat 5 Ziffern. Für andere Länder trag bitte das Land ein.');
    const da = neu && alle('k').find((x) => x.name.trim().toLowerCase() === o.name.toLowerCase() && (!o.plz || !x.plz || x.plz === o.plz)); if (da) { for (const x of ['strasse', 'plz', 'ort', 'zusatz']) if (o[x]) da[x] = o[x]; sichere('k', da); melde(da.name + ' gab es schon und wird genommen.'); zu(); return danach(da); }
    if (!o.nr) o.nr = naechsteKd(); o.gruss = o.gruss.trim(); sichere('k', o); zu(); danach(o); };
  const zu = bogen(neu ? 'Neu anlegen' : 'Angaben ändern', neu && h('label.feld', null, h('span', null, 'Adresse aus einer Nachricht einfügen'), h('textarea', { rows: 2, placeholder: 'Hier einfügen, die Felder füllen sich von selbst', oninput: (e) => fuell(e.target.value) })),
    f('name', 'Name', { autocapitalize: 'words' }), f('strasse', 'Straße und Hausnummer', { autocapitalize: 'words' }), h('div.reihe', null, f('plz', 'PLZ', { inputmode: 'numeric' }), h('div', { style: 'flex:2' }, f('ort', 'Ort', { autocapitalize: 'words' }))), f('gruss', 'In Erinnerungen begrüßen mit', { hilfe: 'Leer lassen für »Hallo,«' }), f('zusatz', 'Zusatz, falls nötig', { placeholder: 'z. B. c/o oder Firma' }), f('land', 'Land, falls nicht Deutschland'), knopf('Speichern', ok, 'haupt'));
}
function kunden() {
  const box = h('div'), K = alle('k').sort((a, b) => a.name.localeCompare(b.name, 'de')); let q = '';
  const mal = () => { const L = K.filter((k) => (k.name + ' ' + k.ort + ' ' + k.nr).toLowerCase().includes(q)); box.replaceChildren(L.length ? h('div.liste', null, L.map((k) => h('button.zeile', { onclick: () => zeigKunde(k) }, h('span.m', null, h('strong', null, k.name), h('small', null, 'Nr. ' + k.nr + (k.ort ? ' · ' + k.ort : '')))))) : h('p.leer', null, q ? 'Nichts gefunden.' : 'Neue Kundinnen und Kunden landen beim Schreiben einer Rechnung automatisch hier.')); }; mal();
  return [h('main', null, h('div.kopf', null, h('h1', null, 'Kunden'), standZeile()), knopf('Neu anlegen', () => kundeBogen({}, () => zeichne())), K.length > 5 && h('input', { type: 'search', placeholder: 'Suchen', 'aria-label': 'Kunden suchen', oninput: (e) => { q = e.target.value.trim().toLowerCase(); mal(); } }), box), leiste()];
}
function zeigKunde(k) {
  const R = alle('r').filter((r) => r.kundeId === k.id).sort((a, b) => b.erstellt - a.erstellt);
  const zu = bogen(k.name, h('p', null, [k.zusatz, k.strasse, (k.plz + ' ' + k.ort).trim(), k.land].filter(Boolean).map((z) => h('span', { style: 'display:block' }, z))), knopf('Neue Rechnung', () => { zu(); neueRechnung(k); }, 'haupt'), knopf('Angaben ändern', () => { zu(); kundeBogen(k, () => zeichne()); }), R.length > 0 && h('div.liste', { onclick: () => zu() }, R.slice(0, 20).map(rZeile)),
    knopf('Löschen', () => { zu(); loesche('k', k.id); zeichne(); melde(k.name + ' gelöscht', 'Rückgängig', () => { sichere('k', k); zeichne(); }); }, 'leise'));
}
function artikel() {
  const A = alle('a').sort((a, b) => a.text.localeCompare(b.text, 'de'));
  return [h('main', null, h('div.kopf', null, h('h1', null, 'Artikel'), standZeile()), knopf('Neu anlegen', () => artikelBogen({})), A.length ? h('div.liste', null, A.map((a) => h('button.zeile', { onclick: () => artikelBogen(a) }, h('span.m', null, h('strong', null, a.text), a.einheit && h('small', null, 'je ' + a.einheit)), h('span.b', null, euro(a.preis))))) : h('p.leer', null, 'Was du auf eine Rechnung schreibst, merkt sich die App hier mit Preis.')), leiste()];
}
function artikelBogen(a) {
  const o = Object.assign({ id: uid(), text: '', preis: null, einheit: '', n: 0 }, a);
  const t = feld('Bezeichnung', o.text, (v) => { o.text = v; }), p = feld('Preis in €', o.preis == null ? '' : euro(o.preis).slice(0, -2), (v) => { const z = lesZahl(v); o.preis = z == null ? null : Math.round(z * 100); }, { inputmode: 'decimal', placeholder: '0,00' });
  const zu = bogen(a.id ? 'Artikel ändern' : 'Neuer Artikel', t, h('div.reihe', null, p, feld('Einheit', o.einheit, (v) => { o.einheit = v; }, { placeholder: 'z. B. Std.' })), knopf('Speichern', () => { if (!o.text.trim()) return fehlt(t, 'Die Bezeichnung fehlt noch.'); if (o.preis == null) return fehlt(p, 'Der Preis fehlt noch.'); sichere('a', o); zu(); zeichne(); }, 'haupt'), a.id && knopf('Löschen', () => { zu(); loesche('a', a.id); zeichne(); melde('Artikel gelöscht', 'Rückgängig', () => { sichere('a', a); zeichne(); }); }, 'leise'));
}

/* ----- Mehr ----- */
function firmaBogen(f, danach) {
  const F = {}, x = (k, n, a) => (F[k] = feld(n, f[k], (v) => { f[k] = typeof LEER[k] === 'number' ? parseInt(v, 10) || LEER[k] : v.trim(); }, a));
  const zu = bogen('Deine Angaben', x('name', 'Name auf der Rechnung'), x('inhaber', 'Vollständiger Name (Fußzeile)'), x('strasse', 'Straße und Hausnummer'), h('div.reihe', null, x('plz', 'PLZ', { inputmode: 'numeric' }), x('ort', 'Ort')), x('iban', 'IBAN', { autocapitalize: 'characters' }), h('div.reihe', null, x('bic', 'BIC'), x('bank', 'Bank')), x('tel', 'Telefon', { inputmode: 'tel' }), x('mail', 'E-Mail', { inputmode: 'email', autocapitalize: 'none' }), x('web', 'Webseite', { autocapitalize: 'none' }), x('steuernr', 'Steuernummer oder USt-IdNr.', { hilfe: 'Für Rechnungen über 250 € nötig' }),
    h('div.reihe', null, x('naechsteNr', 'Nächste Nummer', { inputmode: 'numeric' }), x('tage', 'Tage zum Bezahlen', { inputmode: 'numeric' })),
    knopf('Speichern', () => { for (const [k, t] of [['name', 'Der Name fehlt noch.'], ['strasse', 'Die Straße fehlt noch.'], ['ort', 'Der Ort fehlt noch.']]) if (!f[k]) return fehlt(F[k], t); if (!ibanOk(f.iban)) return fehlt(F.iban, 'Diese IBAN stimmt nicht. Bitte vergleiche sie noch einmal.');
      const max = Math.max(0, ...fertig().map((r) => r.nr)); if (f.naechsteNr <= max) { f.naechsteNr = max + 1; } zu(); danach(); }, 'haupt'));
}
function gib(name, inhalt, typ) { const d = new File([inhalt], name, { type: typ }); if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [d] })) return teile({ files: [d] }); const a = h('a', { href: URL.createObjectURL(d), download: name }); document.body.append(a); a.click(); a.remove(); melde('Gespeichert bei den Downloads'); }
async function importiere(j) { if (!j || j.app !== 'helma-rechnungen' || !j.daten || !j.daten['e.firma']) throw new Error(); for (const k in j.daten) { const i = k.indexOf('.'), hier = D[k]; if (!/^[kare]$/.test(k.slice(0, i)) || (hier && hier.status === 'fertig')) continue; sichere(k.slice(0, i), j.daten[k]); } }
function csv(J) { const q = (s) => '"' + String(s == null ? '' : s).replace(/"/g, '""').replace(/^([=+@-])(?=\D)/, "'$1") + '"', Z = fertig().filter((r) => r.datum.startsWith(J) || (r.bezahlt || '').startsWith(J)).sort((a, b) => a.nr - b.nr); return '\ufeff' + [['Nummer', 'Datum', 'Kunde', 'Wofür', 'Betrag', 'Bezahlt am', 'Hinweis'].map(q).join(';'), ...Z.map((r) => [q(r.nr), q(dat(r.datum)), q(r.kunde.name), q([...new Set(r.pos.map((p) => p.text))].join(', ')), (summe(r) / 100).toFixed(2).replace('.', ','), q(dat(r.bezahlt)), q(r.art === 'storno' ? 'Storno zu ' + r.stornoNr : r.storniert ? 'Storniert durch ' + r.storniert : '')].join(';'))].join('\r\n'); }
function mehr() {
  const f = firma(), z = (t, s, fn) => h('button.zeile', { onclick: fn }, h('span.m', null, h('strong', null, t), s && h('small', null, s))), J = [...new Set([heute().slice(0, 4), ...fertig().flatMap((r) => [r.datum.slice(0, 4), (r.bezahlt || '').slice(0, 4)])])].filter(Boolean).sort().reverse();
  const datei = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async (e) => { const d = e.target.files[0]; if (d) try { await importiere(JSON.parse(await d.text())); zeichne(); melde('Sicherung eingespielt'); } catch (x) { melde('Diese Datei ist keine Sicherung der App.'); } } });
  const text = () => { let v = f.vorlage; const zu = bogen('Standardtext', h('p.klein', null, '{Tage} und {Absender} ersetzt die App von selbst. Mit {Name} kannst du auch den Vornamen einsetzen.'), feld('Text', v, (x) => { v = x; }, { mehrzeilig: true, rows: 10 }), knopf('Speichern', () => { f.vorlage = v; sichere('e', f); zu(); }, 'haupt'), knopf('Ursprünglichen Text nehmen', () => { f.vorlage = VORLAGE; sichere('e', f); zu(); }, 'leise')); };
  return [h('main', null, h('div.kopf', null, h('h1', null, 'Mehr'), standZeile()),
    h('div.liste', null, z('Deine Angaben', 'Adresse, Bank, nächste Nummer ' + naechsteNr(), () => firmaBogen(f, () => { sichere('e', f); zeichne(); })), z('Standardtext', 'Steht auf jeder neuen Rechnung', text)),
    h('section.block', null, h('h2', null, 'Für die Steuer'), h('div.liste', null, J.map((j) => z('Liste ' + j, 'Bezahlt: ' + euro(fertig().filter((r) => (r.bezahlt || '').startsWith(j)).reduce((s, r) => s + summe(r), 0)), () => gib('Rechnungen ' + j + '.csv', csv(j), 'text/csv'))))),
    h('section.block', null, h('h2', null, 'iCloud-Ordner'), h('div.liste', null, ohneAblage().length > 0 && z('Rechnungen ablegen', ohneAblage().length + ' noch nicht abgelegt', () => ablegen(ohneAblage())), z('Festen Ordner einrichten', 'Anleitung für den Kurzbefehl', ablageHilfe))),
    h('section.block', null, h('h2', null, 'Sicherheit'), h('div.liste', null, DB_URL && (Abgleich.ort ? z('Code für weitere Geräte', Abgleich.zuletzt ? 'Zuletzt gesichert ' + new Date(Abgleich.zuletzt).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) + ' Uhr' : 'Noch nicht gesichert', codeBogen) : z('Online-Sicherung einschalten', 'Im Moment liegen die Daten nur hier', ersterStart)),
      z('Sicherung speichern', 'Alle Daten in einer Datei', () => gib('Rechnungen Sicherung ' + heute() + '.json', JSON.stringify({ app: 'helma-rechnungen', v: 1, daten: D }), 'application/json')), z('Sicherung einspielen', null, () => datei.click()))), datei, h('div.liste', null, z('Version ' + VERSION, 'Nach einer neuen Fassung suchen', () => pruefeFassung(true)))), leiste()];
}

/* Neue Fassung: iOS lädt eine App vom Home-Bildschirm beim Öffnen oft nicht neu. Darum fragt sie selbst nach und lädt sich neu,
   aber nie mitten beim Schreiben. Höchstens ein Versuch in zwei Minuten, falls die neue Fassung noch nicht überall liegt. */
async function pruefeFassung(vonHand) {
  if (!location.protocol.startsWith('http')) return vonHand && melde('Diese Datei aktualisiert sich nicht von selbst.');
  let neu; try { neu = ((await (await fetch('sw.js', { cache: 'no-store' })).text()).match(/helma-rechnungen-([\d.]+)/) || [])[1]; } catch (e) { return vonHand && melde('Keine Verbindung. Bitte prüfe das Internet.'); }
  if (!neu || neu === VERSION) return vonHand && melde('Du hast die neueste Fassung.');
  const a = document.activeElement, beschaeftigt = ansicht.n === 'bearbeiten' || $('#ebene').childElementCount || (a && a.matches('input,textarea'));
  if (!vonHand && (beschaeftigt || Date.now() - LS.get('neuVersuch', 0) < 120000)) return;
  LS.set('neuVersuch', Date.now()); location.reload();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) pruefeFassung(); });
addEventListener('pageshow', (e) => { if (e.persisted) pruefeFassung(); });
setInterval(() => { if (!document.hidden) pruefeFassung(); }, 300000);

Abgleich.start(); zeichne(); pruefeFassung();
if (LS.get('fassung', '') !== VERSION) { LS.set('fassung', VERSION); if (hole('e', 'firma')) melde('Die App ist jetzt auf dem neuesten Stand (' + VERSION + ').'); }
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
