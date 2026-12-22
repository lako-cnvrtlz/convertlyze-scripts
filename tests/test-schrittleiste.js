// Prüft die Schrittleiste (Aufruf: node tests/test-schrittleiste.js).
'use strict';
const fs = require('fs');
const path = require('path');
const app = fs.readFileSync(path.join(__dirname, '..', 'landingpage-agent', 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, '..', 'landingpage-agent', 'style.css'), 'utf8');
let failed = 0;
function check(name, ok) { if (!ok) { failed++; console.log('FEHLER', name); } else console.log('OK', name); }

const m = app.match(/function cvzRenderSteps\(\) \{[\s\S]*?\n\}/);
check('cvzRenderSteps gefunden', !!m);
const el = { innerHTML: '' };
const cvzState = { step: 1 };
const CVZ_STEP_LABELS = { a: 'Seitentyp', b: 'Thema', c: 'Ziel', d: 'Angebot', e: 'Wettbewerber' };
const cvzStepKeys = () => ['a', 'b', 'c', 'd', 'e'];
const document = { getElementById: () => el };
new Function('document', 'window', 'cvzState', 'CVZ_STEP_LABELS', 'cvzStepKeys', m[0] + '; cvzRenderSteps();')(document, {}, cvzState, CVZ_STEP_LABELS, cvzStepKeys);
const html = el.innerHTML;
check('Jeder Schritt hat Nummer und Name getrennt', (html.match(/class="step-n"/g) || []).length === 5 && (html.match(/class="step-l"/g) || []).length === 5);
check('Schrittname bleibt lesbar', /Seitentyp/.test(html) && /Wettbewerber/.test(html));
check('Aktiver Schritt ist markiert', /class="step active"/.test(html));
check('Mobil zeigt nur der aktive Schritt seinen Namen', /@media \(max-width: 767px\)[\s\S]*\.cvz-steps \.step:not\(\.active\) \.step-l\s*\{\s*display:\s*none/.test(css));
check('Keine Gedankenstriche', !/[\u2013\u2014]/.test(m[0]));
if (failed) { console.log(failed + ' Prüfung(en) fehlgeschlagen.'); process.exit(1); }
console.log('Alle Prüfungen bestanden.');
