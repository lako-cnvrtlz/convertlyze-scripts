/*
 * Ersparnisrechner mit drei Reitern (Analyse, Aufbau, Strategie) für die Anwendungsfall-Seiten.
 * Einbindung: Webflow-Embed mit <div id="cvz-roi-anwendungsfall"></div> und diesem Skript.
 */
(function() {
    'use strict';
    if (window._cvlyRoiAnwendungsfallInit) return;
    window._cvlyRoiAnwendungsfallInit = true;

    var ROOT_ID = 'cvz-roi-anwendungsfall';

    var CSS = [
        "    .roi-embed-wrap { max-width: 1500px; margin: 0 auto; padding: 0 30px; font-family: Geist, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }",
        "    .roi-embed-tabs { display: flex; justify-content: center; gap: 8px; margin-bottom: 20px; flex-wrap: wrap; }",
        "    .roi-embed-tab { padding: 10px 22px; border: 1px solid #35565C; background: transparent; color: #B7CAC6; font-size: 14px; font-weight: 600; cursor: pointer; font-family: inherit; }",
        "    .roi-embed-tab.active { background: #A9C9C4; border-color: #A9C9C4; color: #0B1F22; }",
        "    .roi-calculator { display: none; }",
        "    .roi-calculator.active { display: block; }",
        "    .roi-calculator .input-group { margin-bottom: 16px; background: #17343A; padding: 24px; border: 1px solid #35565C; }",
        "    .roi-calculator .input-label { display: block; font-size: 14px; font-weight: 500; color: #EDF3F1; margin-bottom: 14px; letter-spacing: 0.01em; }",
        "    .roi-calculator .input-wrapper { display: flex; align-items: center; gap: 20px; }",
        "    .roi-calculator .slider-container { flex: 1; position: relative; }",
        "    .roi-calculator .custom-slider { width: 100%; height: 4px; background: #35565C; outline: none; -webkit-appearance: none; appearance: none; border: none; cursor: pointer; display: block; margin: 0; padding: 0; }",
        "    .roi-calculator .custom-slider::-webkit-slider-thumb { -webkit-appearance: none; width: 18px; height: 18px; background: #A9C9C4; cursor: pointer; box-shadow: 0 0 0 3px rgba(169,201,196,0.2); border: 2px solid #0B1F22; }",
        "    .roi-calculator .custom-slider::-moz-range-thumb { width: 18px; height: 18px; background: #A9C9C4; cursor: pointer; border: 2px solid #0B1F22; box-shadow: 0 0 0 3px rgba(169,201,196,0.2); }",
        "    .roi-calculator .custom-slider::-moz-range-track { background: #35565C; border: none; height: 4px; }",
        "    .roi-calculator .input-value-display { font-size: 18px; font-weight: 700; color: #A9C9C4; min-width: 140px; text-align: right; white-space: nowrap; }",
        "    .roi-calculator .results { margin-top: 16px; padding: 32px; background: #17343A; border: 1px solid #35565C; }",
        "    .roi-calculator .results h3 { margin: 0 0 12px 0; font-size: 16px; color: #EDF3F1; font-weight: 600; text-align: center; }",
        "    .roi-calculator .results-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin-top: 20px; }",
        "    .roi-calculator .result-card { text-align: center; padding: 22px 16px; background: #0B1F22; border: 1px solid #35565C; }",
        "    .roi-calculator .result-label { font-size: 11px; color: #EDF3F1; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.07em; font-weight: 700; }",
        "    .roi-calculator .result-value { font-size: 32px; font-weight: 700; color: #EDF3F1; line-height: 1.2; word-break: break-word; }",
        "    .roi-calculator .result-value.highlight { color: #A9C9C4; font-size: 36px; }",
        "    .roi-calculator .result-unit { font-size: 16px; color: #EDF3F1; margin-left: 4px; white-space: nowrap; font-weight: 400; }",
        "    .roi-calculator .comparison { margin-top: 12px; padding: 20px 22px; background: #0B1F22; border: 1px solid #35565C; }",
        "    .roi-calculator .comparison-row { display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px solid #35565C; font-size: 14px; gap: 12px; }",
        "    .roi-calculator .comparison-row:last-child { border-bottom: none; font-weight: 700; font-size: 15px; padding-bottom: 0; }",
        "    .roi-calculator .comparison-label { color: #EDF3F1; flex: 1; }",
        "    .roi-calculator .comparison-value { font-weight: 600; color: #EDF3F1; white-space: nowrap; text-align: right; }",
        "    .roi-calculator .comparison-value.savings { color: #A9C9C4; }",
        "    .roi-calculator .calc-disclaimer { font-size: 12px; color: #B7CAC6; margin-top: 14px; line-height: 1.5; text-align: center; }",
        "    @media (max-width: 768px) {",
        "        .roi-embed-wrap { padding: 20px 0; }",
        "        .roi-calculator .input-group { padding: 20px; margin-bottom: 12px; }",
        "        .roi-calculator .input-label { font-size: 13px; }",
        "        .roi-calculator .input-wrapper { flex-direction: column; align-items: flex-start; }",
        "        .roi-calculator .slider-container { width: 100%; order: 2; margin-top: 12px; padding-bottom: 8px; }",
        "        .roi-calculator .input-value-display { width: 100%; min-width: unset; text-align: left; font-size: 20px; order: 1; }",
        "        .roi-calculator .results { padding: 20px 16px; margin-top: 12px; }",
        "        .roi-calculator .results h3 { font-size: 15px; }",
        "        .roi-calculator .results-grid { grid-template-columns: 1fr; gap: 10px; }",
        "        .roi-calculator .result-card { padding: 18px 14px; }",
        "        .roi-calculator .result-value { font-size: 26px; }",
        "        .roi-calculator .result-value.highlight { font-size: 30px; }",
        "        .roi-calculator .comparison { padding: 16px; }",
        "        .roi-calculator .comparison-row { font-size: 13px; flex-wrap: wrap; }",
        "        .roi-calculator .comparison-row:last-child { font-size: 14px; }",
        "        .roi-embed-tab { padding: 9px 16px; font-size: 13px; }",
        "    }",
        "    @media (max-width: 380px) {",
        "        .roi-calculator .result-value { font-size: 22px; }",
        "        .roi-calculator .result-value.highlight { font-size: 26px; }",
        "    }"
    ].join('\n');

    var HTML = [
        "<div class=\"roi-embed-wrap\">",
        "    <div class=\"roi-embed-tabs\">",
        "        <button class=\"roi-embed-tab active\" id=\"roi-tab-analyse\">Analyse</button>",
        "        <button class=\"roi-embed-tab\" id=\"roi-tab-aufbau\">Aufbau</button>",
        "        <button class=\"roi-embed-tab\" id=\"roi-tab-strategie\">Strategie</button>",
        "    </div>",
        "    <div class=\"roi-calculator active\" id=\"roi-calc-analyse\">",
        "        <div class=\"input-group\">",
        "            <label class=\"input-label\">Dein Stundensatz</label>",
        "            <div class=\"input-wrapper\">",
        "                <div class=\"input-value-display\" id=\"ana-hourly-rate-display\">80 €</div>",
        "                <div class=\"slider-container\">",
        "                    <input type=\"range\" min=\"30\" max=\"150\" value=\"80\" step=\"5\" class=\"custom-slider\" id=\"ana-hourly-rate\">",
        "                </div>",
        "            </div>",
        "        </div>",
        "        <div class=\"input-group\">",
        "            <label class=\"input-label\">Audits pro Monat</label>",
        "            <div class=\"input-wrapper\">",
        "                <div class=\"input-value-display\" id=\"ana-analyses-display\">2 Analysen</div>",
        "                <div class=\"slider-container\">",
        "                    <input type=\"range\" min=\"1\" max=\"50\" value=\"2\" step=\"1\" class=\"custom-slider\" id=\"ana-analyses\">",
        "                </div>",
        "            </div>",
        "        </div>",
        "        <div class=\"input-group\">",
        "            <label class=\"input-label\">Zeit pro manuellen Audit</label>",
        "            <div class=\"input-wrapper\">",
        "                <div class=\"input-value-display\" id=\"ana-manual-time-display\">4,0 Stunden</div>",
        "                <div class=\"slider-container\">",
        "                    <input type=\"range\" min=\"1\" max=\"10\" value=\"4\" step=\"0.5\" class=\"custom-slider\" id=\"ana-manual-time\">",
        "                </div>",
        "            </div>",
        "        </div>",
        "        <div class=\"results\">",
        "            <h3>Deine Ersparnis mit Convertlyze Analyse</h3>",
        "            <div class=\"results-grid\">",
        "                <div class=\"result-card\">",
        "                    <div class=\"result-label\">Zeitersparnis</div>",
        "                    <div class=\"result-value\"><span id=\"ana-time-saved\">7</span><span class=\"result-unit\">h/Monat</span></div>",
        "                </div>",
        "                <div class=\"result-card\">",
        "                    <div class=\"result-label\">Kostenersparnis</div>",
        "                    <div class=\"result-value highlight\"><span id=\"ana-cost-saved\">542</span><span class=\"result-unit\">€/Monat</span></div>",
        "                </div>",
        "                <div class=\"result-card\">",
        "                    <div class=\"result-label\">Ersparnis/Jahr</div>",
        "                    <div class=\"result-value\"><span id=\"ana-yearly-savings\">–</span><span class=\"result-unit\">€</span></div>",
        "                </div>",
        "            </div>",
        "            <div class=\"comparison\">",
        "                <div class=\"comparison-row\">",
        "                    <span class=\"comparison-label\">Kosten manueller Audit</span>",
        "                    <span class=\"comparison-value\"><span id=\"ana-manual-cost\">–</span> €</span>",
        "                </div>",
        "                <div class=\"comparison-row\">",
        "                    <span class=\"comparison-label\">Kosten Convertlyze (Tool + Zeit)</span>",
        "                    <span class=\"comparison-value\"><span id=\"ana-convertlyze-cost\">–</span> €</span>",
        "                </div>",
        "                <div class=\"comparison-row\">",
        "                    <span class=\"comparison-label\">Deine Ersparnis</span>",
        "                    <span class=\"comparison-value savings\"><span id=\"ana-total-savings\">–</span> €/Monat</span>",
        "                </div>",
        "            </div>",
        "            <p class=\"calc-disclaimer\">Analyse plus eigene Durchsicht des Reports (30 Min. pro Analyse) sind bereits in der Convertlyze-Zeit enthalten. Tool-Preis passt sich der Paketgröße an: 29 € je einzelner Analyse und 99 € je 5er-Paket (19,80 € pro Analyse), je nachdem, was günstiger ist.</p>",
        "        </div>",
        "    </div>",
        "    <div class=\"roi-calculator\" id=\"roi-calc-aufbau\">",
        "        <div class=\"input-group\">",
        "            <label class=\"input-label\">Dein Stundensatz</label>",
        "            <div class=\"input-wrapper\">",
        "                <div class=\"input-value-display\" id=\"auf-hourly-rate-display\">80 €</div>",
        "                <div class=\"slider-container\">",
        "                    <input type=\"range\" min=\"30\" max=\"150\" value=\"80\" step=\"5\" class=\"custom-slider\" id=\"auf-hourly-rate\">",
        "                </div>",
        "            </div>",
        "        </div>",
        "        <div class=\"input-group\">",
        "            <label class=\"input-label\">Neue Seiten pro Jahr</label>",
        "            <div class=\"input-wrapper\">",
        "                <div class=\"input-value-display\" id=\"auf-pages-display\">4 Seiten</div>",
        "                <div class=\"slider-container\">",
        "                    <input type=\"range\" min=\"1\" max=\"30\" value=\"4\" step=\"1\" class=\"custom-slider\" id=\"auf-pages\">",
        "                </div>",
        "            </div>",
        "        </div>",
        "        <div class=\"input-group\">",
        "            <label class=\"input-label\">Zeit pro Seite (eigene oder externe Stunden)</label>",
        "            <div class=\"input-wrapper\">",
        "                <div class=\"input-value-display\" id=\"auf-manual-time-display\">12,0 Stunden</div>",
        "                <div class=\"slider-container\">",
        "                    <input type=\"range\" min=\"2\" max=\"40\" value=\"12\" step=\"1\" class=\"custom-slider\" id=\"auf-manual-time\">",
        "                </div>",
        "            </div>",
        "        </div>",
        "        <div class=\"input-group\">",
        "            <label class=\"input-label\">Zeit für CMS-Übernahme pro Seite</label>",
        "            <div class=\"input-wrapper\">",
        "                <div class=\"input-value-display\" id=\"auf-cms-time-display\">1,0 Stunden</div>",
        "                <div class=\"slider-container\">",
        "                    <input type=\"range\" min=\"0\" max=\"8\" value=\"1\" step=\"0.5\" class=\"custom-slider\" id=\"auf-cms-time\">",
        "                </div>",
        "            </div>",
        "        </div>",
        "        <div class=\"results\">",
        "            <h3>Deine Ersparnis mit Convertlyze Aufbau</h3>",
        "            <div class=\"results-grid\">",
        "                <div class=\"result-card\">",
        "                    <div class=\"result-label\">Zeitersparnis</div>",
        "                    <div class=\"result-value\"><span id=\"auf-time-saved\">–</span><span class=\"result-unit\">h/Jahr</span></div>",
        "                </div>",
        "                <div class=\"result-card\">",
        "                    <div class=\"result-label\">Kostenersparnis</div>",
        "                    <div class=\"result-value highlight\"><span id=\"auf-cost-saved\">–</span><span class=\"result-unit\">€/Jahr</span></div>",
        "                </div>",
        "                <div class=\"result-card\">",
        "                    <div class=\"result-label\">Ersparnis/Seite</div>",
        "                    <div class=\"result-value\"><span id=\"auf-per-page-savings\">–</span><span class=\"result-unit\">€</span></div>",
        "                </div>",
        "            </div>",
        "            <div class=\"comparison\">",
        "                <div class=\"comparison-row\">",
        "                    <span class=\"comparison-label\">Kosten ohne Convertlyze</span>",
        "                    <span class=\"comparison-value\"><span id=\"auf-manual-cost\">–</span> €</span>",
        "                </div>",
        "                <div class=\"comparison-row\">",
        "                    <span class=\"comparison-label\">Kosten Convertlyze (Tool + Zeit + CMS)</span>",
        "                    <span class=\"comparison-value\"><span id=\"auf-convertlyze-cost\">–</span> €</span>",
        "                </div>",
        "                <div class=\"comparison-row\">",
        "                    <span class=\"comparison-label\">Deine Ersparnis</span>",
        "                    <span class=\"comparison-value savings\"><span id=\"auf-total-savings\">–</span> €/Jahr</span>",
        "                </div>",
        "            </div>",
        "            <p class=\"calc-disclaimer\">Briefing und Chat (30 Min. pro Seite) sowie die CMS-Übernahme sind bereits in der Convertlyze-Zeit enthalten. Gerechnet wird mit 69 € je einzelner Seite und 275 € je 5er-Paket (55 € pro Seite), je nachdem, was günstiger ist.</p>",
        "        </div>",
        "    </div>",
        "    <div class=\"roi-calculator\" id=\"roi-calc-strategie\">",
        "        <div class=\"input-group\">",
        "            <label class=\"input-label\">Dein Stundensatz</label>",
        "            <div class=\"input-wrapper\">",
        "                <div class=\"input-value-display\" id=\"str-hourly-rate-display\">80 €</div>",
        "                <div class=\"slider-container\">",
        "                    <input type=\"range\" min=\"20\" max=\"200\" value=\"80\" step=\"5\" class=\"custom-slider\" id=\"str-hourly-rate\">",
        "                </div>",
        "            </div>",
        "        </div>",
        "        <div class=\"input-group\">",
        "            <label class=\"input-label\">Content-Strategien pro Jahr</label>",
        "            <div class=\"input-wrapper\">",
        "                <div class=\"input-value-display\" id=\"str-sessions-display\">4 Strategien</div>",
        "                <div class=\"slider-container\">",
        "                    <input type=\"range\" min=\"1\" max=\"12\" value=\"4\" step=\"1\" class=\"custom-slider\" id=\"str-sessions\">",
        "                </div>",
        "            </div>",
        "        </div>",
        "        <div class=\"input-group\">",
        "            <label class=\"input-label\">Agentur-Honorar pro Content-Strategie</label>",
        "            <div class=\"input-wrapper\">",
        "                <div class=\"input-value-display\" id=\"str-honorar-display\">3.500 €</div>",
        "                <div class=\"slider-container\">",
        "                    <input type=\"range\" min=\"1000\" max=\"10000\" value=\"3500\" step=\"250\" class=\"custom-slider\" id=\"str-honorar\">",
        "                </div>",
        "            </div>",
        "        </div>",
        "        <div class=\"input-group\">",
        "            <label class=\"input-label\">Deine Zeit für Briefing, Abstimmung und Review pro Agentur-Projekt</label>",
        "            <div class=\"input-wrapper\">",
        "                <div class=\"input-value-display\" id=\"str-manual-time-display\">15,0 Stunden</div>",
        "                <div class=\"slider-container\">",
        "                    <input type=\"range\" min=\"2\" max=\"40\" value=\"15\" step=\"1\" class=\"custom-slider\" id=\"str-manual-time\">",
        "                </div>",
        "            </div>",
        "        </div>",
        "        <div class=\"results\">",
        "            <h3>Deine Ersparnis mit der Convertlyze Content-Strategie</h3>",
        "            <div class=\"results-grid\">",
        "                <div class=\"result-card\">",
        "                    <div class=\"result-label\">Zeitersparnis</div>",
        "                    <div class=\"result-value\"><span id=\"str-time-saved\">–</span><span class=\"result-unit\">h/Jahr</span></div>",
        "                </div>",
        "                <div class=\"result-card\">",
        "                    <div class=\"result-label\">Kostenersparnis</div>",
        "                    <div class=\"result-value highlight\"><span id=\"str-cost-saved\">–</span><span class=\"result-unit\">€/Jahr</span></div>",
        "                </div>",
        "                <div class=\"result-card\">",
        "                    <div class=\"result-label\">Ersparnis/Strategie</div>",
        "                    <div class=\"result-value\"><span id=\"str-per-session-savings\">–</span><span class=\"result-unit\">€</span></div>",
        "                </div>",
        "            </div>",
        "            <div class=\"comparison\">",
        "                <div class=\"comparison-row\">",
        "                    <span class=\"comparison-label\">Kosten mit Agentur (Honorar + eigene Zeit)</span>",
        "                    <span class=\"comparison-value\"><span id=\"str-manual-cost\">–</span> €</span>",
        "                </div>",
        "                <div class=\"comparison-row\">",
        "                    <span class=\"comparison-label\">Kosten Convertlyze (Sessions + eigene Zeit)</span>",
        "                    <span class=\"comparison-value\"><span id=\"str-convertlyze-cost\">–</span> €</span>",
        "                </div>",
        "                <div class=\"comparison-row\">",
        "                    <span class=\"comparison-label\">Deine Ersparnis</span>",
        "                    <span class=\"comparison-value savings\"><span id=\"str-total-savings\">–</span> €/Jahr</span>",
        "                </div>",
        "            </div>",
        "            <p class=\"calc-disclaimer\">Formular ausfüllen und Report im Chat gegenprüfen (30 Minuten pro Content-Strategie) sind bereits in der Convertlyze-Zeit enthalten. Gerechnet wird mit 99 € je einzelner Strategie und 395 € je 5er-Paket (79 € pro Strategie), je nachdem, was günstiger ist.</p>",
        "        </div>",
        "    </div>",
        "</div>"
    ].join('\n');

    var TABS = ['analyse', 'aufbau', 'strategie'];

    function fmt(n) { return new Intl.NumberFormat('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n); }
    function fmtDec(n) { return new Intl.NumberFormat('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n); }

    function schalteTab(tab) {
        TABS.forEach(function(t) {
            document.getElementById('roi-tab-' + t).classList.toggle('active', t === tab);
            document.getElementById('roi-calc-' + t).classList.toggle('active', t === tab);
        });
    }

    // Einzelpreis oder 5er-Paket, je nachdem, was günstiger ist.
    function paketKosten(menge, einzel, fuenfer) {
        return Math.floor(menge / 5) * fuenfer + Math.min((menge % 5) * einzel, fuenfer);
    }

    function init() {
        var root = document.getElementById(ROOT_ID);
        if (!root) return;
        var style = document.createElement('style');
        style.textContent = CSS;
        document.head.appendChild(style);
        root.innerHTML = HTML;
        TABS.forEach(function(t) {
            document.getElementById('roi-tab-' + t).addEventListener('click', function() { schalteTab(t); });
        });
        initAnalyseCalc();
        initAufbauCalc();
        initStrategieCalc();
    }

    // ---- ANALYSE (gestaffelt) ----
    function initAnalyseCalc() {
        function analyseKosten(menge) {
            return paketKosten(menge, 29, 99);
        }
        const CONVERTLYZE_TIME_HOURS = 0.5;

        const hourlyRateSlider = document.getElementById('ana-hourly-rate');
        const analysesSlider   = document.getElementById('ana-analyses');
        const manualTimeSlider = document.getElementById('ana-manual-time');
        const hourlyRateDisplay  = document.getElementById('ana-hourly-rate-display');
        const analysesDisplay    = document.getElementById('ana-analyses-display');
        const manualTimeDisplay  = document.getElementById('ana-manual-time-display');
        const timeSavedEl        = document.getElementById('ana-time-saved');
        const costSavedEl        = document.getElementById('ana-cost-saved');
        const yearlySavingsEl    = document.getElementById('ana-yearly-savings');
        const manualCostEl       = document.getElementById('ana-manual-cost');
        const convertlyzeCostEl  = document.getElementById('ana-convertlyze-cost');
        const totalSavingsEl     = document.getElementById('ana-total-savings');
        if (!hourlyRateSlider || !analysesSlider || !manualTimeSlider) return;

        function calculate() {
            const hourlyRate = parseFloat(hourlyRateSlider.value);
            const analyses   = parseFloat(analysesSlider.value);
            const manualTime = parseFloat(manualTimeSlider.value);
            hourlyRateDisplay.textContent = fmt(hourlyRate) + ' €';
            analysesDisplay.textContent   = fmt(analyses) + (analyses === 1 ? ' Analyse' : ' Analysen');
            manualTimeDisplay.textContent = fmtDec(manualTime) + ' Stunden';

            

            const manualCost           = analyses * manualTime * hourlyRate;
            const convertlyzeToolCost  = analyseKosten(analyses);
            const convertlyzeTimeCost  = analyses * CONVERTLYZE_TIME_HOURS * hourlyRate;
            const convertlyzeTotalCost = convertlyzeToolCost + convertlyzeTimeCost;
            const costSavings          = manualCost - convertlyzeTotalCost;
            const timeSavings          = analyses * (manualTime - CONVERTLYZE_TIME_HOURS);
            const yearlySavings        = costSavings * 12;

            timeSavedEl.textContent       = fmt(timeSavings);
            costSavedEl.textContent       = fmt(costSavings);
            yearlySavingsEl.textContent   = fmt(yearlySavings);
            manualCostEl.textContent      = fmt(manualCost);
            convertlyzeCostEl.textContent = fmt(convertlyzeTotalCost);
            totalSavingsEl.textContent    = fmt(costSavings);
        }
        hourlyRateSlider.addEventListener('input', calculate);
        analysesSlider.addEventListener('input', calculate);
        manualTimeSlider.addEventListener('input', calculate);
        calculate();
    }

    // ---- AUFBAU ----
    function initAufbauCalc() {
        function seitenKosten(menge) {
            return paketKosten(menge, 69, 275);
        }
        const CONVERTLYZE_TIME_HOURS = 0.5; // Briefing + Chat, bestätigt

        const hourlyRateSlider = document.getElementById('auf-hourly-rate');
        const pagesSlider      = document.getElementById('auf-pages');
        const manualTimeSlider = document.getElementById('auf-manual-time');
        const cmsTimeSlider    = document.getElementById('auf-cms-time');
        const hourlyRateDisplay  = document.getElementById('auf-hourly-rate-display');
        const pagesDisplay       = document.getElementById('auf-pages-display');
        const manualTimeDisplay  = document.getElementById('auf-manual-time-display');
        const cmsTimeDisplay     = document.getElementById('auf-cms-time-display');
        const timeSavedEl        = document.getElementById('auf-time-saved');
        const costSavedEl        = document.getElementById('auf-cost-saved');
        const perPageSavingsEl   = document.getElementById('auf-per-page-savings');
        const manualCostEl       = document.getElementById('auf-manual-cost');
        const convertlyzeCostEl  = document.getElementById('auf-convertlyze-cost');
        const totalSavingsEl     = document.getElementById('auf-total-savings');
        if (!hourlyRateSlider || !pagesSlider || !manualTimeSlider || !cmsTimeSlider) return;

        function calculate() {
            const hourlyRate = parseFloat(hourlyRateSlider.value);
            const pages      = parseFloat(pagesSlider.value);
            const manualTime = parseFloat(manualTimeSlider.value);
            const cmsTime    = parseFloat(cmsTimeSlider.value);
            hourlyRateDisplay.textContent = fmt(hourlyRate) + ' €';
            pagesDisplay.textContent      = fmt(pages) + (pages === 1 ? ' Seite' : ' Seiten');
            manualTimeDisplay.textContent = fmtDec(manualTime) + ' Stunden';
            cmsTimeDisplay.textContent    = fmtDec(cmsTime) + ' Stunden';

            

            const manualCost           = pages * manualTime * hourlyRate;
            const convertlyzeToolCost  = seitenKosten(pages);
            const convertlyzeTimeCost  = pages * CONVERTLYZE_TIME_HOURS * hourlyRate;
            const convertlyzeCmsCost   = pages * cmsTime * hourlyRate;
            const convertlyzeTotalCost = convertlyzeToolCost + convertlyzeTimeCost + convertlyzeCmsCost;
            const costSavings          = manualCost - convertlyzeTotalCost;
            const timeSavings          = pages * (manualTime - CONVERTLYZE_TIME_HOURS - cmsTime);

            timeSavedEl.textContent       = fmt(timeSavings);
            costSavedEl.textContent       = fmt(costSavings);
            perPageSavingsEl.textContent  = fmt(pages > 0 ? costSavings / pages : 0);
            manualCostEl.textContent      = fmt(manualCost);
            convertlyzeCostEl.textContent = fmt(convertlyzeTotalCost);
            totalSavingsEl.textContent    = fmt(costSavings);
        }
        hourlyRateSlider.addEventListener('input', calculate);
        pagesSlider.addEventListener('input', calculate);
        manualTimeSlider.addEventListener('input', calculate);
        cmsTimeSlider.addEventListener('input', calculate);
        calculate();
    }

    // ---- STRATEGIE ----
    function initStrategieCalc() {
        function strategieKosten(menge) {
            return paketKosten(menge, 99, 395);
        }
        const CONVERTLYZE_TIME_HOURS = 0.5; // Formular ausfüllen + Report im Chat gegenprüfen, bestätigt

        const hourlyRateSlider = document.getElementById('str-hourly-rate');
        const sessionsSlider   = document.getElementById('str-sessions');
        const honorarSlider    = document.getElementById('str-honorar');
        const manualTimeSlider = document.getElementById('str-manual-time');
        const hourlyRateDisplay  = document.getElementById('str-hourly-rate-display');
        const sessionsDisplay    = document.getElementById('str-sessions-display');
        const honorarDisplay     = document.getElementById('str-honorar-display');
        const manualTimeDisplay  = document.getElementById('str-manual-time-display');
        const timeSavedEl        = document.getElementById('str-time-saved');
        const costSavedEl        = document.getElementById('str-cost-saved');
        const perSessionSavingsEl = document.getElementById('str-per-session-savings');
        const manualCostEl       = document.getElementById('str-manual-cost');
        const convertlyzeCostEl  = document.getElementById('str-convertlyze-cost');
        const totalSavingsEl     = document.getElementById('str-total-savings');
        if (!hourlyRateSlider || !sessionsSlider || !honorarSlider || !manualTimeSlider) return;

        function calculate() {
            const hourlyRate = parseFloat(hourlyRateSlider.value);
            const sessions   = parseFloat(sessionsSlider.value);
            const honorar    = parseFloat(honorarSlider.value);
            const manualTime = parseFloat(manualTimeSlider.value);
            hourlyRateDisplay.textContent = fmt(hourlyRate) + ' €';
            sessionsDisplay.textContent   = fmt(sessions) + (sessions === 1 ? ' Strategie' : ' Strategien');
            honorarDisplay.textContent    = fmt(honorar) + ' €';
            manualTimeDisplay.textContent = fmtDec(manualTime) + ' Stunden';

            

            const manualCost           = sessions * (honorar + manualTime * hourlyRate);
            const convertlyzeToolCost  = strategieKosten(sessions);
            const convertlyzeTimeCost  = sessions * CONVERTLYZE_TIME_HOURS * hourlyRate;
            const convertlyzeTotalCost = convertlyzeToolCost + convertlyzeTimeCost;
            const costSavings          = manualCost - convertlyzeTotalCost;
            const timeSavings          = sessions * (manualTime - CONVERTLYZE_TIME_HOURS);

            timeSavedEl.textContent        = fmt(timeSavings);
            costSavedEl.textContent        = fmt(Math.max(0, costSavings));
            perSessionSavingsEl.textContent = fmt(sessions > 0 ? Math.max(0, costSavings) / sessions : 0);
            manualCostEl.textContent       = fmt(manualCost);
            convertlyzeCostEl.textContent  = fmt(convertlyzeTotalCost);
            totalSavingsEl.textContent     = fmt(Math.max(0, costSavings));
        }
        hourlyRateSlider.addEventListener('input', calculate);
        sessionsSlider.addEventListener('input', calculate);
        honorarSlider.addEventListener('input', calculate);
        manualTimeSlider.addEventListener('input', calculate);
        calculate();
    }
    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
