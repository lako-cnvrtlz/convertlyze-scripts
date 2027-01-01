// Prueft die Wettbewerber-Vorschlaege im Analyse-Formular (SPEC-102, AK-13 bis AK-15). Alle Daten sind erfunden.
// Start: NODE_PATH=/pfad/zu/node_modules node tests/test-wettbewerber-vorschlaege.js
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');
const lies = (datei) => { try { return fs.readFileSync(path.join(__dirname, '..', datei), 'utf8'); } catch (e) { return ''; } };
const MODUL = lies('analyse/wettbewerber-vorschlaege.js');
const FORMULAR = lies('analyse/analyse-formular-steps.js');
let fehler = 0;
function check(name, ok, detail) { console.log((ok ? 'OK ' : 'FEHLER ') + name + (ok ? '' : '  ' + (detail || ''))); if (!ok) fehler++; }
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 30));
const antwort = (status, body) => ({ ok: status < 300, status, json: async () => body });
const DREI = [
  { name: 'Anbieter A', adresse: 'https://www.anbieter-a.test/produkt' },
  { name: 'Anbieter <b>B</b>', adresse: 'https://anbieter-b.test/' },
  { name: 'Anbieter C', adresse: 'https://anbieter-c.test/loesung' },
];

// opt.vorschlaege: Antwort der Suche (Funktion oder Liste), opt.entwurf: gespeicherte Eingaben, opt.ohneModul
async function oeffne(opt) {
  opt = opt || {};
  const dom = new JSDOM('<div id="cvz-analyse-app"></div>', { url: 'https://www.convertlyze.com/analyse/formular', runScripts: 'outside-only', virtualConsole: new VirtualConsole() });
  const w = dom.window;
  const suchen = [], starts = [];
  let tokenAbrufe = 0; // Die Guthabenabfrage beim Laden braucht ein Token, sonst ist das Formular gesperrt
  w.sessionStorage.setItem('cvz_analyse_draft_v1', JSON.stringify(Object.assign({ step: 0, url: 'https://eigene.test/angebot', keyword: 'Thema', goal: 'Demo-Anfrage', audience: '', competitor: '' }, opt.entwurf)));
  w.$memberstackDom = { getCurrentMember: async () => ({ data: { id: 'mem_test', auth: { email: 'test@beispiel.test' } } }), getMemberCookie: async () => (opt.ohneToken && ++tokenAbrufe > 1 ? null : 'token-fuer-den-test') };
  w.fetch = async (url, o) => {
    if (url.includes('effective-credits')) return antwort(200, { credits: { credits_limit: 5, credits_used_current_period: 0 } });
    if (url.includes('wettbewerber-vorschlaege')) {
      suchen.push({ url, body: JSON.parse(o.body), auth: o.headers.Authorization, signal: o.signal });
      const v = opt.vorschlaege === undefined ? DREI : opt.vorschlaege;
      return typeof v === 'function' ? v(suchen.length, o) : antwort(200, { vorschlaege: v });
    }
    starts.push(JSON.parse(o.body));
    return antwort(200, { success: true });
  };
  if (opt.zeitgrenze) { const echt = w.setTimeout.bind(w); w.setTimeout = (f, ms) => echt(f, ms === 10000 ? 40 : ms); }
  if (!opt.ohneModul) w.eval(MODUL);
  w.eval(FORMULAR);
  await warte();
  const d = w.document;
  return {
    w, d, suchen, starts,
    weiter: async () => { d.querySelector('[data-act="next"]').click(); await warte(); },
    zurueck: async () => { d.querySelector('[data-act="back"]').click(); await warte(); },
    tippe: (id, wert) => { const f = d.getElementById('cvz-an-' + id); f.value = wert; f.dispatchEvent(new w.Event('input', { bubbles: true })); },
    knoepfe: () => [...d.querySelectorAll('.cvz-an-vor button')],
    feld: () => d.getElementById('cvz-an-competitor'),
    text: () => d.getElementById('cvz-analyse-app').textContent,
  };
}

(async () => {
  // AK-13
  let s = await oeffne();
  check('Auf Schritt 1 läuft noch keine Suche', s.suchen.length === 0);
  await s.weiter();
  check('Beim Weitergehen zu "Ziel" startet genau eine Suche mit Adresse und Keyword', s.suchen.length === 1 && s.suchen[0].body.adresse === 'https://eigene.test/angebot' && s.suchen[0].body.keyword === 'Thema', JSON.stringify(s.suchen));
  check('Die Suche läuft mit Anmeldung', (s.suchen[0] || {}).auth === 'Bearer token-fuer-den-test');
  await s.weiter();
  check('AK-13: drei Vorschläge mit Name und Adresse', s.knoepfe().length === 3 && /Anbieter A/.test(s.knoepfe()[0].textContent) && /anbieter-a\.test\/produkt/.test(s.knoepfe()[0].textContent), s.text());
  check('AK-13: keiner ist vorausgewählt', s.feld().value === '' && s.knoepfe().every((k) => k.getAttribute('aria-pressed') === 'false'));
  check('Überschrift steht über den Vorschlägen und ist mit der Gruppe verbunden', /Diese Seiten ranken zu deinem Thema/.test(s.text()) && !!s.d.querySelector('[role="group"][aria-labelledby]'));
  check('Namen erscheinen als Text, nicht als HTML', !s.d.querySelector('.cvz-an-vor b') && /<b>B<\/b>/.test(s.text()));
  check('Vorschläge stehen vor dem Feld', !!(s.d.querySelector('.cvz-an-vor').compareDocumentPosition(s.feld()) & 4));
  check('Vorschläge sind Knöpfe und senden nichts ab', s.knoepfe().every((k) => k.type === 'button'));

  // AK-14
  s.knoepfe()[0].querySelector('span').click(); await warte();
  check('AK-14: Klick trägt die Adresse ins Feld ein', s.feld().value === DREI[0].adresse && s.knoepfe()[0].getAttribute('aria-pressed') === 'true', s.feld().value);
  check('AK-14: die Auswahl wird gespeichert', JSON.parse(s.w.sessionStorage.getItem('cvz_analyse_draft_v1')).competitor === DREI[0].adresse);
  s.tippe('competitor', 'https://andere.test/');
  check('AK-14: das Feld bleibt änderbar, die Markierung verschwindet', s.knoepfe().every((k) => k.getAttribute('aria-pressed') === 'false') && s.feld().value === 'https://andere.test/');
  s.knoepfe()[1].click(); await warte();
  await s.weiter();
  check('Zusammenfassung zeigt den gewählten Vorschlag', /anbieter-b\.test/.test(s.text()));
  await s.zurueck();
  check('Zurück: Vorschläge und Auswahl sind noch da, ohne neue Suche', s.knoepfe().length === 3 && s.knoepfe()[1].getAttribute('aria-pressed') === 'true' && s.suchen.length === 1);
  await s.weiter(); await s.weiter(); await warte(60);
  const ereignis = (x) => (x.w.dataLayer || []).find((e) => e.event === 'analysis_start') || {};
  check('Der Start sendet die gewählte Adresse', s.starts[0].competitor_url === DREI[1].adresse, JSON.stringify(s.starts));
  check('Messung: Vorschlag gewählt, drei gezeigt', ereignis(s).wettbewerber === 'vorschlag' && ereignis(s).vorschlaege === 3, JSON.stringify(ereignis(s)));

  for (const [wert, soll] of [['https://andere.test/', 'eigene'], ['', 'keine']]) {
    s = await oeffne(); await s.weiter(); await s.weiter(); s.tippe('competitor', wert); await s.weiter(); await s.weiter(); await warte(60);
    check('Messung: ' + soll, ereignis(s).wettbewerber === soll, JSON.stringify(ereignis(s)));
  }

  // Geänderte Eingaben
  s = await oeffne({ vorschlaege: (n) => antwort(200, { vorschlaege: [DREI[n - 1]] }) });
  await s.weiter(); await s.zurueck(); s.tippe('keyword', 'Anderes Thema'); await s.weiter(); await s.weiter();
  check('Anderes Keyword: neue Suche, nur die neuen Vorschläge', s.suchen.length === 2 && s.knoepfe().length === 1 && /Anbieter <b>B/.test(s.knoepfe()[0].textContent), s.text());
  let loese;
  s = await oeffne({ vorschlaege: (n) => (n === 1 ? new Promise((r) => { loese = () => r(antwort(200, { vorschlaege: [DREI[0]] })); }) : antwort(200, { vorschlaege: [DREI[2]] })) });
  await s.weiter(); await s.zurueck(); s.tippe('keyword', 'Anderes Thema'); await s.weiter(); await s.weiter(); loese(); await warte();
  check('Eine verspätete alte Antwort ersetzt die neue nicht', s.knoepfe().length === 1 && /Anbieter C/.test(s.knoepfe()[0].textContent), s.text());
  s = await oeffne({ entwurf: { step: 2 } });
  check('Nach dem Neuladen auf "Wettbewerber": Suche wird nachgeholt', s.suchen.length === 1 && s.knoepfe().length === 3);

  // Antwort kommt, während der Kunde schon tippt
  s = await oeffne({ vorschlaege: () => new Promise((r) => { loese = () => r(antwort(200, { vorschlaege: DREI })); }) });
  await s.weiter(); await s.weiter();
  check('Während der Suche: Hinweis, Feld und Knopf sind bedienbar', /Wir suchen/.test(s.text()) && !s.feld().disabled && !s.d.querySelector('[data-act="next"]').disabled);
  const feld = s.feld(); feld.focus(); s.tippe('competitor', 'https://halb'); loese(); await warte();
  check('Späte Antwort: Eingabe und Cursor bleiben', s.feld() === feld && feld.value === 'https://halb' && s.d.activeElement === feld && s.knoepfe().length === 3);

  // AK-15
  const faelle = {
    'leere Liste': [], 'Serverfehler': () => antwort(500, {}), 'Tagesgrenze': () => antwort(429, { vorschlaege: [] }),
    'Netzfehler': () => { throw new Error('offline'); }, 'kaputte Antwort': () => antwort(200, { vorschlaege: 'x' }),
    'unbrauchbare Adressen': [{ name: 'x', adresse: 'javascript:alert(1)' }, { name: 'y' }, null],
  };
  for (const [name, v] of Object.entries(faelle)) {
    s = await oeffne({ vorschlaege: v }); await s.weiter(); await s.weiter();
    check('AK-15: ' + name + ': nur das leere Feld, keine Meldung', s.knoepfe().length === 0 && !/Wir suchen|ranken/.test(s.text()) && s.feld().value === '' && s.d.querySelector('.cvz-an-err').textContent === '', s.text());
    await s.weiter();
    check('AK-15: ' + name + ': weiter geht es trotzdem', /Alles bereit/.test(s.text()));
  }
  s = await oeffne({ zeitgrenze: true, vorschlaege: (n, o) => new Promise((_, rej) => { o.signal.addEventListener('abort', () => rej(new Error('abgebrochen'))); }) });
  await s.weiter(); await s.weiter(); await warte(60);
  check('AK-15: nach 10 Sekunden bricht die Suche ab, nur das Feld bleibt', s.suchen[0].signal.aborted && s.knoepfe().length === 0 && !/Wir suchen/.test(s.text()));
  s = await oeffne({ vorschlaege: DREI.concat(DREI.map((v) => ({ name: v.name, adresse: v.adresse + 'x' }))) }); await s.weiter(); await s.weiter();
  check('AK-13: nie mehr als drei', s.knoepfe().length === 3);
  s = await oeffne({ ohneToken: true }); await s.weiter();
  check('Ohne Anmeldung keine Suche', s.suchen.length === 0);

  // Genaue Landingpage statt Startseite
  const startseite = (x) => /Das ist eine Startseite/.test(x.text());
  const verlasse = (x) => x.feld().dispatchEvent(new x.w.Event('change', { bubbles: true }));
  s = await oeffne(); await s.weiter(); await s.weiter();
  check('Das Feld verlangt die genaue Seite', /genaue Seite/.test(s.text()) && /nicht die Startseite/.test(s.text()) && !startseite(s), s.text());
  s.tippe('competitor', 'https://andere.test');
  check('Startseite: beim Tippen noch kein Hinweis', !startseite(s));
  verlasse(s);
  check('Startseite: Hinweis nach dem Eintragen', startseite(s), s.text());
  s.tippe('competitor', 'https://andere.test/loesung/x'); verlasse(s);
  check('Genaue Seite: Hinweis verschwindet', !startseite(s));
  s.knoepfe()[1].click();
  check('Vorschlag mit Startseite: derselbe Hinweis', startseite(s));
  await s.weiter();
  check('Der Hinweis hält niemanden auf', /Alles bereit/.test(s.text()));
  await s.zurueck();
  check('Zurück: der Hinweis ist wieder da', startseite(s));
  s.tippe('competitor', ''); verlasse(s);
  check('Leeres Feld: kein Hinweis', !startseite(s));

  // Ohne Modul
  s = await oeffne({ ohneModul: true }); await s.weiter(); await s.weiter();
  check('Ohne das Modul läuft das Formular wie bisher', s.suchen.length === 0 && !!s.feld() && !/ranken/.test(s.text()));
  await s.weiter(); await s.weiter(); await warte(60);
  check('Ohne das Modul startet die Analyse', s.starts.length === 1);

  const texte = MODUL + FORMULAR.split('\n').filter((z) => !/^\s*(\/\/|\*|\/\*)/.test(z)).join('\n');
  check('Modul vorhanden, ohne Gedankenstriche, border-radius und innerHTML', MODUL.length > 0 && !/[\u2013\u2014]/.test(texte) && !/border-radius|innerHTML/.test(MODUL));
  console.log(fehler ? '\n' + fehler + ' Pruefung(en) rot' : '\nAlle Pruefungen gruen');
  process.exit(fehler ? 1 : 0);
})();
