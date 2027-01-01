/* ===== Abgleich über Firebase, gleiche Bauart wie im Unterrichtsmanager =====
   Alles geht Ende-zu-Ende-verschlüsselt (AES-GCM 256) in die Datenbank (EU). Schlüssel und Ort entstehen auf dem Gerät
   aus dem Code. Jeder Datensatz trägt seine Zeit, der jüngere gewinnt. Eine fertige Rechnung schlägt immer einen Entwurf. */
const DB_URL = window.TEST_DB || 'https://helma-rechnungen-default-rtdb.europe-west1.firebasedatabase.app'; /* Helmas eigene Firebase-Datenbank. Leer = alles bleibt auf dem Gerät */
const ZEICHEN = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const b64e = (b) => btoa(String.fromCharCode(...new Uint8Array(b))), b64d = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const Abgleich = {
  ort: LS.get('ort', ''), roh: LS.get('schluessel', ''), code: LS.get('code', ''), key: null, es: null, idx: null, laeuft: false, t: 0, fehler: '',
  geraet: LS.get('geraet', '') || (() => { const g = 'g' + uid(); LS.set('geraet', g); return g; })(),
  stand: LS.get('stand', {}), offen: LS.get('offen', {}), zuletzt: LS.get('zuletzt', 0),
  neuerCode() { let s = ''; while (s.length < 16) { const b = crypto.getRandomValues(new Uint8Array(1))[0]; if (b < 248) s += ZEICHEN[b % 31]; } return s.match(/.{4}/g).join('-'); },
  async ableiten(code) {
    const e = new TextEncoder(), rein = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const basis = await crypto.subtle.importKey('raw', e.encode(rein), 'PBKDF2', false, ['deriveBits']);
    const bits = (salz) => crypto.subtle.deriveBits({ name: 'PBKDF2', salt: e.encode(salz), iterations: 310000, hash: 'SHA-256' }, basis, 256);
    return { code: rein.match(/.{1,4}/g).join('-'), ort: [...new Uint8Array(await bits('helma-rechnungen/ort'))].map((b) => b.toString(16).padStart(2, '0')).join(''), roh: b64e(await bits('helma-rechnungen/schluessel')) };
  },
  url(p) { return DB_URL + '/sync/' + this.ort + p + '.json'; },
  async schluessel() { return this.key || (this.key = await crypto.subtle.importKey('raw', b64d(this.roh), 'AES-GCM', false, ['encrypt', 'decrypt'])); },
  async zu(o) { const iv = crypto.getRandomValues(new Uint8Array(12)); return { iv: b64e(iv), ct: b64e(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await this.schluessel(), new TextEncoder().encode(JSON.stringify(o)))) }; },
  async auf(r) { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(r.iv) }, await this.schluessel(), b64d(r.ct)))); },
  fk: (k) => k.replace('.', '~'), uk: (k) => k.replace('~', '.'),
  merke(k) { this.offen[k] = (this.offen[k] || 0) + 1; LS.set('offen', this.offen); this.bald(); this.zeige(); },
  bald(ms = 900) { clearTimeout(this.t); this.t = setTimeout(() => this.lauf(), ms); },
  zeige() { document.dispatchEvent(new Event('abgleich')); },
  status() {
    const n = Object.keys(this.offen).length;
    if (!DB_URL) return { ok: true, text: 'Auf diesem Gerät gespeichert' };
    if (!this.ort) return { ok: false, text: 'Nur auf diesem Gerät gespeichert' };
    if (navigator.onLine === false) return { ok: false, text: 'Offline, auf dem Gerät gespeichert' };
    if (this.fehler) return { ok: false, text: this.fehler };
    return n ? { ok: true, text: 'Wird gesichert …' } : { ok: true, text: 'Alles gesichert' };
  },
  merkeStand() { LS.set('stand', this.stand); LS.set('offen', this.offen); },
  /* Erst Neues holen, dann Eigenes hochladen */
  async lauf() {
    if (!this.ort || !this.idx) return; if (this.laeuft) { this.nochmal = true; return; }
    this.laeuft = true; let neu = false;
    try {
      for (const f of Object.keys(this.idx)) {
        const k = this.uk(f); if (this.idx[f] <= (this.stand[k] || 0)) continue;
        const a = await fetch(this.url('/u/' + f)); if (!a.ok) throw a.status; const rec = await a.json();
        if (!rec) { this.stand[k] = this.idx[f]; continue; }
        const o = rec.del ? null : await this.auf(rec), hier = D[k];
        const fern = o && o.status === 'fertig' && !(hier && hier.status === 'fertig');
        this.stand[k] = rec.t;
        if (this.offen[k] && !fern) continue;               /* eigene, noch nicht hochgeladene Änderung behalten */
        if (!o && hier && hier.status === 'fertig') { this.offen[k] = 1; continue; } /* fertige Rechnungen verschwinden nie */
        delete this.offen[k]; neu = true;
        if (o) { D[k] = o; LS.set('d.' + k, o); } else { delete D[k]; LS.del('d.' + k); }
      }
      const los = Object.assign({}, this.offen), up = {};
      for (const k in los) { const f = this.fk(k), t = Math.max(Date.now(), (this.idx[f] || 0) + 1); up['u/' + f] = Object.assign({ t, by: this.geraet }, D[k] ? await this.zu(D[k]) : { del: 1 }); up['i/' + f] = t; }
      if (Object.keys(up).length) {
        const a = await fetch(this.url(''), { method: 'PATCH', body: JSON.stringify(up) }); if (!a.ok) throw a.status;
        for (const k in los) { const f = this.fk(k); this.idx[f] = Math.max(this.idx[f] || 0, up['i/' + f]); this.stand[k] = Math.max(this.stand[k] || 0, up['i/' + f]); if (this.offen[k] === los[k]) delete this.offen[k]; }
      }
      this.fehler = ''; this.zuletzt = Date.now(); LS.set('zuletzt', this.zuletzt);
    } catch (e) { this.fehler = e === 401 || e === 403 ? 'Online-Speicher lehnt ab' : 'Online-Speicher nicht erreichbar'; clearTimeout(this.t); this.t = setTimeout(() => this.lauf(), 15000); }
    this.merkeStand(); this.laeuft = false; this.zeige();
    if (neu) document.dispatchEvent(new Event('neuedaten'));
    if (this.nochmal) { this.nochmal = false; this.bald(200); }
  },
  /* Ständige Verbindung: der Server meldet Änderungen anderer Geräte sofort */
  lausche() {
    if (this.es) this.es.close(); if (!this.ort) return;
    const es = this.es = new EventSource(this.url('/i'));
    const nimm = (ev) => {
      const m = JSON.parse(ev.data); if (!m) return; const p = m.path.replace(/^\//, '');
      if (!p) this.idx = ev.type === 'put' ? m.data || {} : Object.assign(this.idx || {}, m.data); else if (this.idx) this.idx[p] = m.data || 0;
      this.bald(50);
    };
    es.addEventListener('put', nimm); es.addEventListener('patch', nimm);
    es.addEventListener('cancel', () => { this.fehler = 'Online-Speicher lehnt ab'; this.zeige(); });
    es.onerror = () => { if (navigator.onLine !== false) this.fehler = 'Online-Speicher nicht erreichbar'; this.zeige(); if (es.readyState === 2) setTimeout(() => { if (this.es === es) this.lausche(); }, 15000); };
    es.onopen = () => { this.fehler = ''; this.zeige(); };
  },
  uebernimm(z) { this.ort = z.ort; this.roh = z.roh; this.code = z.code; this.key = null; LS.set('ort', z.ort); LS.set('schluessel', z.roh); LS.set('code', z.code); this.idx = null; this.stand = {}; this.lausche(); },
  async einschalten() { if (DB_URL && !this.ort) { this.uebernimm(await this.ableiten(this.neuerCode())); for (const k in D) this.offen[k] = 1; this.merkeStand(); } },
  async verbinden(code) {
    const z = await this.ableiten(code); let a;
    try { a = await fetch(DB_URL + '/sync/' + z.ort + '/i.json'); } catch (e) { throw new Error('Keine Verbindung. Bitte prüfe das Internet.'); }
    if (!a.ok) throw new Error('Der Online-Speicher lehnt ab.');
    const idx = await a.json(); if (!idx) throw new Error('Zu diesem Code gibt es keine Daten. Bitte vergleiche ihn noch einmal.');
    this.uebernimm(z); this.idx = idx; await this.lauf(); if (this.fehler || !hole('e', 'firma')) throw new Error('Die Daten konnten noch nicht geladen werden. Bitte versuche es noch einmal.');
  },
  start() {
    if (!DB_URL) return;
    addEventListener('online', () => { this.fehler = ''; this.lausche(); this.zeige(); }); addEventListener('offline', () => this.zeige());
    document.addEventListener('visibilitychange', () => { if (!this.ort) return; if (document.hidden) this.lauf(); else { if (!this.es || this.es.readyState === 2) this.lausche(); this.bald(300); } });
    this.lausche();
  },
};
