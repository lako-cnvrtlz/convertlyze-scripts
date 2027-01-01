// Prüft die Farbwelt aller Skripte (SPEC-105, AK-4 bis AK-7 und AK-13). Ohne Browser und ohne Pakete.
// Start: node tests/test-farbwelt.js
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const AUSGELASSEN = ['.git', '.github', 'tests', 'node_modules'];
const ALT = /(#|%23)(4fd1c5|38b2ac|38b2a8|0d1117|161b22|161b27|1a2133|141b24)\b|rgba?\(\s*(79,\s*209,\s*197|13,\s*17,\s*23)/i;
const SCORES = { 8: '#5FBF95', 6: '#A8D08D', 4: '#E8CB6A' };
const PETROL = '#0B1F22';
const KARTE = '#17343A';
const TEXTFARBEN = { Nebelweiß: '#EDF3F1', Salbei: '#A9C9C4', 'Salbei gedämpft': '#8FAFAB', Nebentext: '#B7CAC6', Rot: '#F47C88', Gelb: '#E8CB6A', Grün: '#5FBF95' };

let fehler = 0;
function check(name, ok, info) {
  if (!ok) fehler++;
  console.log((ok ? 'ok   ' : 'ROT  ') + name + (!ok && info ? ': ' + info : ''));
}
function dateien(ordner) {
  return fs.readdirSync(ordner, { withFileTypes: true }).flatMap((e) => {
    if (AUSGELASSEN.includes(e.name)) return [];
    const p = path.join(ordner, e.name);
    return e.isDirectory() ? dateien(p) : e.name.endsWith('.md') ? [] : [p];
  });
}
function helligkeit(hex) {
  const l = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
}
function kontrast(a, b) {
  const [hell, dunkel] = [helligkeit(a), helligkeit(b)].sort((x, y) => y - x);
  return (hell + 0.05) / (dunkel + 0.05);
}

// farbwelt.js sucht die alten Farben in Webflow-Embeds und ersetzt sie dort, sie stehen nur in Suchmustern.
const alle = dateien(ROOT).filter((p) => path.basename(p) !== 'farbwelt.js').map((p) => ({ name: path.relative(ROOT, p), text: fs.readFileSync(p, 'utf8') }));

const mitAlt = alle.filter((d) => ALT.test(d.text)).map((d) => d.name + ' (' + d.text.match(ALT)[0] + ')');
check('AK-4, AK-13: keine alten Farben', mitAlt.length === 0, mitAlt.join(', '));

// Apricot steht nur in der Variable --cvz-cta, damit es nirgends nebenbei auftaucht.
const lose = alle.filter((d) => /#FF8A5C/i.test(d.text.replace(/var\(--cvz-cta,\s*#FF8A5C\)/gi, ''))).map((d) => d.name);
check('AK-5: Apricot nur über var(--cvz-cta)', lose.length === 0, lose.join(', '));
// Erlaubt ist die Variable nur als Fläche oder Rand eines Buttons, nie als Schriftfarbe.
const alsSchrift = alle.filter((d) => /(^|[^-])color\s*:\s*var\(--cvz-cta/i.test(d.text)).map((d) => d.name);
check('AK-5: Apricot nie als Schriftfarbe', alsSchrift.length === 0, alsSchrift.join(', '));

{
  const text = fs.readFileSync(path.join(ROOT, 'farbwelt.js'), 'utf8').replace(/\\"/g, "'");
  const ohneSuche = text.replace(/\[(?:style|fill|stroke|stop-color)[^\]]*\]/g, '').replace(/^    \[\/.*?\/gi?, /gm, '');
  check('AK-2: farbwelt.js setzt keine alten Farben', !ALT.test(ohneSuche), (ohneSuche.match(ALT) || [''])[0]);
  check('AK-1: Apricot in farbwelt.js nur als Fläche oder Rand', !/[{;]color:#FF/i.test(text));
}

for (const [datei, name] of [['dashboard.js', 'score'], ['report.js', 's'], ['beispielanalyse.js', 's']]) {
  const text = alle.find((d) => d.name === datei).text;
  for (const [ab, farbe] of Object.entries(SCORES)) {
    check(`AK-6: ${datei}, Score ab ${ab}`, new RegExp(`if \\(${name} >= ${ab}\\)\\s+return '${farbe}'`).test(text), farbe + ' fehlt');
  }
}

for (const [name, farbe] of Object.entries(TEXTFARBEN)) {
  for (const grund of [PETROL, KARTE]) check(`AK-7: ${name} auf ${grund}`, kontrast(farbe, grund) >= 4.5, kontrast(farbe, grund).toFixed(2));
}
check('AK-7: Petrol auf Apricot', kontrast(PETROL, '#FF8A5C') >= 4.5);

console.log(fehler ? `\n${fehler} Prüfungen rot` : '\nAlle Prüfungen grün');
process.exit(fehler ? 1 : 0);
