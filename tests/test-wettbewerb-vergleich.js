// Prueft den Vergleich mit den Wettbewerbern im Report. Laeuft mit dem echten report.js. Alle Daten sind erfunden.
// Start: NODE_PATH=/pfad/zu/node_modules node tests/test-wettbewerb-vergleich.js
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');
let fehler = 0;
function check(name, ok, detail) { console.log((ok ? 'OK ' : 'FEHLER ') + name + (ok ? '' : '  ' + (detail || ''))); if (!ok) fehler++; }
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const lies = (datei) => { try { return fs.readFileSync(path.join(__dirname, '..', datei), 'utf8'); } catch (e) { return ''; } };
const SKRIPT = lies('analyse/wettbewerb-vergleich.js'), HINWEIS = lies('analyse/wettbewerb-hinweis.js');
const antwort = (body) => ({ ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body), headers: { get: () => 'application/json' } });

const zelle = (text, beleg) => ({ text, beleg });
const VERGLEICH = {
  version: 1, angebotsart: 'software',
  seiten: [
    { name: 'Eigene Firma', adresse: 'https://beispiel.test/angebot', eigene: true, angebot: 'Software', vergleichbar: true },
    { name: 'Alpha <b>GmbH</b>', adresse: 'https://www.alpha.test/produkt', eigene: false, angebot: 'Software', vergleichbar: true },
    { name: 'Beta', adresse: 'javascript:alert(1)', eigene: false, angebot: 'Steuerbüro', vergleichbar: false },
  ],
  nicht_gelesen: [],
  zeilen: [
    { schluessel: 'versprechen', label: 'Versprechen', zellen: [zelle('Schnelle Rechnungen', 'Rechnungen in zwei Minuten'), zelle('Rechnungen in Minuten', 'In Minuten fertig'), null] },
    { schluessel: 'preis', label: 'Preis und Abrechnung', zellen: [null, zelle('Ab 29 € im Monat', 'Ab 29 € im Monat'), 'unbelegt'] },
  ],
  schluesse: [
    { art: 'niemand', zeile: 'datenstandort', text: 'Zum Datenstandort steht nirgends etwas.', vorschlag: 'Wenn du dazu etwas sagen kannst, zeig es.' },
    { art: 'andere', zeile: 'preis', text: 'Alpha nennt den Preis.', vorschlag: 'Nenne deinen Einstiegspreis.' },
    { art: 'beide', zeile: 'versprechen', text: 'Ihr versprecht dasselbe.', vorschlag: 'Werde konkreter.' },
  ],
};

async function oeffne(vergleich, opt) {
  opt = opt || {};
  const analyse = { id: 'a1', user_id: 'u1', status: 'completed', landing_page_url: 'https://beispiel.test/angebot', keyword: 'Thema', created_at: '2027-01-15T10:00:00Z',
    overall_score_weighted: 70, score_wettbewerb: 6, wettbewerb_summary: '<p>Zusammenfassung Differenzierung</p>', wettbewerb_hinweis: 'Verglichen mit www.alpha.test/produkt' };
  if (vergleich !== undefined) analyse.wettbewerb_vergleich = vergleich;
  const dom = new JSDOM('<div class="section-ki-agent-btn"></div><div class="section-deep-dive-content"></div><div class="section-deep-dive-differenzierung"></div>', {
    url: 'https://www.convertlyze.com/report?id=a1', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: new VirtualConsole() });
  const w = dom.window;
  w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  w.$memberstackDom = { getCurrentMember: async () => ({ data: { id: 'mem_test' } }), getMemberCookie: async () => 'token-fuer-den-test' };
  w.supabase = { createClient: () => ({}) };
  w.fetch = async (url) => (String(url).includes('/analyses/') ? antwort({ analysis: analyse, current_user_id: 'u1' }) : antwort({}));
  w.eval(lies('report.js'));
  const skripte = opt.hinweisZuletzt ? [SKRIPT, HINWEIS] : [HINWEIS, SKRIPT];
  if (!opt.spaet) skripte.forEach((s) => w.eval(s));
  for (let i = 0; i < 60 && !w.CVZ_REPORT; i++) await warte(50);
  await warte(50);
  if (opt.spaet) skripte.forEach((s) => w.eval(s));
  return w;
}
const HOST = '.section-deep-dive-differenzierung .cvz-cards';

(async () => {
  let w = await oeffne(VERGLEICH), d = w.document;
  const karte = d.querySelector(HOST + ' .cvz-vgl');
  const text = (k) => (k ? k.textContent.replace(/\s+/g, ' ') : '');
  check('AK-1: Vergleich steht einmal im Abschnitt Differenzierung', d.querySelectorAll('.cvz-vgl').length === 1 && !!karte);
  check('AK-1: direkt nach dem Satz "Verglichen mit", vor den Karten', !!karte && karte.previousElementSibling.className === 'cvz-comp-note' && !!karte.nextElementSibling);
  const gruppen = [...d.querySelectorAll('.cvz-vgl-gruppe')].map((g) => text(g.querySelector('h4')));
  check('AK-1: Schlussfolgerungen in fester Reihenfolge', gruppen.join('|') === 'Das sagt ihr beide|Das zeigen andere, du nicht|Das sagt niemand', gruppen.join('|'));
  check('AK-1: Schlussfolgerungen stehen vor der Tabelle', !!karte && !!(karte.querySelector('.cvz-vgl-gruppe').compareDocumentPosition(karte.querySelector('table')) & 4));
  check('Jeder Punkt hat seinen Vorschlag', [...d.querySelectorAll('.cvz-vgl-punkt')].every((p) => /Vorschlag:/.test(p.textContent)) && /Nenne deinen Einstiegspreis\./.test(text(karte)));
  check('Die Tabelle ist zunächst zugeklappt', karte && karte.querySelector('details.cvz-vgl-tabelle') && !karte.querySelector('details.cvz-vgl-tabelle').open);
  const zellen = [...d.querySelectorAll('.cvz-vgl tbody tr')].map((tr) => [...tr.children].map(text));
  check('Zeilen und Spalten stimmen', zellen.length === 2 && zellen[0].length === 4 && /^Versprechen/.test(zellen[0][0]) && /Schnelle Rechnungen/.test(zellen[0][1]), JSON.stringify(zellen));
  check('AK-3: fehlende Angaben heißen "Auf der Seite nicht gefunden"', /Auf der Seite nicht gefunden/.test(zellen[1][1]) && /Auf der Seite nicht gefunden/.test(zellen[0][3]) && !/\bNein\b|bietet nicht/.test(text(karte)));
  check('AK-2: eine unsichere Aussage heißt nicht "nicht gefunden"', /Nicht eindeutig erkannt/.test(zellen[1][3]) && !/nicht gefunden/.test(zellen[1][3]), zellen[1][3]);
  check('Textstelle je Zelle einsehbar', d.querySelectorAll('.cvz-vgl td details').length === 3 && /In Minuten fertig/.test(zellen[0][2]));
  check('Am Smartphone kennt jede Zelle ihre Spalte', [...d.querySelectorAll('.cvz-vgl td')].every((td) => td.getAttribute('data-seite')));
  const kopf = [...d.querySelectorAll('.cvz-vgl thead th')].map(text);
  check('AK-9: anderes Angebot steht über der Spalte', /Anderes Angebot: Steuerbüro/.test(kopf[3]) && !/Anderes Angebot/.test(kopf[1] + kopf[2]), kopf.join('|'));
  check('Namen sind Text, kein HTML', !karte.querySelector('th b') && /<b>GmbH<\/b>/.test(kopf[2]));
  check('Nur echte Webadressen werden verlinkt', [...d.querySelectorAll('.cvz-vgl a')].map((a) => a.getAttribute('href')).join() === 'https://beispiel.test/angebot,https://www.alpha.test/produkt');
  check('Hinweis zur Grundlage steht unter der Tabelle', /nur die eingetragenen Seiten, nicht die Produkte dahinter/.test(text(karte)));
  d.dispatchEvent(new w.CustomEvent('cvz:report-ready'));
  check('Zweites Ereignis verdoppelt nichts', d.querySelectorAll('.cvz-vgl').length === 1);
  w.close();

  for (const opt of [{ spaet: true }, { hinweisZuletzt: true }]) {
    w = await oeffne(VERGLEICH, opt);
    const k = w.document.querySelector('.cvz-vgl');
    check('Reihenfolge der Scripts ist egal ' + JSON.stringify(opt), !!k && k.previousElementSibling && k.previousElementSibling.className === 'cvz-comp-note');
    w.close();
  }

  w = await oeffne(Object.assign({}, VERGLEICH, { nicht_gelesen: [{ adresse: 'https://zu.test/', stand: 'abgelehnt' }], schluesse: [{ art: 'nur_du', zeile: 'versprechen', text: 'Nur du nennst das.', vorschlag: 'Nach oben.' }] }));
  check('AK-5: "nur du" bezieht sich auf die gelesenen Seiten', /Das sagst nur du \(auf den gelesenen Seiten\)/.test(text(w.document.querySelector('.cvz-vgl'))));
  w.close();
  w = await oeffne(Object.assign({}, VERGLEICH, { schluesse: [] }));
  check('Ohne Schlussfolgerungen bleibt die Tabelle und eine ehrliche Aussage', !!w.document.querySelector('.cvz-vgl table') && /keinen klaren Unterschied/.test(text(w.document.querySelector('.cvz-vgl'))));
  w.close();
  for (const leer of [null, undefined, '', 7, {}, { seiten: [], zeilen: [] }, { seiten: 'x', zeilen: VERGLEICH.zeilen }]) {
    w = await oeffne(leer);
    check('Ohne Vergleich erscheint nichts: ' + JSON.stringify(leer), !!w.CVZ_REPORT && !w.document.querySelector('.cvz-vgl'));
    w.close();
  }
  check('Script ohne innerHTML, border-radius und Gedankenstriche', SKRIPT.length > 0 && !/innerHTML|border-radius|[\u2013\u2014]/.test(SKRIPT));
  console.log(fehler ? '\n' + fehler + ' Pruefung(en) rot' : '\nAlle Pruefungen gruen');
  process.exit(fehler ? 1 : 0);
})().catch((e) => { console.log('FEHLER', e.message); process.exit(1); });
