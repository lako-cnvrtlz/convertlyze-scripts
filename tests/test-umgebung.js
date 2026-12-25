// Prüft umgebung.js: Auf convertlyze.com ändert sich nichts, überall sonst geht nichts an die Produktion.
// Aufruf: node tests/test-umgebung.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

let fails = 0;
function check(name, ok, detail) {
  console.log((ok ? 'OK     ' : 'FEHLER ') + name + (ok ? '' : '  ' + (detail || '')));
  if (!ok) fails++;
}

const code = fs.readFileSync(path.join(__dirname, '..', 'umgebung.js'), 'utf8');
const PROD = 'https://zpkifipmyeunorhtepzq.supabase.co';
const STAGING = 'https://lwzcnfijswgusocneedu.supabase.co';
const PROD_KEY = fs.readFileSync(path.join(__dirname, '..', 'login.js'), 'utf8')
  .match(/SUPABASE_ANON_KEY = '([^']+)'/)[1];

function seite(host) {
  const rufe = [];
  const badges = [];
  function XHR() {}
  XHR.prototype.open = function (methode, url) { this.url = url; };
  XHR.prototype.setRequestHeader = function (name, wert) { (this.kopf = this.kopf || {})[name] = wert; };
  const fetchOriginal = function (input, init) {
    rufe.push({ url: typeof input === 'string' ? input : input.url, init: init || {}, input });
    return Promise.resolve('antwort');
  };
  const window = {
    location: { hostname: host, href: 'https://' + host + '/preise' },
    fetch: fetchOriginal,
    XMLHttpRequest: XHR,
    navigator: { sendBeacon: (url) => { rufe.push({ url, beacon: true }); return true; } },
    Headers, Request, URL,
    console: { warn() {}, log() {} },
    document: {
      readyState: 'complete',
      body: { appendChild: (e) => badges.push(e) },
      createElement: () => ({ style: {}, setAttribute() {} }),
      addEventListener() {},
    },
  };
  window.window = window;
  vm.runInNewContext(code, window);
  return { window, rufe, badges, fetchOriginal, XHR };
}

(async () => {
  for (const host of ['convertlyze.com', 'www.convertlyze.com', 'WWW.Convertlyze.com']) {
    const s = seite(host);
    check('AK-2 ' + host + ': fetch bleibt unverändert', s.window.fetch === s.fetchOriginal);
    check('AK-2 ' + host + ': kein Hinweis', s.badges.length === 0);
    check('AK-2 ' + host + ': Umgebung heißt production', s.window.cvlyUmgebung === 'production');
  }

  for (const host of ['convertlyze-2.webflow.io', 'irgendwo.example', 'convertlyze.com.example', 'localhost']) {
    const s = seite(host);
    await s.window.fetch(PROD + '/functions/v1/stripe-portal?a=1', {
      method: 'POST', headers: { apikey: PROD_KEY, Authorization: 'Bearer ' + PROD_KEY }, body: '{}',
    });
    const r = s.rufe[0];
    check('AK-1 ' + host + ': Supabase geht an Staging', r && r.url === STAGING + '/functions/v1/stripe-portal?a=1', r && r.url);
    const h = r && new Headers(r.init.headers);
    check('AK-1 ' + host + ': kein Produktionsschlüssel im Kopf',
      h && h.get('apikey') !== PROD_KEY && h.get('authorization') !== 'Bearer ' + PROD_KEY && h.get('apikey').startsWith('eyJ'));
    check('AK-1 ' + host + ': Methode und Inhalt bleiben', r && r.init.method === 'POST' && r.init.body === '{}');
  }

  const s = seite('convertlyze-2.webflow.io');
  check('AK-3 Hinweis "Staging" wird angezeigt', s.badges.length === 1 && /Staging/.test(s.badges[0].textContent));

  for (const url of [
    'https://convertlyze-agent-api-production.up.railway.app/api/user/pending-checkout',
    'https://visibility-tracker-production-741c.up.railway.app/topics',
    'https://convertlyze-analysis-worker-production.up.railway.app/x',
  ]) {
    const vorher = s.rufe.length;
    let abgelehnt = false;
    await s.window.fetch(url).catch(() => { abgelehnt = true; });
    check('AK-1 gesperrt: ' + url, abgelehnt && s.rufe.length === vorher);
  }

  await s.window.fetch(new Request(PROD + '/rest/v1/plans', { headers: { apikey: PROD_KEY } }));
  const req = s.rufe[s.rufe.length - 1];
  check('AK-1 Request-Objekt wird umgeleitet', req.url === STAGING + '/rest/v1/plans', req.url);
  check('AK-1 Request-Objekt ohne Produktionsschlüssel', req.input.headers.get('apikey') !== PROD_KEY);

  await s.window.fetch('https://static.memberstack.com/x.js');
  check('andere Adressen bleiben', s.rufe[s.rufe.length - 1].url === 'https://static.memberstack.com/x.js');
  await s.window.fetch('/__js-canary-load');
  check('relative Adressen bleiben', s.rufe[s.rufe.length - 1].url === '/__js-canary-load');

  const x = new s.XHR();
  x.open('GET', PROD + '/rest/v1/plans');
  x.setRequestHeader('apikey', PROD_KEY);
  check('AK-1 XMLHttpRequest wird umgeleitet', x.url === STAGING + '/rest/v1/plans', x.url);
  check('AK-1 XMLHttpRequest ohne Produktionsschlüssel', x.kopf.apikey !== PROD_KEY);
  let geworfen = false;
  try { new s.XHR().open('GET', 'https://convertlyze-analysis-worker-production.up.railway.app/x'); } catch (e) { geworfen = true; }
  check('AK-1 XMLHttpRequest: Produktions-API gesperrt', geworfen);

  const n = s.rufe.length;
  const ok = s.window.navigator.sendBeacon('https://convertlyze-analysis-worker-production.up.railway.app/x', 'a');
  check('AK-1 sendBeacon: Produktions-API gesperrt', ok === false && s.rufe.length === n);

  console.log(fails ? '\n' + fails + ' Fehler' : '\nAlles OK');
  process.exit(fails ? 1 : 0);
})();
