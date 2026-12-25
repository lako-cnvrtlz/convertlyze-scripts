// Mini-Spec Aufbau-Adresse, AK-1: Der Aufbau liegt unter /member/aufbau. Keine Datei verweist mehr auf die alte Adresse.
// Aufruf: node tests/test-aufbau-adresse.js
'use strict';
var fs = require('fs');
var path = require('path');

var root = path.join(__dirname, '..');
var failed = 0;
function check(name, ok, detail) {
  console.log((ok ? 'OK     ' : 'FEHLER ') + name + (ok ? '' : '  ' + (detail || '')));
  if (!ok) failed++;
}

function walk(dir, out) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (e) {
    if (e.name === 'node_modules' || e.name === '.git' || e.name === 'tests') return;
    var p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(js|css|html|md)$/.test(e.name)) out.push(p);
  });
  return out;
}

var alt = walk(root, []).filter(function (f) {
  return fs.readFileSync(f, 'utf8').indexOf('landingpage-assistant') !== -1;
});
check('AK-1 keine Datei nennt die alte Adresse', alt.length === 0, alt.join(', '));

var erwartet = {
  'pricing-script.js': "successPath = '/member/aufbau'",
  'dashboard.js': "NEW_LANDINGPAGE_URL: '/member/aufbau?new=1'",
  'seitenplaner/planerHandover.js': "BUILDER = '/member/aufbau'",
  'content-strategie/contentStrategyAgent.app.js': "landingpageAssistantUrl: '/member/aufbau'"
};
Object.keys(erwartet).forEach(function (f) {
  check('AK-1 ' + f + ' nutzt /member/aufbau', fs.readFileSync(path.join(root, f), 'utf8').indexOf(erwartet[f]) !== -1);
});
check('AK-1 Projekt-Link im Dashboard', fs.readFileSync(path.join(root, 'dashboard.js'), 'utf8').indexOf("'/member/aufbau?project='") !== -1);

process.exit(failed ? 1 : 0);
