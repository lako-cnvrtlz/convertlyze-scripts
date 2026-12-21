// Sucht in den Oberflächen-Skripten nach Begriffen, die es nicht mehr geben soll (SPEC-068, AK-5),
// und prüft, dass der Aufbau-Chat die Nachrichten zählt und anzeigt (AK-12).
// Kommentarzeilen werden übersprungen, geprüft werden die Texte, die Nutzer sehen.
// Aufruf: node tests/test-alte-begriffe.js
'use strict';
const fs = require('fs');
const path = require('path');

let fails = 0;
function check(name, ok, detail) {
  console.log((ok ? 'OK     ' : 'FEHLER ') + name + (ok ? '' : '  ' + (detail || '')));
  if (!ok) fails++;
}
const lies = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

const ALT = /Aufbau-Sessions?|Sessions? kaufen|Sessions-Kontingent|Sessions übrig|Eine Session|Deine Session|10er|unbegrenzt/;
const dateien = ['dashboard.js', 'landingpage-agent/app.js', 'pricing-script.js', 'register-script.js'];
for (const f of dateien) {
  const treffer = lies(f).split('\n')
    .map((zeile, i) => ({ zeile, nr: i + 1 }))
    .filter(x => !/^\s*(\/\/|\*|\/\*)/.test(x.zeile) && ALT.test(x.zeile))
    .map(x => f + ':' + x.nr);
  check(f + ': keine alten Begriffe in Texten', treffer.length === 0, treffer.join(', '));
}

const app = lies('landingpage-agent/app.js');
check('Aufbau-Chat: Zähler "Nachrichten x von y" vorhanden', /Nachrichten \$\{[^}]+\} von \$\{[^}]+\}/.test(app), '');
check('Aufbau-Chat: Zähler wird aus der Antwort des Servers gefüllt', /messages_used/.test(app) && /messages_limit/.test(app), '');
check('Aufbau-Chat: Eingabe wird bei erreichter Grenze gesperrt', /cvzApplyMessageLimit/.test(app), '');

if (fails > 0) { console.log('\n' + fails + ' Prüfung(en) fehlgeschlagen.'); process.exit(1); }
console.log('\nAlle Prüfungen bestanden.');
