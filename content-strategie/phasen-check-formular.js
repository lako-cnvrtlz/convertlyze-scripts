/* Phasen-Check: Formular auf /content-hub/content-strategie-check
 * Einbindung: Embed mit <div id="phasen-check-formular"></div> und diesem Skript (defer).
 * Die Schrift für Zahlen fällt ohne Geist Mono auf die Systemschrift zurück.
 */
(function () {
  'use strict';
  if (window._cvlyPcFormInit) return;
  var MOUNT_ID = 'phasen-check-formular';
  var HTML = "<style>\n#strategie-check{--t:#A9C9C4;--t2:#A9C9C4;--tdim:rgba(169,201,196,.1);--gr:#4ec68a;--am:#e3b341;--bg:#0B1F22;--bg2:#10282C;--panel:#17343A;--tx:#EDF3F1;--tx2:#B7CAC6;--mu:#8FAFAB;--bd2:rgba(169,201,196,.26);--bd3:#35565C;--rd:#de5b50;--mono:\"Geist Mono\",ui-monospace,monospace;--sans:Geist,ui-sans-serif,system-ui,sans-serif;width:100%;max-width:640px;margin:0 auto;text-align:left;font-family:var(--sans);color:var(--tx);line-height:1.5;border:1px solid var(--bd2);background:var(--panel);box-shadow:0 30px 80px -30px rgba(0,0,0,.7)}\n#strategie-check *{box-sizing:border-box}\n#strategie-check [hidden]{display:none!important}\n#strategie-check .sc-hd{display:flex;justify-content:space-between;align-items:center;padding:13px 22px;border-bottom:1px solid var(--bd3);background:var(--bg2);font:500 11px/1 var(--mono);letter-spacing:.08em;text-transform:uppercase;color:var(--mu)}\n#strategie-check .sc-hd b{color:var(--t);font-weight:500}\n#strategie-check .sc-bd{padding:24px 24px 22px}\n#strategie-check .sc-eb{margin:0 0 8px;font:500 12px/1 var(--mono);letter-spacing:.1em;text-transform:uppercase;color:var(--t)}\n#strategie-check .sc-h{margin:0 0 10px;font:700 24px/1.25 Syne,var(--sans);color:var(--tx)}\n#strategie-check .sc-p{margin:0 0 18px;font-size:15px;color:var(--tx2)}\n#strategie-check .sc-f{display:grid;gap:6px;margin:0 0 14px;font-size:13px;font-weight:500;color:var(--tx2)}\n#strategie-check .sc-f input{width:100%;height:auto;margin:0;padding:12px 13px;background:var(--bg);border:1px solid var(--bd2);border-radius:0;color:var(--tx);font:400 15px/1.3 var(--sans);outline:none;box-shadow:none;transition:border-color .15s}\n#strategie-check .sc-f input::placeholder{color:#5b6b7a}\n#strategie-check .sc-f input:focus{border-color:var(--t)}\n#strategie-check .sc-f input[aria-invalid=\"true\"]{border-color:var(--rd)}\n#strategie-check .sc-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}\n#strategie-check .sc-check{display:flex;gap:10px;align-items:flex-start;margin:4px 0 10px;font-size:13.5px;line-height:1.5;color:var(--tx2);cursor:pointer}\n#strategie-check .sc-check input{flex:none;width:18px;height:18px;margin:2px 0 0;accent-color:var(--t)}\n#strategie-check .sc-sm{margin:0 0 14px;font-size:12px;color:var(--mu)}\n#strategie-check .sc-sm a{color:var(--tx2)}\n#strategie-check .sc-err{min-height:20px;margin:0 0 10px;font-size:13px;color:#f1b3ad}\n#strategie-check .sc-btn{display:inline-flex;align-items:center;justify-content:center;width:100%;padding:15px 22px;margin:0;background:var(--t);color:#062421;border:1px solid var(--t);border-radius:0;font:600 16px/1 var(--sans);text-decoration:none;cursor:pointer;transition:background .15s}\n#strategie-check .sc-btn:hover{background:var(--t2);color:#062421}\n#strategie-check .sc-btn[disabled]{opacity:.6;cursor:wait}\n#strategie-check .sc-btn[aria-disabled=\"true\"]{opacity:.45;cursor:not-allowed;pointer-events:none}\n#strategie-check .sc-btn.sc-ghost{background:transparent;color:var(--t);margin-top:10px}\n#strategie-check .sc-btn.sc-ghost:hover{background:var(--tdim)}\n#strategie-check .sc-btn.sc-sm-btn{width:auto;padding:10px 14px;font-size:14px;margin:0}\n#strategie-check .sc-row{margin-top:6px}\n#strategie-check #sc-turnstile{margin:0 0 12px}\n#strategie-check .sc-steps{list-style:none;margin:0 0 16px;padding:0;display:grid;gap:6px}\n#strategie-check .sc-steps li{display:flex;align-items:center;gap:10px;font-size:14px;color:var(--mu)}\n#strategie-check .sc-steps i{flex:none;width:10px;height:10px;border:1px solid var(--bd2)}\n#strategie-check .sc-steps li.run{color:var(--tx)}\n#strategie-check .sc-steps li.run i{border-color:var(--t);animation:scpulse 1s ease-in-out infinite}\n#strategie-check .sc-steps li.ok{color:var(--tx2)}\n#strategie-check .sc-steps li.ok i{background:var(--t);border-color:var(--t)}\n@keyframes scpulse{50%{background:var(--t)}}\n#strategie-check .sc-done{margin:0 0 12px;padding:14px 16px;border:1px solid var(--bd3);background:var(--bg)}\n#strategie-check .sc-done p{margin:0 0 12px;font-size:14px;color:var(--tx2)}\n#strategie-check .sc-done p b{color:var(--tx)}\n#strategie-check .sc-link{display:flex;gap:8px;margin:0 0 12px}\n#strategie-check .sc-link input{flex:1;min-width:0;margin:0;padding:9px 10px;background:var(--bg);border:1px solid var(--bd2);border-radius:0;color:var(--tx2);font:400 12px/1.3 var(--mono);outline:none}\n#strategie-check .sc-note{margin:0 0 14px;font-size:13px;color:var(--tx2)}\n#strategie-check .sc-game{border:1px solid var(--bd2);background:var(--bg)}\n#strategie-check .sc-ghd{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 12px;border-bottom:1px solid var(--bd3);font:500 11px/1.3 var(--mono);color:var(--mu);text-transform:uppercase;letter-spacing:.06em}\n#strategie-check .sc-ghd b{color:var(--tx);font-weight:500}\n#strategie-check .sc-lives{display:inline-flex;gap:3px;vertical-align:middle}\n#strategie-check .sc-lives i{width:8px;height:8px;background:var(--t)}\n#strategie-check .sc-lives i.off{background:var(--bd3)}\n#strategie-check .sc-stage{position:relative;touch-action:none;user-select:none}\n#strategie-check .sc-stage canvas{display:block;width:100%;height:260px;cursor:pointer;touch-action:none}\n#strategie-check .sc-ghd>span:first-child{white-space:nowrap}\n#strategie-check .sc-gq{padding:12px 12px 8px;border-bottom:1px solid var(--bd3);min-height:62px;text-align:center}\n#strategie-check .sc-gq p{margin:0;font:600 15px/1.35 var(--sans);color:var(--tx)}\n#strategie-check .sc-gq .sc-gfb{margin-top:4px;font:500 11px/1.3 var(--mono);letter-spacing:.04em;text-transform:uppercase;min-height:14px}\n#strategie-check .sc-ov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;padding:16px;background:rgba(11,31,34,.9)}\n#strategie-check .sc-gt{margin:0;font:700 18px/1.2 Syne,var(--sans);color:var(--tx)}\n#strategie-check .sc-ov p{margin:0;font-size:13px;color:var(--tx2);max-width:36ch}\n#strategie-check .sc-leg{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 12px;font-size:12px;color:var(--tx2)}\n#strategie-check .sc-leg span{display:inline-flex;align-items:center;gap:6px}\n#strategie-check .sc-leg i{width:10px;height:10px}\n#strategie-check input:focus-visible,#strategie-check button:focus-visible,#strategie-check a:focus-visible{outline:2px solid var(--t);outline-offset:2px}\n@media (max-width:600px){#strategie-check .sc-bd{padding:20px 16px}#strategie-check .sc-hd{padding:12px 16px}#strategie-check .sc-h{font-size:21px}}\n@media (prefers-reduced-motion:reduce){#strategie-check .sc-steps li.run i{animation:none}}\n</style>\n<div id=\"strategie-check\" data-api-base=\"https://app.convertlyze.com\" data-turnstile-sitekey=\"\" data-report-url=\"/lp/strategie-check-ergebnis\" data-example-url=\"/loesungen/b2b-content-strategie-erstellen#cvmk-loesung\" data-privacy-url=\"/unternehmen/datenschutz\" data-consent-version=\"v1\" data-business-mail-only=\"1\" data-magnet-id=\"strategie-phasen-check\">\n<div class=\"sc-hd\"><span>Phasen-Check</span><b id=\"sc-state\">Kostenlos</b></div>\n<div class=\"sc-bd\">\n<section id=\"sc-form-state\" aria-labelledby=\"sc-title\">\n<p class=\"sc-eb\">Ohne Konto</p>\n<p class=\"sc-h\" id=\"sc-title\">Bei welchen Suchen zu deinem Thema stehst du in den Google-Top-10?</p>\n<p class=\"sc-p\">Wir prüfen Suchen aus den vier Phasen der Customer Journey und zeigen dir, wo Wettbewerber stehen. Den Link zum Ergebnis bekommst du sofort, zusätzlich per E-Mail.</p>\n<form id=\"sc-form\" novalidate>\n<label class=\"sc-f\">Thema<input name=\"topic\" type=\"text\" autocomplete=\"off\" maxlength=\"80\" placeholder=\"z. B. Bewerbermanagement Software\"></label>\n<label class=\"sc-f\">Deine Domain<input name=\"domain\" type=\"text\" inputmode=\"url\" autocomplete=\"url\" autocapitalize=\"off\" spellcheck=\"false\" placeholder=\"firma.de\"></label>\n<label class=\"sc-f\">Geschäfts-E-Mail<input name=\"email\" type=\"email\" autocomplete=\"email\" autocapitalize=\"off\" spellcheck=\"false\" placeholder=\"name@firma.de\"></label>\n<div class=\"sc-hp\" aria-hidden=\"true\"><label>Bitte leer lassen<input name=\"website\" type=\"text\" tabindex=\"-1\" autocomplete=\"off\"></label></div>\n<div id=\"sc-turnstile\"></div>\n<label class=\"sc-check\"><input type=\"checkbox\" name=\"marketing_consent\"><span>Ja, ich möchte per E-Mail Tipps zur Content-Strategie und Neuigkeiten von Convertlyze erhalten. Ich kann mich jederzeit abmelden.</span></label>\n<p class=\"sc-sm\">Wir verwenden deine E-Mail-Adresse, um dir das Ergebnis zu senden. Mehr dazu in der <a id=\"sc-privacy\" href=\"/unternehmen/datenschutz\">Datenschutzerklärung</a>.</p>\n<p id=\"sc-err\" class=\"sc-err\" role=\"alert\"></p>\n<button id=\"sc-submit\" class=\"sc-btn\" type=\"submit\">Check starten</button>\n</form>\n</section>\n<section id=\"sc-wait-state\" hidden>\n<p class=\"sc-eb\" id=\"sc-wait-eb\">Check läuft</p>\n<p class=\"sc-h\" id=\"sc-wait-h\">Dein Check läuft.</p>\n<ol class=\"sc-steps\" id=\"sc-steps\" aria-hidden=\"true\">\n<li><i></i>Suchen zu deinem Thema finden</li>\n<li><i></i>Suchen den vier Phasen zuordnen</li>\n<li><i></i>Google-Top-10 abfragen</li>\n<li><i></i>Ergebnis auswerten</li>\n</ol>\n<div class=\"sc-done\" id=\"sc-done\" role=\"status\">\n<p id=\"sc-done-txt\"><b>Ergebnis wird erstellt.</b> Der Button wird aktiv, sobald es fertig ist. Das dauert meist ein paar Minuten.</p>\n<a class=\"sc-btn\" id=\"sc-report-btn\" target=\"_blank\" rel=\"noopener\" aria-disabled=\"true\">Ergebnis ansehen</a>\n</div>\n<div class=\"sc-link\" id=\"sc-link-row\">\n<input type=\"text\" id=\"sc-report-link\" readonly aria-label=\"Link zu deinem Ergebnis\">\n<button class=\"sc-btn sc-ghost sc-sm-btn\" type=\"button\" id=\"sc-copy\">Kopieren</button>\n</div>\n<p class=\"sc-note\" id=\"sc-ok-mail\"></p>\n<p class=\"sc-note\" id=\"sc-ok-doi\" hidden>Wir haben dir außerdem eine E-Mail zur Bestätigung geschickt. Klick auf den Link darin, dann bekommst du die Tipps. Das Ergebnis bekommst du auch ohne Bestätigung.</p>\n<div class=\"sc-game\" id=\"sc-game\">\n<div class=\"sc-ghd\"><span>Phasen-Sortierer</span><span>Punkte <b id=\"sc-score\">0</b> · Rekord <b id=\"sc-best\">0</b> · <span class=\"sc-lives\" id=\"sc-lives\"><i></i><i></i><i></i></span></span></div>\n<div class=\"sc-gq\"><p id=\"sc-q\" aria-live=\"polite\"></p><p id=\"sc-gfb\" class=\"sc-gfb\" aria-live=\"polite\"></p></div>\n<div class=\"sc-stage\" id=\"sc-stage\">\n<canvas id=\"sc-canvas\" height=\"260\" aria-label=\"Spiel Phasen-Sortierer: Ordne Suchen ihrer Kaufphase zu\"></canvas>\n<div class=\"sc-ov\" id=\"sc-ov\">\n<p class=\"sc-gt\" id=\"sc-gtitle\">Welche Phase ist das?</p>\n<p id=\"sc-gtext\">Schieb jede Suche in ihre Kaufphase, bevor sie landet: Spur antippen oder Pfeiltasten. Rote Spam-Blöcke tippst du weg (Leertaste), sonst kosten sie ein Leben.</p>\n<div class=\"sc-leg\"><span><i style=\"background:#7aa2f7\"></i>Erforschung</span><span><i style=\"background:#A9C9C4\"></i>Bewertung</span><span><i style=\"background:#e3b341\"></i>Vergleich</span><span><i style=\"background:#4ec68a\"></i>Entscheidung</span></div>\n<button class=\"sc-btn sc-sm-btn\" type=\"button\" id=\"sc-gstart\">Spiel starten</button>\n</div>\n</div>\n</div>\n<button id=\"sc-retry\" class=\"sc-btn sc-ghost\" type=\"button\" hidden>Noch einmal versuchen</button>\n</section>\n<section id=\"sc-limit-state\" hidden>\n<p class=\"sc-eb\" id=\"sc-lim-eb\">Limit erreicht</p>\n<p class=\"sc-h\" id=\"sc-lim-h\"></p>\n<p class=\"sc-p\" id=\"sc-lim-p\"></p>\n<div class=\"sc-row\"><a id=\"sc-lim-cta\" class=\"sc-btn\" href=\"/loesungen/b2b-content-strategie-erstellen#cvmk-loesung\">Beispiel-Strategie ansehen</a></div>\n</section>\n</div>\n</div>";
  function init() {
    var root = document.getElementById(MOUNT_ID);
    if (!root || window._cvlyPcFormInit) return;
    window._cvlyPcFormInit = true;
    root.innerHTML = HTML; // fester Text aus dieser Datei, keine Nutzereingaben

(function () {
var root = document.getElementById("strategie-check");
if (!root || root.getAttribute("data-sc-init")) return;
root.setAttribute("data-sc-init", "1");
var $ = function (id) { return document.getElementById(id); };
var attr = function (n, d) { return root.getAttribute(n) || d || ""; };
var cfg = {
apiBase: attr("data-api-base").replace(/\/$/, ""),
siteKey: attr("data-turnstile-sitekey"),
reportUrl: attr("data-report-url", "/lp/strategie-check-ergebnis"),
exampleUrl: attr("data-example-url", "#cvmk-loesung"),
privacyUrl: attr("data-privacy-url", "/unternehmen/datenschutz"),
consentVersion: attr("data-consent-version"),
magnetId: attr("data-magnet-id", "strategie-phasen-check"),
businessOnly: attr("data-business-mail-only", "1") !== "0",
pollMs: 8000,
maxPolls: 90
};
var demo = !cfg.apiBase;
var params = new URLSearchParams(location.search);
var form = $("sc-form");
var STATES = ["sc-form-state", "sc-wait-state", "sc-limit-state"];
var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
var FREE_MAIL = ["gmail.com", "googlemail.com", "gmx.de", "gmx.net", "gmx.at", "gmx.ch", "web.de", "t-online.de", "freenet.de", "outlook.com", "outlook.de", "hotmail.com", "hotmail.de", "live.com", "live.de", "yahoo.com", "yahoo.de", "icloud.com", "me.com", "aol.com", "proton.me", "protonmail.com", "mail.de", "posteo.de"];
var turnstileToken = "";
var widgetId = null;
var job = { token: null, timer: null, stepTimer: null, polls: 0, started: 0, finished: false };
$("sc-privacy").href = cfg.privacyUrl;
$("sc-lim-cta").href = cfg.exampleUrl;
function show(id) { STATES.forEach(function (s) { $(s).hidden = s !== id; }); }
function setError(msg) { $("sc-err").textContent = msg || ""; }
function track(name, extra) {
try { (window.dataLayer = window.dataLayer || []).push(Object.assign({ event: name, magnet_id: cfg.magnetId }, extra || {})); } catch (e) {}
}
function normalizeDomain(raw) {
var v = (raw || "").trim().toLowerCase();
v = v.replace(/^[a-z]+:\/\//, "").replace(/^\/\//, "");
v = v.split(/[\/?#]/)[0].split("@").pop().split(":")[0].replace(/\.$/, "");
return v.replace(/^www\./, "");
}
function isFreeMail(email) {
var d = email.split("@").pop();
return FREE_MAIL.some(function (f) { return d === f; });
}
function cleanUtm(v) { return String(v || "").replace(/[^\p{L}\p{N} _.+%-]/gu, "").slice(0, 100).trim(); }
function readUtm(search) {
var p = new URLSearchParams(search), out = {};
UTM_KEYS.forEach(function (k) { var v = cleanUtm(p.get(k)); if (v) out[k] = v; });
return out;
}
function mark(name, ok, bad) {
form.elements[name].setAttribute("aria-invalid", ok ? "false" : "true");
if (!ok) bad.push(name);
}
function validate(d) {
var bad = [];
mark("topic", d.topic.length >= 3 && d.topic.length <= 80, bad);
mark("domain", /^[a-z0-9.-]+\.[a-z]{2,}$/.test(d.domain), bad);
mark("email", /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(d.email), bad);
if (bad.length) return "Bitte prüfe die rot markierten Felder.";
if (cfg.businessOnly && isFreeMail(d.email)) {
form.elements.email.setAttribute("aria-invalid", "true");
return "Bitte nutze eine Geschäfts-E-Mail-Adresse. Private Postfächer nehmen wir für den Check nicht an.";
}
if (cfg.siteKey && !turnstileToken) return "Bitte bestätige kurz, dass du kein Bot bist.";
return "";
}
if (cfg.siteKey) {
window.scTurnstileReady = function () {
widgetId = window.turnstile.render("#sc-turnstile", {
sitekey: cfg.siteKey, theme: "dark", language: "de",
callback: function (t) { turnstileToken = t; },
"expired-callback": function () { turnstileToken = ""; }
});
};
var ts = document.createElement("script");
ts.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?onload=scTurnstileReady&render=explicit";
ts.async = true;
document.head.appendChild(ts);
}
function resetTurnstile() {
turnstileToken = "";
try { if (widgetId !== null && window.turnstile) window.turnstile.reset(widgetId); } catch (e) {}
}
function start(payload) {
if (demo) {
return new Promise(function (r) { setTimeout(r, 700); }).then(function () {
var dm = params.get("scdemo");
if (dm === "domainlimit") return { status: "domain_limit", domain: payload.domain, limit: 5 };
if (dm === "iplimit") return { status: "ip_limit", limit: 5 };
if (dm === "daylimit") return { status: "daily_limit", limit: 50 };
if (dm === "blocked") return { status: "blocked" };
if (dm === "error") throw new Error("demo");
return { status: "admitted", token: "d".repeat(48) };
});
}
return fetch(cfg.apiBase + "/api/public/strategy-check", {
method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload)
}).then(function (r) {
if (!r.ok && r.status !== 422) throw new Error("HTTP " + r.status);
return r.json();
});
}
function reportLink(token) { return cfg.reportUrl + (cfg.reportUrl.indexOf("?") > -1 ? "&" : "?") + "t=" + encodeURIComponent(token); }
function setSteps(n, allDone) {
var lis = $("sc-steps").children;
for (var i = 0; i < lis.length; i++) lis[i].className = allDone || i < n ? "ok" : i === n ? "run" : "";
}
function tickSteps() {
if (job.finished) return;
var s = (Date.now() - job.started) / 1000;
setSteps(s < 20 ? 0 : s < 45 ? 1 : s < 100 ? 2 : 3, false);
}
function showWait(email, consent, token) {
job = { token: token, timer: null, stepTimer: null, polls: 0, started: Date.now(), finished: false };
$("sc-wait-eb").textContent = "Check läuft";
$("sc-wait-eb").style.color = "";
$("sc-wait-h").textContent = "Dein Check läuft.";
$("sc-state").textContent = "Läuft";
var p = $("sc-ok-mail");
p.textContent = "Zusätzlich schicken wir das Ergebnis an ";
var b = document.createElement("b"); b.textContent = email;
p.appendChild(b); p.appendChild(document.createTextNode(". Du kannst die Seite also auch schließen."));
$("sc-ok-doi").hidden = !consent;
$("sc-retry").hidden = true;
var btn = $("sc-report-btn");
btn.hidden = false;
btn.setAttribute("aria-disabled", "true");
btn.removeAttribute("href");
$("sc-done").hidden = !token;
$("sc-link-row").hidden = !token;
$("sc-steps").hidden = !token;
if (token) {
var link = new URL(reportLink(token), location.href).href;
$("sc-report-link").value = link;
$("sc-done-txt").innerHTML = "<b>Ergebnis wird erstellt.</b> Der Button wird aktiv, sobald es fertig ist. Das dauert meist ein paar Minuten.";
setSteps(0, false);
job.stepTimer = setInterval(tickSteps, 1000);
job.timer = setTimeout(poll, cfg.pollMs);
}
show("sc-wait-state");
game.ready();
}
function finish(status) {
job.finished = true;
clearInterval(job.stepTimer); clearTimeout(job.timer);
var btn = $("sc-report-btn");
if (status === "done") {
setSteps(4, true);
$("sc-wait-eb").textContent = "Fertig";
$("sc-wait-h").textContent = "Dein Ergebnis ist fertig.";
$("sc-state").textContent = "Fertig";
$("sc-done-txt").innerHTML = "<b>Fertig.</b> Dein Ergebnis wartet. Die E-Mail mit dem Link ist unterwegs.";
btn.href = reportLink(job.token);
btn.setAttribute("aria-disabled", "false");
track("strategie_check_done_in_form");
} else if (status === "failed") {
$("sc-wait-eb").textContent = "Abgebrochen";
$("sc-wait-eb").style.color = "#de5b50";
$("sc-wait-h").textContent = "Der Check konnte nicht abgeschlossen werden.";
$("sc-state").textContent = "Abgebrochen";
$("sc-steps").hidden = true;
$("sc-link-row").hidden = true;
$("sc-done-txt").textContent = "Wir haben es zweimal versucht. Meist liegt es an einer kurzen Störung bei der Google-Abfrage. Starte den Check einfach noch einmal.";
btn.hidden = true;
$("sc-retry").hidden = false;
track("strategie_check_failed_in_form");
} else {
$("sc-done-txt").innerHTML = "<b>Das dauert länger als üblich.</b> Der Check läuft weiter, du bekommst das Ergebnis per E-Mail. Der Link oben funktioniert, sobald es fertig ist.";
}
}
function poll() {
if (job.finished || !job.token) return;
job.polls++;
if (job.polls > cfg.maxPolls) return finish("timeout");
var req = demo
? new Promise(function (r) { r({ status: params.get("scdemo") === "failed" ? (job.polls > 1 ? "failed" : "running") : (job.polls >= 3 ? "done" : "running") }); })
: fetch(cfg.apiBase + "/api/public/strategy-check/status?t=" + encodeURIComponent(job.token), { cache: "no-store" })
.then(function (r) { return r.json(); });
req.then(function (res) {
if (res.status === "done" || res.status === "failed") return finish(res.status);
job.timer = setTimeout(poll, cfg.pollMs);
}).catch(function () { job.timer = setTimeout(poll, cfg.pollMs * 2); });
}
$("sc-copy").addEventListener("click", function () {
var inp = $("sc-report-link"), btn = this;
function done() { btn.textContent = "Kopiert"; setTimeout(function () { btn.textContent = "Kopieren"; }, 1800); }
try { navigator.clipboard.writeText(inp.value).then(done, function () { inp.select(); document.execCommand("copy"); done(); }); }
catch (e) { inp.select(); try { document.execCommand("copy"); done(); } catch (e2) {} }
track("strategie_check_link_copied");
});
$("sc-retry").addEventListener("click", function () {
game.stop();
$("sc-state").textContent = "Kostenlos";
setError(""); show("sc-form-state");
track("strategie_check_retry");
});
$("sc-report-btn").addEventListener("click", function () { if (job.finished) track("strategie_check_report_click"); });
function showLimit(kind, dom, limit) {
var h = $("sc-lim-h"), p = $("sc-lim-p");
h.textContent = "";
if (kind === "ip_limit") {
$("sc-lim-eb").textContent = "Tageslimit erreicht";
h.textContent = "Von deinem Anschluss sind heute schon " + (limit || 5) + " Checks gelaufen.";
p.textContent = "Ab Mitternacht kannst du wieder prüfen. Bis dahin zeigt dir die Beispiel-Strategie, was du in der vollständigen Content-Strategie bekommst.";
} else if (kind === "daily_limit") {
$("sc-lim-eb").textContent = "Für heute ausgebucht";
h.textContent = "Für heute sind alle kostenlosen Checks vergeben.";
p.textContent = "Ab Mitternacht geht es weiter. Bis dahin zeigt dir die Beispiel-Strategie, was du in der vollständigen Content-Strategie bekommst.";
} else {
$("sc-lim-eb").textContent = "Limit erreicht";
var span = document.createElement("span"); span.textContent = dom;
h.appendChild(document.createTextNode("Für ")); h.appendChild(span);
h.appendChild(document.createTextNode(" sind alle kostenlosen Checks verbraucht."));
p.textContent = "Pro Domain gibt es " + (limit || 5) + " kostenlose Checks. Jeder Check ist eine Momentaufnahme, weil sich Google-Ergebnisse ändern. Die Beispiel-Strategie zeigt, was du in der vollständigen Content-Strategie bekommst.";
}
show("sc-limit-state");
track("strategie_check_limit", { limit_type: kind });
}
function handle(res, d) {
if (res.status === "admitted") {
track("strategie_check_started", { opt_in: !!d.marketing_consent });
showWait(d.email, !!d.marketing_consent, typeof res.token === "string" && /^[0-9a-f]{48}$/.test(res.token) ? res.token : null);
} else if (/^(domain_limit|ip_limit|daily_limit)$/.test(res.status)) {
showLimit(res.status, res.domain || d.domain, res.limit);
} else if (res.status === "invalid" || res.detail) {
setError("Bitte prüfe deine Eingaben. Die Domain muss gültig sein und die E-Mail eine Geschäftsadresse.");
} else {
setError("Der Check konnte gerade nicht gestartet werden. Bitte versuch es später noch einmal.");
track("strategie_check_error", { reason: res.status || "unknown" });
}
}
form.addEventListener("submit", function (e) {
e.preventDefault();
var f = form.elements;
var consent = !!f.marketing_consent.checked;
var d = {
topic: f.topic.value.trim(),
domain: normalizeDomain(f.domain.value),
email: f.email.value.trim().toLowerCase(),
marketing_consent: consent,
magnet_id: cfg.magnetId,
turnstile_token: turnstileToken
};
if (consent && cfg.consentVersion) d.consent_version = cfg.consentVersion;
Object.assign(d, readUtm(location.search));
var msg = validate(d);
setError(msg);
if (msg) return;
if (f.website.value) {
if (!demo) start(Object.assign({ website: f.website.value }, d)).catch(function () {});
showWait(d.email, consent, null);
return;
}
var btn = $("sc-submit");
btn.disabled = true; btn.textContent = "Wird gestartet …";
start(d).then(function (res) { handle(res, d); })
.catch(function () {
setError("Der Check konnte gerade nicht gestartet werden. Bitte versuch es in einer Minute noch einmal.");
track("strategie_check_error", { reason: "network" });
})
.then(function () { resetTurnstile(); btn.disabled = false; btn.textContent = "Check starten"; });
});
var game = (function () {
var PH = [
{ k: "Erforschung", s: "Erforsch.", c: "#7aa2f7" },
{ k: "Bewertung", s: "Bewert.", c: "#A9C9C4" },
{ k: "Vergleich", s: "Vergl.", c: "#e3b341" },
{ k: "Entscheidung", s: "Entsch.", c: "#4ec68a" }
];
var Q = [
["was ist ein crm", 0], ["bewerbermanagement einfach erklärt", 0], ["was macht eine erp software", 0], ["warum gehen leads verloren", 0],
["vorteile digitaler zeiterfassung", 0], ["was bedeutet lead scoring", 0], ["urlaubsplanung in excel probleme", 0], ["was ist ein dokumentenmanagementsystem", 0],
["crm funktionen übersicht", 1], ["anforderungen an zeiterfassung software", 1], ["worauf bei der erp auswahl achten", 1], ["checkliste bewerbermanagement software", 1],
["erp cloud oder on premise", 1], ["personio erfahrungen", 1], ["hubspot crm erfahrungen", 1], ["lohnt sich ein crm für kleine firmen", 1],
["hubspot vs salesforce", 2], ["personio alternative", 2], ["pipedrive oder hubspot", 2], ["sap business one alternative", 2],
["erp software vergleich", 2], ["beste zeiterfassung app", 2], ["top 10 hr software", 2], ["datev oder lexoffice", 2],
["hubspot preise", 3], ["personio kosten pro mitarbeiter", 3], ["salesforce demo anfragen", 3], ["pipedrive testversion", 3],
["zeiterfassung kostenlos testen", 3], ["dms angebot anfordern", 3], ["erp anbieter hamburg", 3], ["lexoffice gutschein", 3]
];
var SPAM = ["Gekaufte Backlinks", "Keyword-Stuffing", "KI-Massentext", "Clickbait-Titel", "Linkfarm", "Duplicate Content", "Thin Content", "Kaputter Link", "Pop-up-Wand", "Fake-Bewertungen"];
var canvas, ctx, stage, W = 0, H = 260, dpr = 1, running = false, ready = false, last = 0, raf = 0;
var lane = 1, y = 0, cur = null, score = 0, lives = 3, streak = 0, best = 0, round = 0, bag = [], flash = null, spam = [];
try { best = parseInt(localStorage.getItem("sc_sort_best2") || "0", 10) || 0; } catch (e) {}
var LAND = H - 46;
function laneW() { return W / 4; }
function size() {
var r = stage.getBoundingClientRect();
var w = Math.max(240, Math.round(r.width));
var d = Math.min(window.devicePixelRatio || 1, 2);
if (w === W && d === dpr && canvas.width) { draw(); return; }
W = w; dpr = d;
canvas.width = W * dpr; canvas.height = H * dpr;
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
draw();
}
function hud() {
$("sc-score").textContent = score; $("sc-best").textContent = best;
var l = $("sc-lives").children;
for (var i = 0; i < l.length; i++) l[i].className = i < lives ? "" : "off";
}
function fb(text, ok) { var f = $("sc-gfb"); f.textContent = text; f.style.color = ok ? "#4ec68a" : "#de5b50"; }
function next() {
if (!bag.length) bag = Q.slice().sort(function () { return Math.random() - 0.5; });
cur = bag.pop(); y = 30; lane = Math.floor(Math.random() * 4); round++;
$("sc-q").textContent = "„" + cur[0] + "“";
var p = round < 5 ? 0 : Math.min(0.5, 0.15 + round * 0.02);
if (Math.random() < p && (round >= 12 || spam.length === 0)) addSpam();
if (round > 15 && Math.random() < 0.15) addSpam();
}
function addSpam() {
var l = Math.floor(Math.random() * 4);
spam.push({ lane: l, y: 10 - Math.random() * 40, v: speed() * (0.55 + Math.random() * 0.3), t: SPAM[Math.floor(Math.random() * SPAM.length)] });
}
function speed() { return Math.min(95, 30 + round * 1.6); }
function box(l, yy, w) { var lw = laneW(); return { x: l * lw + (lw - w) / 2, y: yy - 12, w: w, h: 24 }; }
function label(text, maxW) {
ctx.font = "600 10px 'Geist Mono', ui-monospace, monospace";
if (ctx.measureText(text).width <= maxW) return text;
while (text.length > 3 && ctx.measureText(text + "…").width > maxW) text = text.slice(0, -1);
return text + "…";
}
function spamLines(text, maxW) {
var one = (laneW() < 110 ? "" : "✕ ") + text;
ctx.font = "600 10px 'Geist Mono', ui-monospace, monospace";
if (ctx.measureText(one).width <= maxW) return [one];
var m = text.match(/^(.+?[- ])(.+)$/);
if (!m) return [label(text, maxW)];
return [label(m[1].trim(), maxW), label(m[2], maxW)];
}
function draw() {
if (!ctx) return;
var lw = laneW(), narrow = lw < 110, i;
ctx.clearRect(0, 0, W, H);
for (i = 0; i < 4; i++) {
if (i === lane && running) { ctx.fillStyle = "rgba(169,201,196,.07)"; ctx.fillRect(i * lw, 0, lw, H); }
if (i) { ctx.fillStyle = "rgba(169,201,196,.12)"; ctx.fillRect(i * lw, 0, 1, H); }
ctx.fillStyle = PH[i].c; ctx.fillRect(i * lw + 6, H - 28, lw - 12, 3);
ctx.font = "500 " + (narrow ? 10 : 11) + "px 'Geist Mono', ui-monospace, monospace";
ctx.textAlign = "center"; ctx.textBaseline = "middle";
ctx.fillStyle = "#B7CAC6"; ctx.fillText((narrow ? PH[i].s : PH[i].k).toUpperCase(), i * lw + lw / 2, H - 13);
}
if (flash) {
ctx.fillStyle = flash.ok ? "rgba(78,198,138,.18)" : "rgba(222,91,80,.18)";
ctx.fillRect(flash.lane * lw, 0, lw, H - 32);
}
ctx.textAlign = "center"; ctx.textBaseline = "middle";
if (running && cur) {
var c = box(lane, y, lw - 20);
ctx.fillStyle = "#EDF3F1"; ctx.fillRect(c.x, c.y, c.w, c.h);
ctx.fillStyle = "#062421"; ctx.font = "600 11px 'Geist Mono', ui-monospace, monospace";
ctx.fillText("SUCHE", c.x + c.w / 2, y + 0.5);
}
for (i = 0; i < spam.length; i++) {
var s = spam[i], b = box(s.lane, s.y, lw - 12), lines = spamLines(s.t, b.w - 8);
if (lines.length > 1) { b.y -= 6; b.h += 12; }
ctx.fillStyle = "#3a1416"; ctx.fillRect(b.x, b.y, b.w, b.h);
ctx.strokeStyle = "#de5b50"; ctx.lineWidth = 1; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
ctx.fillStyle = "#f1b3ad";
if (lines.length > 1) { ctx.fillText(lines[0], b.x + b.w / 2, s.y - 6); ctx.fillText(lines[1], b.x + b.w / 2, s.y + 7); }
else ctx.fillText(lines[0], b.x + b.w / 2, s.y + 0.5);
}
}
function land() {
var ok = lane === cur[1];
if (ok) { streak++; score += streak >= 3 ? 2 : 1; fb(streak >= 3 ? "Richtig, Serie +2" : "Richtig", true); }
else { lives--; streak = 0; fb("Gehört zu " + PH[cur[1]].k, false); }
flash = { lane: ok ? lane : cur[1], ok: ok, t: 0.45 };
hud();
if (lives <= 0) return over("„" + cur[0] + "“ gehört zu " + PH[cur[1]].k + ".");
next();
}
function loop(t) {
if (!running) return;
var dt = Math.min(0.034, (t - last) / 1000); last = t;
y += speed() * dt;
if (flash) { flash.t -= dt; if (flash.t <= 0) flash = null; }
for (var i = spam.length - 1; i >= 0; i--) {
spam[i].y += spam[i].v * dt;
if (spam[i].y >= LAND) {
var s = spam.splice(i, 1)[0];
lives--; streak = 0; fb("Durchgerutscht: " + s.t, false);
flash = { lane: s.lane, ok: false, t: 0.45 }; hud();
if (lives <= 0) return over("Spam durchgerutscht: " + s.t + ".");
}
}
if (y >= LAND) { land(); if (!running) return; }
draw();
raf = requestAnimationFrame(loop);
}
function zap(i) {
var s = spam.splice(i, 1)[0];
score += 1; fb("Entfernt: " + s.t, true); hud(); draw();
}
function zapLowest() {
if (!spam.length) return false;
var lo = 0;
for (var i = 1; i < spam.length; i++) if (spam[i].y > spam[lo].y) lo = i;
zap(lo); return true;
}
function begin() {
if (!ready) return;
score = 0; lives = 3; streak = 0; round = 0; bag = []; flash = null; spam = []; hud();
$("sc-gfb").textContent = ""; next();
$("sc-ov").hidden = true; running = true; last = performance.now(); raf = requestAnimationFrame(loop);
track("strategie_check_game_start");
}
function over(why) {
running = false; cancelAnimationFrame(raf);
if (score > best) { best = score; try { localStorage.setItem("sc_sort_best2", String(best)); } catch (e) {} }
hud(); draw();
$("sc-q").textContent = "";
$("sc-gtitle").textContent = score + (score === 1 ? " Punkt" : " Punkte");
$("sc-gtext").textContent = why + " Der Check ordnet die Suchen zu deinem Thema genauso den Phasen zu, nur mit echten Suchdaten.";
$("sc-gstart").textContent = "Noch einmal";
$("sc-ov").hidden = false;
track("strategie_check_game_over", { score: score });
}
function local(e) { var r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) }; }
function init() {
canvas = $("sc-canvas"); ctx = canvas.getContext("2d"); stage = $("sc-stage");
$("sc-gstart").addEventListener("click", begin);
canvas.addEventListener("pointerdown", function (e) {
if (!running) return;
e.preventDefault();
var p = local(e), lw = laneW();
for (var i = 0; i < spam.length; i++) {
var b = box(spam[i].lane, spam[i].y, lw - 12);
if (p.x >= b.x - 4 && p.x <= b.x + b.w + 4 && p.y >= b.y - 14 && p.y <= b.y + b.h + 14) { zap(i); return; }
}
lane = Math.max(0, Math.min(3, Math.floor(p.x / lw))); draw();
});
document.addEventListener("keydown", function (e) {
if (!running) return;
if (e.key === "ArrowLeft") { lane = Math.max(0, lane - 1); e.preventDefault(); }
else if (e.key === "ArrowRight") { lane = Math.min(3, lane + 1); e.preventDefault(); }
else if (e.key === " ") { zapLowest(); e.preventDefault(); }
else if (e.key === "ArrowDown") { y = Math.max(y, LAND - 2); e.preventDefault(); }
else if (/^[1-4]$/.test(e.key)) lane = parseInt(e.key, 10) - 1;
});
window.addEventListener("resize", function () { if (ready) size(); });
hud();
}
return {
ready: function () { if (!canvas) init(); ready = true; requestAnimationFrame(size); },
stop: function () { running = false; cancelAnimationFrame(raf); $("sc-ov").hidden = false; }
};
})();
})();
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
