// Prüft Landingpage- und Pillar-Formular in landingpage-agent/app.js (Aufruf: node tests/test-formular-landingpage.js).
'use strict';
const fs = require('fs');
const path = require('path');
const app = fs.readFileSync(path.join(__dirname, '..', 'landingpage-agent', 'app.js'), 'utf8');
const form = fs.readFileSync(path.join(__dirname, '..', 'landingpage-agent', 'article-form.js'), 'utf8');
let failed = 0;
function check(name, ok) { if (!ok) { failed++; console.log('FEHLER', name); } else console.log('OK', name); }

check('Keine Gedankenstriche in app.js', !/[\u2013\u2014]/.test(app));
check('Kein " - " als Gedankenstrich in Texten', !/[A-Za-zäöüß)\]] - [A-Za-zäöüß]/.test(app.split('\n').filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l) && /['"`>]/.test(l) && !/segments|\.sort|\.length|start >|Date\.now|score|- 1|- \(/.test(l)).join('\n')));
check('Keine Überschrift mit (optional)', !/class="cvz-label"[^>]*>[^<]*\(optional\)<\/label>/.test(app));
check('Hilfen sind als Fragezeichen zugänglich', /labelRow\(/.test(app) && /function labelRow/.test(form) && /labelRow: labelRow/.test(form) && /legend: legend/.test(form));
check('Produktkategorie hat ihr Fragezeichen', /labelRow\('Produktkategorie'[\s\S]{0,40}Bestimmt Argumentationsframework/.test(app));
check('Der Produktkategorie-Hinweis steht nicht mehr als Absatz', !/<p class="cvz-hint">Bestimmt Argumentationsframework/.test(app));
['Thema / Ziel-Keyword', 'Hauptzielgruppe (Persona)', 'Conversion-Ziel', 'USPs', 'Features'].forEach(t => {
  check('Pflichtstern bei ' + t, new RegExp("labelRow\\('" + t.replace(/[()/]/g, '\\$&') + "'[^\\n]*true").test(app));
});
check('Legende in mindestens fünf Schritten', (app.match(/CVZArticleForm\.legend\(\)/g) || []).length >= 5);
check('Fragezeichen werden bei jedem Schritt vorbereitet', /CVZArticleForm\.initTips\(\)/.test(app));
check('Link zum ICP-Assistenten bleibt', /icp-generator/.test(app));
if (failed) { console.log(failed + ' Prüfung(en) fehlgeschlagen.'); process.exit(1); }
console.log('Alle Prüfungen bestanden.');
