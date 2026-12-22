// Prüft die reine Logik von landingpage-agent/article-form.js (Aufruf: node tests/test-article-form.js).
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const els = {};
global.window = {};
global.document = { getElementById: id => els[id] || null };
eval(fs.readFileSync(path.join(__dirname, '..', 'landingpage-agent', 'article-form.js'), 'utf8'));
const F = window.CVZArticleForm;

let failed = 0;
function check(name, ok) { if (!ok) { failed++; console.log('FEHLER', name); } else console.log('OK', name); }

const asset = { key: 'asset', label: 'Asset', required: true, kind: 'asset', help: { question: 'q', good: 'g', weak: 'w' }, asset_kinds: [{ key: 'kundenfall', label: 'Kundenfall' }] };
const thesis = { key: 'thesis', label: 'These', required: true, kind: 'text', help: { question: 'q', good: 'g', weak: 'w' } };
const opt = { key: 'counterargument', label: 'Gegenargument', required: false, kind: 'text', help: null };

check('Ohne Felder vom Backend ist der Typ nicht bereit', F.isReady('ratgeber') === false);
F.setFields({ ratgeber: [thesis, asset, opt], vergleich: [thesis, asset] });
check('Mit Feldern ist der Typ bereit', F.isReady('ratgeber') && F.isReady('vergleich'));
check('Landingpage und Pillar sind keine Artikeltypen', !F.isArticle('landingpage') && !F.isArticle('pillar'));

const state = { keyword: '"><img src=x>', target_audience: 'Vertriebsleiter', article: {} };
const html = F.renderTopic('ratgeber', state);
check('Eingaben werden escaped', !html.includes('<img src=x>') && html.includes('&lt;img src=x&gt;'));
check('Pflichtfelder sind markiert', html.includes('These (Pflicht)') && html.includes('Gegenargument (optional)'));
check('Ohne Anzeigetext ohne Gedankenstrich', !/[\u2013\u2014]/.test(html));

check('Leere Pflichtfelder werden gemeldet', /These/.test(F.validate('ratgeber', state) || ''));
state.article.thesis = 'Weniger Pflichtfelder.';
check('Asset ohne Art wird gemeldet', /Art/.test(F.validate('ratgeber', state) || ''));
state.article.asset = { kind: 'kundenfall', text: '' };
check('Asset ohne Beschreibung wird gemeldet', /beschreibe/.test(F.validate('ratgeber', state) || ''));
state.article.asset = { kind: 'kundenfall', text: '12 Vertriebler, Pflichtfelder von 19 auf 6.' };
check('Vollständig gefüllt gibt keinen Fehler', F.validate('ratgeber', state) === null);

state.article.counterargument = '';
const tb = F.buildTypeBrief('ratgeber', state);
check('type_brief enthält gefüllte Felder, leere optionale fehlen', tb.thesis && tb.asset.kind === 'kundenfall' && !('counterargument' in tb));

els['cvz-art-thesis'] = { value: '  Neue These  ' };
els['cvz-art-asset-kind'] = { value: 'kundenfall' };
els['cvz-art-asset-text'] = { value: ' Fall ' };
els['cvz-art-counterargument'] = { value: '' };
F.readTopic('ratgeber', state);
check('readTopic liest und trimmt', state.article.thesis === 'Neue These' && state.article.asset.text === 'Fall');

// ---- Optionsliste der Vergleichsseite (AK-27b) ----
const optField = { key: 'options', label: 'Verglichene Optionen', required: true, kind: 'options', help: { question: 'q', good: 'g', weak: 'w' }, min_options: 2, max_options: 6, option_kinds: [{ key: 'eigene_loesung', label: 'Eigene Lösung', needs_url: false }, { key: 'wettbewerber', label: 'Wettbewerber', needs_url: true }, { key: 'anderer_weg', label: 'Anderer Weg', needs_url: false }] };
F.setFields({ ratgeber: [thesis, asset], vergleich: [optField, thesis, asset] });
const vs = { keyword: 'ki sichtbarkeit tracken', target_audience: 'Marketingleiter', article: { thesis: 'These', asset: { kind: 'kundenfall', text: 'Fall' } } };
const vhtml = F.renderTopic('vergleich', vs);
check('Vergleich: Optionsliste startet mit zwei Zeilen', (vhtml.match(/class="cvz-art-option"/g) || []).length === 2);
check('Vergleich ohne Namen: Fehler', /Name/.test(F.validate('vergleich', vs) || ''));
vs.article.options = [{ name: 'Convertlyze', kind: 'eigene_loesung', url: '' }, { name: 'Tool A', kind: 'wettbewerber', url: '' }];
check('Wettbewerber ohne Link: Fehler mit Namen', /Tool A.*Link/.test(F.validate('vergleich', vs) || ''));
vs.article.options[1].url = 'javascript:alert(1)';
check('Link ohne https: Fehler', /https/.test(F.validate('vergleich', vs) || ''));
vs.article.options[1].url = 'https://tool-a.example/preise';
check('Gültige Liste: kein Fehler', F.validate('vergleich', vs) === null);
vs.article.options.push({ name: 'Manuelles Tracking', kind: 'anderer_weg', url: '' });
const vb = F.buildTypeBrief('vergleich', vs);
check('type_brief: Optionen ohne leere Links', vb.options.length === 3 && !('url' in vb.options[0]) && vb.options[1].url === 'https://tool-a.example/preise' && !('url' in vb.options[2]));
vs.article.options.push({ name: 'Zweite eigene', kind: 'eigene_loesung', url: '' });
check('Zwei eigene Lösungen: Fehler', /eigene Lösung/.test(F.validate('vergleich', vs) || ''));
vs.article.options = [{ name: '<b>x</b>', kind: 'anderer_weg', url: '' }, { name: 'y', kind: 'anderer_weg', url: '' }];
check('Optionsnamen werden escaped', !F.renderTopic('vergleich', vs).includes('<b>x</b>'));
check('Vergleich zeigt den Hinweis zu § 6 UWG und nennt, dass es keine Rechtsberatung ist', /§ 6 UWG/.test(vhtml) && /keine Rechtsberatung/.test(vhtml) && /nachprüfbare/.test(vhtml));
check('Ratgeber zeigt den Rechtshinweis nicht', !/§ 6 UWG/.test(F.renderTopic('ratgeber', { keyword: '', target_audience: '', article: {} })));
if (failed) { console.log(failed + ' Prüfung(en) fehlgeschlagen.'); process.exit(1); }
console.log('Alle Prüfungen bestanden.');
