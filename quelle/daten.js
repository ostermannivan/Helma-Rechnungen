/* ===== Daten: jeder Datensatz liegt einzeln im Gerätespeicher und wird bei jeder Änderung sofort gesichert =====
   Arten: k = Kunde, a = Artikel, r = Rechnung, e = Einstellungen. Beträge in Cent. */
const PRE = 'helma.';
const LS = { get(k, d) { try { const v = localStorage.getItem(PRE + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { localStorage.setItem(PRE + k, JSON.stringify(v)); }, del(k) { localStorage.removeItem(PRE + k); } };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const D = {};
for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(PRE + 'd.')) D[k.slice(PRE.length + 2)] = LS.get(k.slice(PRE.length)); }
const alle = (art) => Object.keys(D).filter((k) => k.startsWith(art + '.')).map((k) => D[k]);
const hole = (art, id) => D[art + '.' + id];
function sichere(art, o) {
  const k = art + '.' + o.id; D[k] = o;
  try { LS.set('d.' + k, o); } catch (e) { melde('Der Speicher des Geräts ist voll. Bitte unter »Mehr« eine Sicherung speichern.'); }
  Abgleich.merke(k); return o;
}
function loesche(art, id) { const k = art + '.' + id, alt = D[k]; delete D[k]; LS.del('d.' + k); Abgleich.merke(k); return alt; }

const VORLAGE = 'Vielen Dank für dein Vertrauen!\n\nBitte überweise den oben stehenden Rechnungsbetrag innerhalb der nächsten {Tage} Tage auf das unten stehende Konto.\n\nBei Rückfragen stehe ich wie gewohnt jederzeit zur Verfügung.\n\nMit den liebsten Grüßen\n{Absender}';
/* Der erste Standardtext (bis 1.2.0) wird überall durch den neuen ersetzt, selbst geschriebene Texte bleiben */
const ALTTEXT = /^Hallo[^,\n]*, vielen Dank für deine Bestellung! Den Rechnungsbetrag kannst du innerhalb der nächsten \S+ Tage an das unten aufgeführte Konto senden\. Vielen Dank!\s+Bei Rückfragen stehe ich wie gewohnt jederzeit zur Verfügung\.\s+Mit den liebsten Grüßen,?\s+[^\n]+\s*$/;
const LEER = { id: 'firma', name: '', inhaber: '', strasse: '', plz: '', ort: '', tel: '', mail: '', web: '', iban: '', bic: '', bank: '', steuernr: '', tage: 14, vorlage: VORLAGE, naechsteNr: 1, naechsteKd: 1 };
const firma = () => { const f = Object.assign({}, LEER, hole('e', 'firma')); if (ALTTEXT.test(f.vorlage)) f.vorlage = VORLAGE; return f; };

const fertig = () => alle('r').filter((r) => r.status === 'fertig');
const naechsteNr = () => Math.max(+firma().naechsteNr || 1, ...fertig().map((r) => r.nr + 1));
const naechsteKd = () => Math.max(+firma().naechsteKd || 1, ...alle('k').map((k) => (+k.nr || 0) + 1));
const betrag = (p) => Math.round((p.preis || 0) * (p.menge || 0));
const summe = (r) => r.pos.reduce((s, p) => s + betrag(p), 0);

const heute = () => new Date().toLocaleDateString('sv-SE');
const dat = (iso) => (iso ? iso.split('-').reverse().join('.') : '');
const plusTage = (iso, n) => { const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv-SE'); };
/* Kalenderwochen nach ISO, gespeichert als Datum des Montags */
const montag = (iso) => plusTage(iso, -((new Date(iso + 'T12:00').getDay() + 6) % 7));
const kwNr = (mo) => Math.round((new Date(mo + 'T12:00') - new Date(montag(plusTage(mo, 3).slice(0, 4) + '-01-04') + 'T12:00')) / 604800000) + 1;
const kwZeit = (mo, strich = ' bis ') => dat(mo).slice(0, 6) + strich + dat(plusTage(mo, 6));
/* Erste noch nicht abgerechnete Woche dieser Person, sonst die laufende */
const letzteWochenR = (kundeId) => fertig().filter((r) => kundeId && r.kundeId === kundeId && r.art !== 'storno' && !r.storniert).sort((a, b) => b.nr - a.nr)[0];
const startwoche = (kundeId) => { const W = fertig().filter((r) => kundeId && r.kundeId === kundeId && r.wochen && r.art !== 'storno' && !r.storniert).flatMap((r) => r.pos.map((p) => p.kw)).filter(Boolean).sort(); return W.length ? plusTage(W[W.length - 1], 7) : montag(heute()); };
const euro = (c) => (c / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const zahl = (n) => String(n).replace('.', ',');
/* »12,90«, »12.90«, »1.200,50 €« → Zahl */
function lesZahl(s) {
  s = String(s).replace(/[^\d.,-]/g, ''); if (!/\d/.test(s)) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = parseFloat(s); return isNaN(n) ? null : n;
}
const faellig = (r) => plusTage(r.datum, r.tage || 14);
const offen = (r) => r.status === 'fertig' && r.art !== 'storno' && !r.storniert && !r.bezahlt;
const ueberfaellig = (r) => offen(r) && faellig(r) < heute();

const FIRMA_WORT = /\b(gmbh|ug|ag|kg|ohg|gbr|e\.?\s?v\.?|e\.?\s?k\.?|ltd|team)\b|(studio|studios|verein|schule|akademie|zentrum)\b/i;
const rufname = (name) => (FIRMA_WORT.test(name) ? '' : (name.trim().split(/\s+/)[0] || ''));
/* Adresse aus einer Nachricht erkennen (Zeilen oder mit Kommas getrennt) */
function lesAdresse(t) {
  let z = t.split(/\n|,|;/).map((s) => s.trim()).filter((s) => s && !/@|^(tel|handy|mobil|fon)\b|^\+?[\d\s/()-]{7,}$/i.test(s) && !/^(an|adresse|anschrift|liebe grüße|lg|danke)\s*:?$/i.test(s)).map((s) => s.replace(/^(name|straße|strasse|adresse|anschrift|ort|plz)\s*:\s*/i, ''));
  const o = { name: '', zusatz: '', strasse: '', plz: '', ort: '' };
  const i = z.findIndex((s) => /(^|\s)(D-?\s?)?\d{5}\s+\D/.test(s));
  if (i >= 0) { const m = z[i].match(/^(.*?)(?:D-?\s?)?(\d{5})\s+(.+)$/); o.plz = m[2]; o.ort = m[3].trim(); const rest = m[1].trim(); z = z.slice(0, i); if (rest) z.push(rest); }
  const j = z.findIndex((s, n) => n > 0 && /\d/.test(s));
  if (j > 0) { o.strasse = z[j]; z.splice(j, 1); }
  o.name = z[0] || ''; o.zusatz = z.slice(1).join(', ');
  return o;
}
function ibanOk(s) {
  s = s.replace(/\s/g, '').toUpperCase(); if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s) || (s.startsWith('DE') && s.length !== 22)) return false;
  let r = 0; for (const c of s.slice(4) + s.slice(0, 4)) for (const d of String(parseInt(c, 36))) r = (r * 10 + +d) % 97; return r === 1;
}
function rText(r) {
  if (r.text != null) return r.text;
  const f = r.absender || firma(), g = r.kunde && r.kunde.gruss;
  return f.vorlage.replace(g ? /\{Name\}/g : / ?\{Name\}/g, g || '').replace(/\{Tage\}/g, r.tage || f.tage).replace(/\{Absender\}/g, f.name);
}
const kurzname = (n) => { const t = n.trim().split(/\s+/); return FIRMA_WORT.test(n) || t.length < 2 ? n.trim() : t[0] + ' ' + t[t.length - 1][0] + '.'; };
const dateiname = (r) => ((r.art === 'storno' ? 'Stornorechnung' : 'Rechnung') + ' Nr. ' + r.nr + ' ' + kurzname(r.kunde.name) + ' ' + new Date(r.datum + 'T12:00').toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }) + '.pdf').replace(/[/\\:*?"<>|]/g, '-');
