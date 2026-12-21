// Prüft die Preis-Konfiguration in pricing-script.js und register-script.js.
// Es gibt Einzelkäufe nur als 1x und 5x, keine 10er-Pakete, und beide Skripte führen dieselbe Liste.
// Aufruf: node tests/test-pricing-config.js
'use strict';
const fs = require('fs');
const path = require('path');

let fails = 0;
function check(name, ok, detail) {
  console.log((ok ? 'OK     ' : 'FEHLER ') + name + (ok ? '' : '  ' + (detail || '')));
  if (!ok) fails++;
}

function lesePreise(datei) {
  const text = fs.readFileSync(path.join(__dirname, '..', datei), 'utf8');
  const block = text.match(/priceIds:\s*\{([\s\S]*?)\n\s*\},\n/);
  if (!block) throw new Error('priceIds nicht gefunden in ' + datei);
  const preise = {};
  const re = /'([a-z0-9-]+)':\s*\{\s*monthly:\s*'([^']+)',\s*annual:\s*'([^']+)'/g;
  let m;
  while ((m = re.exec(block[1]))) preise[m[1]] = { monthly: m[2], annual: m[3] };
  const liste = text.match(/ppuPriceIds:\s*\[([\s\S]*?)\]/);
  const ppu = liste ? Array.from(liste[1].matchAll(/'([^']+)'/g)).map(x => x[1]) : null;
  return { preise, ppu };
}

const NEUE_STRATEGIE_5 = 'prc_strategie-5--kymqu0rzp';
const einzelkaeufe = ['pay-per-use', 'analyse-5', 'aufbau-1', 'aufbau-5', 'strategie-1', 'strategie-5'];

for (const datei of ['pricing-script.js', 'register-script.js']) {
  const { preise, ppu } = lesePreise(datei);
  const schluessel = Object.keys(preise);
  check(datei + ': kein 10er-Schlüssel', !schluessel.some(k => /-10$/.test(k)), schluessel.filter(k => /-10$/.test(k)).join());
  check(datei + ': keine 10er-Preis-ID', !Object.values(preise).some(p => /-10-/.test(p.monthly)), '');
  check(datei + ': alle sechs Einzelkäufe vorhanden', einzelkaeufe.every(k => preise[k]), einzelkaeufe.filter(k => !preise[k]).join());
  check(datei + ': Strategie 5x nutzt die neue Preis-ID', preise['strategie-5'] && preise['strategie-5'].monthly === NEUE_STRATEGIE_5, preise['strategie-5'] && preise['strategie-5'].monthly);
  if (ppu) {
    check(datei + ': ppuPriceIds ohne 10er', !ppu.some(id => /-10-/.test(id)), ppu.filter(id => /-10-/.test(id)).join());
    check(datei + ': ppuPriceIds enthält die neue Strategie-5x-ID', ppu.includes(NEUE_STRATEGIE_5), '');
    check(datei + ': ppuPriceIds enthält alle sechs Einzelkäufe', einzelkaeufe.every(k => ppu.includes(preise[k] && preise[k].monthly)), '');
  }
}

const a = lesePreise('pricing-script.js').preise;
const b = lesePreise('register-script.js').preise;
// Der Tracker steht nur im Registrierungsskript, er läuft auf der Preisseite über eine eigene Function.
const ohneTracker = Object.fromEntries(Object.entries(b).filter(([k]) => k !== 'tracker'));
check('Beide Skripte führen dieselbe Preisliste', JSON.stringify(a) === JSON.stringify(ohneTracker), 'pricing-script.js und register-script.js weichen ab');

if (fails > 0) { console.log('\n' + fails + ' Prüfung(en) fehlgeschlagen.'); process.exit(1); }
console.log('\nAlle Prüfungen bestanden.');
