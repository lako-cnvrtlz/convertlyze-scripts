// Prueft die Zustimmungsseite fuer KI-Apps (SPEC-100, AK-2, AK-3, AK-35 und SPEC-103, AK-1 bis AK-8).
// Start: NODE_PATH=/pfad/zu/node_modules node tests/test-zustimmung.js
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const DATEI = path.join(__dirname, '..', 'auth', 'zustimmung.js');
const CODE = fs.existsSync(DATEI) ? fs.readFileSync(DATEI, 'utf8') : '';
let fehler = 0;
function check(name, ok, detail) { console.log((ok ? 'OK ' : 'FEHLER ') + name + (ok ? '' : '  ' + (detail || ''))); if (!ok) fehler++; }
const warte = () => new Promise((r) => setTimeout(r, 40));

const CLAUDE = 'https://claude.ai/api/mcp/auth_callback';
const CHATGPT = 'https://chatgpt.com/connector/oauth/Ab3_x-9';
const CHATGPT_FEST = 'https://chatgpt.com/connector_platform_oauth_redirect';
const DETAILS = { authorization_id: 'anfrage-1', redirect_uri: CLAUDE, client: { id: 'app-1', name: 'Claude' }, user: { email: 'anna@example.com' }, scope: 'openid email' };

async function oeffne(o) {
  o = Object.assign({ ziel: { data: true, error: null }, details: { data: DETAILS }, angemeldetVor: 3600, suche: '?authorization_id=anfrage-1' }, o);
  const dom = new JSDOM('<main id="cvz-zustimmung"></main>', { url: 'https://www.convertlyze.com/member/app-verbinden' + o.suche, runScripts: 'outside-only' });
  const w = dom.window;
  const log = { aufrufe: [], ziel: null, neuGeladen: 0, abgemeldet: 0 };
  const sitzung = o.ohneSitzung ? null : { user: { email: 'anna@example.com', last_sign_in_at: new Date(Date.now() - o.angemeldetVor * 1000).toISOString() } };
  const oauth = {
    getAuthorizationDetails: async (id) => { log.aufrufe.push('details ' + id); return o.details; },
    approveAuthorization: async (id, opt) => { log.aufrufe.push('erlauben ' + id + ' ' + opt.skipBrowserRedirect); return o.antwort || { data: { redirect_url: CLAUDE + '?code=abc' } }; },
    denyAuthorization: async (id, opt) => { log.aufrufe.push('ablehnen ' + id + ' ' + opt.skipBrowserRedirect); return { data: { redirect_url: CLAUDE + '?error=access_denied' } }; },
  };
  const rpc = async (name, werte) => {
    log.aufrufe.push('ziel ' + name + ' ' + werte.p_anfrage + ' ' + werte.p_adresse);
    if (o.ziel instanceof Error) throw o.ziel;
    return o.ziel;
  };
  w.cvzAuth = { client: async () => ({ rpc, auth: { oauth, getSession: async () => ({ data: { session: sitzung } }) } }), abmelden: async () => { log.abgemeldet++; } };
  // jsdom laesst sich nicht weiterleiten, deshalb ersetzt der Test nur den letzten Schritt.
  w.cvzZustimmungTest = { gehe: (z) => { log.ziel = z; }, neuLaden: () => { log.neuGeladen++; } };
  if (o.imRahmen) w.cvzZustimmungTest.imRahmen = true;
  w.eval(CODE);
  await warte();
  const d = w.document;
  return {
    log, d, text: () => d.getElementById('cvz-zustimmung').textContent,
    knopf: (t) => [...d.querySelectorAll('button')].find((b) => b.textContent === t),
    async klick(t) { const b = this.knopf(t); if (!b) throw new Error('Knopf fehlt: ' + t + ' in ' + this.text()); b.click(); await warte(); },
  };
}

(async () => {
  let s = await oeffne();
  check('AK-35: fragt zuerst nach dem Konto', /anna@example\.com/.test(s.text()) && s.knopf('Weiter mit diesem Konto') && s.knopf('Anderes Konto verwenden'), s.text());
  check('AK-35: die Anfrage ist dabei noch nicht geladen', s.log.aufrufe.length === 0, s.log.aufrufe.join());
  await s.klick('Anderes Konto verwenden');
  check('AK-35: meldet ab und laedt dieselbe Adresse neu', s.log.abgemeldet === 1 && s.log.neuGeladen === 1 && s.log.aufrufe.length === 0, JSON.stringify(s.log));

  s = await oeffne();
  await s.klick('Weiter mit diesem Konto');
  const t = s.text();
  check('AK-2: App, Ziel, Konto', /Claude/.test(t) && /claude\.ai/.test(t) && /anna@example\.com/.test(t), t);
  check('AK-2: Rechte in einfachen Worten', /deine Ergebnisse und die deines Teams lesen/.test(t) && /Nach deiner Bestätigung in der App kann sie Analysen starten/.test(t) && /verbraucht dein Kontingent/.test(t) && /Kaufen, kündigen oder löschen kann sie nichts/.test(t), t);
  check('AK-35: Hinweis auf das Claude-Konto im Browser', /Verbunden wird das Claude-Konto, das gerade in diesem Browser angemeldet ist/.test(t), t);
  check('AK-2: beide Knöpfe', s.knopf('Erlauben') && s.knopf('Ablehnen'));
  check('Bedienung: Überschrift hat den Fokus', s.d.activeElement && s.d.activeElement.tagName === 'H1', s.d.activeElement && s.d.activeElement.tagName);
  await s.klick('Erlauben');
  check('Erlauben leitet zu Claude zurück', s.log.aufrufe.includes('erlauben anfrage-1 true') && s.log.ziel === CLAUDE + '?code=abc', JSON.stringify(s.log));

  s = await oeffne({ angemeldetVor: 20 });
  check('Wer sich gerade angemeldet hat, wird nicht nach dem Konto gefragt', Boolean(s.knopf('Erlauben')), s.text());
  await s.klick('Ablehnen');
  check('Ablehnen leitet zurück', s.log.ziel === CLAUDE + '?error=access_denied' && !s.log.aufrufe.some((a) => a.startsWith('erlauben')), JSON.stringify(s.log));

  for (const adresse of ['https://boese.test/cb', 'http://claude.ai/api/mcp/auth_callback', 'https://claude.ai.boese.test/api/mcp/auth_callback', 'https://claude.ai/anderer-pfad', 'https://claude.ai@boese.test/api/mcp/auth_callback', 'http://localhost/callback', 'http://localhost:1234/anders', 'https://localhost:1234/callback', 'http://localhost.boese.test:1234/callback', 'http://127.0.0.2:1234/callback', 'http://localhost:1234@boese.test/callback', 'javascript:alert(1)', '', undefined]) {
    s = await oeffne({ angemeldetVor: 5, details: { data: { ...DETAILS, redirect_uri: adresse } } });
    check('AK-3: Zieladresse abgelehnt: ' + adresse, !s.knopf('Erlauben') && /nicht möglich/.test(s.text()), s.text());
  }
  s = await oeffne({ angemeldetVor: 5, details: { data: { ...DETAILS, redirect_uri: 'https://claude.com/api/mcp/auth_callback' } } });
  check('AK-3: claude.com ist erlaubt', Boolean(s.knopf('Erlauben')));

  for (const lokal of ['http://localhost:54321/callback', 'http://127.0.0.1:54321/callback']) {
    s = await oeffne({ angemeldetVor: 5, details: { data: { ...DETAILS, redirect_uri: lokal, client: { id: 'app-2', name: 'Claude Code' } } }, antwort: { data: { redirect_url: lokal + '?code=abc' } } });
    check('AK-3: Programm auf dem eigenen Rechner ist erlaubt: ' + lokal, Boolean(s.knopf('Erlauben')), s.text());
    check('AK-38: warnt, dass der Name nicht geprüft ist', /Programm auf diesem Rechner/.test(s.text()) && /nicht prüfen/.test(s.text()) && /gerade selbst gestartet/.test(s.text()), s.text());
    check('AK-38: kein Hinweis auf das Claude-Konto im Browser', !/Claude-Konto, das gerade/.test(s.text()) && !/Anbieter von Claude/.test(s.text()), s.text());
    await s.klick('Erlauben');
    check('AK-3: leitet an das Programm zurück', s.log.ziel === lokal + '?code=abc', JSON.stringify(s.log));
  }
  s = await oeffne({ angemeldetVor: 5, antwort: { data: { redirect_url: 'http://localhost:54321/callback?code=abc' } } });
  await s.klick('Erlauben');
  check('AK-3: Rückleitung muss zum angezeigten Ziel passen', s.log.ziel === null && /nicht möglich/.test(s.text()), JSON.stringify(s.log));

  s = await oeffne({ angemeldetVor: 5 });
  check('Beim Verbinden gibt es nichts auszufüllen', s.d.querySelectorAll('input').length === 0 && !/Programm auf diesem Rechner/.test(s.text()), s.text());

  s = await oeffne({ angemeldetVor: 5, antwort: { data: { redirect_url: 'https://boese.test/?code=abc' } } });
  await s.klick('Erlauben');
  check('AK-3: auch die Rückleitung wird geprüft', s.log.ziel === null && /nicht möglich/.test(s.text()), s.text());

  s = await oeffne({ angemeldetVor: 5, details: { data: { redirect_url: CLAUDE + '?code=neu' } } });
  check('Schon erteilte Zustimmung: direkt zurück', s.log.ziel === CLAUDE + '?code=neu', JSON.stringify(s.log));

  s = await oeffne({ angemeldetVor: 5, details: { data: { ...DETAILS, redirect_uri: 'http://localhost:54321/callback', client: { name: '<img src=x onerror=alert(1)>' } } } });
  check('Name der App wird nie als HTML gelesen', !s.d.querySelector('img') && s.text().includes('<img'), s.text());

  s = await oeffne({ angemeldetVor: 5, details: { data: null, error: { status: 404, message: 'authorization not found' } } });
  check('Abgelaufene Anfrage: verständlicher Hinweis', /abgelaufen/.test(s.text()) && /deiner KI-App/.test(s.text()) && !/Claude/.test(s.text()) && !/authorization/.test(s.text()), s.text());
  s = await oeffne({ angemeldetVor: 5, details: { data: null, error: { status: 500, message: 'kaputt' } } });
  check('Störung: neuer Versuch möglich', Boolean(s.knopf('Erneut versuchen')) && /deiner KI-App/.test(s.text()) && !/Claude/.test(s.text()) && !/kaputt/.test(s.text()), s.text());

  // SPEC-103: Der Zugang darf nur für unseren Server gedacht sein.
  s = await oeffne({ angemeldetVor: 5 });
  check('SPEC-103 AK-4: richtige Zieladresse, Zustimmung wie bisher', Boolean(s.knopf('Erlauben')), s.text());
  check('SPEC-103 AK-1: fragt nach genau unserer Adresse, bevor die Anfrage geladen wird',
    s.log.aufrufe[0] === 'ziel mcp_ziel_passt anfrage-1 https://mcp.convertlyze.com/mcp' && s.log.aufrufe[1] === 'details anfrage-1', s.log.aufrufe.join());
  s = await oeffne({ angemeldetVor: 5, ziel: { data: false, error: null }, details: { data: { redirect_url: CLAUDE + '?code=neu' } } });
  check('SPEC-103 AK-1, AK-2: fremde oder fehlende Zieladresse wird nie geladen und nie weitergeleitet',
    !s.log.aufrufe.some((a) => a.startsWith('details')) && s.log.ziel === null && s.d.querySelectorAll('button').length === 0, JSON.stringify(s.log));
  check('SPEC-103 AK-1: verständliche Erklärung', /gehört nicht zu Convertlyze/.test(s.text()) && /anderen Server/.test(s.text()), s.text());
  for (const [name, ziel] of [['Fehler', { data: null, error: { status: 500, message: 'kaputt' } }], ['Abbruch', new Error('kaputt')], ['unklare Antwort', { data: 'ja', error: null }]]) {
    s = await oeffne({ angemeldetVor: 5, ziel });
    check('SPEC-103 AK-3: nicht prüfbar (' + name + '), kein Erlauben, neuer Versuch', !s.knopf('Erlauben') && Boolean(s.knopf('Erneut versuchen')) && !s.log.aufrufe.some((a) => a.startsWith('details')) && !/kaputt/.test(s.text()), s.text());
  }
  s = await oeffne({ angemeldetVor: 5, ziel: { data: null, error: null } });
  check('SPEC-103 AK-3: unbekannte Anfrage gilt als abgelaufen', /abgelaufen/.test(s.text()) && !s.knopf('Erlauben') && !s.log.aufrufe.some((a) => a.startsWith('details')), s.text());

  // SPEC-103: ChatGPT
  for (const ziel of [CHATGPT, CHATGPT_FEST]) {
    s = await oeffne({ angemeldetVor: 5, details: { data: { ...DETAILS, redirect_uri: ziel, client: { id: 'app-3', name: 'Claude' } } }, antwort: { data: { redirect_url: ziel + '?code=abc' } } });
    check('SPEC-103 AK-5: ChatGPT ist erlaubt: ' + ziel, Boolean(s.knopf('Erlauben')) && /chatgpt\.com/.test(s.text()), s.text());
    check('SPEC-103 AK-7: nennt ChatGPT und OpenAI, nie Claude, auch wenn sich die App so nennt',
      /^ChatGPT möchte/.test(s.text()) && /Verbunden wird das ChatGPT-Konto, das gerade in diesem Browser angemeldet ist\./.test(s.text()) && /gehen an OpenAI, den Anbieter von ChatGPT\./.test(s.text()) && !/Claude|Anthropic/.test(s.text()), s.text());
    await s.klick('Erlauben');
    check('SPEC-103 AK-5: leitet zu ChatGPT zurück', s.log.ziel === ziel + '?code=abc', JSON.stringify(s.log));
  }
  s = await oeffne({ angemeldetVor: 5, details: { data: { ...DETAILS, client: { id: 'app-1', name: 'ChatGPT' } } } });
  check('SPEC-103 AK-7: Claude nennt nie ChatGPT oder OpenAI', /^Claude möchte/.test(s.text()) && /gehen an Anthropic, den Anbieter von Claude\./.test(s.text()) && !/ChatGPT|OpenAI/.test(s.text()), s.text());
  for (const adresse of ['http://chatgpt.com/connector/oauth/abc', 'https://chatgpt.com/connector/oauth/', 'https://chatgpt.com/connector/oauth', 'https://chatgpt.com/connector/oauth/abc/def', 'https://chatgpt.com/connector/oauth/abc/', 'https://chatgpt.com/connector/oauth/abc%2Fdef', 'https://chatgpt.com/connector/oauth/../../boese', 'https://chatgpt.com/connector/oauth/' + 'a'.repeat(129), 'https://chatgpt.com/x/connector/oauth/abc', 'https://chatgpt.com/connector_platform_oauth_redirect/abc', 'https://chatgpt.com:8443/connector/oauth/abc', 'https://chatgpt.com.boese.test/connector/oauth/abc', 'https://boese.chatgpt.com/connector/oauth/abc', 'https://chatgpt.com@boese.test/connector/oauth/abc', 'https://anna@chatgpt.com/connector/oauth/abc', 'https://chat.openai.com/connector/oauth/abc', 'https://claude.ai/connector/oauth/abc', 'https://chatgpt.com/api/mcp/auth_callback']) {
    s = await oeffne({ angemeldetVor: 5, details: { data: { ...DETAILS, redirect_uri: adresse } } });
    check('SPEC-103 AK-6: Rückadresse abgelehnt: ' + adresse.slice(0, 70), !s.knopf('Erlauben') && /nicht möglich/.test(s.text()), s.text());
  }
  s = await oeffne({ angemeldetVor: 5, details: { data: { ...DETAILS, redirect_uri: CHATGPT } }, antwort: { data: { redirect_url: 'https://chatgpt.com/connector/oauth/andere?code=abc' } } });
  await s.klick('Erlauben');
  check('SPEC-103 AK-6: Rückleitung nur an dieselbe Kennung', s.log.ziel === null && /nicht möglich/.test(s.text()), JSON.stringify(s.log));
  s = await oeffne({ angemeldetVor: 5, details: { data: { redirect_url: CHATGPT + '?code=neu' } } });
  check('SPEC-103 AK-5: schon erteilte Zustimmung führt direkt zu ChatGPT zurück', s.log.ziel === CHATGPT + '?code=neu', JSON.stringify(s.log));

  s = await oeffne({ suche: '' });
  check('Ohne Anfrage: Hinweis statt Fehler', /deiner KI-App/.test(s.text()) && !/Claude/.test(s.text()) && s.log.aufrufe.length === 0 && !s.knopf('Weiter mit diesem Konto'), s.text());
  s = await oeffne({ imRahmen: true });
  check('In einer fremden Seite eingebettet: keine Knöpfe', s.d.querySelectorAll('button').length === 0 && s.log.aufrufe.length === 0 && /deiner KI-App/.test(s.text()) && !/Claude/.test(s.text()), s.text());
  process.exit(fehler ? 1 : 0);
})().catch((e) => { console.log('FEHLER ' + e.message); process.exit(1); });
