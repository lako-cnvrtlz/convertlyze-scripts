// Prüft landingpage-agent/article-suggestions.js (Aufruf: node tests/test-article-suggestions.js).
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');

global.window = {};
eval(fs.readFileSync(path.join(__dirname, '..', 'landingpage-agent', 'article-suggestions.js'), 'utf8'));
const S = global.window.CVZArticleSuggestions;

let failed = 0;
function check(name, ok) { if (!ok) { failed++; console.log('FEHLER', name); } else console.log('OK', name); }

const list = [
  { id: 'a1', title: '<img src=x>', benefit: 'Nutzen', kind: 'neuer_ansatz', basis: 'in den gelesenen Seiten nicht gefunden', decision: 'offen' },
  { id: 'a2', title: 'Kosten', benefit: 'Nutzen', kind: 'ueblich', basis: 'auf 2 von 3 gelesenen Seiten', decision: 'uebernommen' },
  { id: 'a3', title: 'Weg', benefit: 'Nutzen', kind: 'luecke', basis: 'x', decision: 'abgelehnt' },
];
const html = S.render(list);
check('Texte werden escaped', !html.includes('<img') && html.includes('&lt;img src=x&gt;'));
check('Art und Grundlage sichtbar', html.includes('Neuer Ansatz') && html.includes('Üblich') && html.includes('auf 2 von 3 gelesenen Seiten'));
check('Keine internen Bezeichnungen sichtbar', !/>[^<]*(neuer_ansatz|ueblich|uebernommen)[^<]*</.test(html));
check('Abgelehnte fehlen', !html.includes('Weg<'));
check('Offen: Übernehmen und Ablehnen', /data-cvz-sug="a1" data-cvz-decision="uebernommen"/.test(html) && /data-cvz-sug="a1" data-cvz-decision="abgelehnt"/.test(html));
check('Übernommen: zurücknehmen möglich', /data-cvz-sug="a2" data-cvz-decision="offen"/.test(html));
check('Einarbeiten erscheint bei Übernommenen', html.includes('data-cvz-apply'));
check('Ohne Übernommene kein Einarbeiten', !S.render([list[0]]).includes('data-cvz-apply'));
check('Ohne Vorschläge kein Block', S.render([]) === '' && S.render(undefined) === '');

process.exit(failed ? 1 : 0);
