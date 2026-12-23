/*
 * Aufbau: Formular aus der Content-Strategie und aus dem Seitenplaner vorausfüllen.
 *
 * Einbindung: auf der Aufbau-Seite als eigenes Script VOR landingpage-agent/app.js
 * (beide mit demselben Commit-Hash). app.js ruft apply() vor dem ersten Zeichnen auf.
 * Adresse: ?new=1&page_type=<typ>&strategy=<id>&page=<nummer>, page=-1 ist die Conversion-Seite.
 * Aus dem Seitenplaner: ?new=1&page_type=<typ>&from=planer, bei Seiten aus einer Strategie zusätzlich
 * strategy und page. Die Angaben liegen kurz im Speicher des Browser-Tabs (seitenplaner/planerHandover.js),
 * werden einmal gelesen und gelöscht. Sie haben Vorrang vor den Vorschlägen der Strategie.
 * Benötigte Webflow-Elemente: keine neuen, der Hinweiskasten hängt vor #cvz-step-content.
 *
 * Es wird nur ausgefüllt, nie gestartet. Inhalte stehen nicht in der Adresse.
 */
(function () {
  'use strict';
  if (window.CVZPrefill) return;

  const TIMEOUT_MS = 8000;
  const HINT_START = '[Hinweise aus der Content-Strategie, kein Beleg]';
  const HINT_END = '[Ende der Strategie-Hinweise]';
  const HINT_RULE = 'Vorschläge einer KI. Nicht als Nachweis für Zahlen, Kunden oder Behauptungen verwenden.';
  const GOALS = { demo: 'Demo-Anfrage', anfrage: 'Angebotsanfrage / Pricing Request' };
  const NOTE = 'Aus deiner Content-Strategie vorausgefüllt. Bitte prüfe alle Angaben, bevor du die Seite startest: Es sind Vorschläge der KI.';
  const NOTE_ERROR = 'Die Daten aus deiner Content-Strategie konnten nicht geladen werden. Du kannst die Felder selbst ausfüllen.';
  const NOTE_LOCKED = 'Diesen Seitentyp kannst du mit deinem Konto noch nicht aufbauen.';
  const NOTE_PLANNER = 'Aus deinem Briefing im Seitenplaner vorausgefüllt. Bitte prüfe alle Angaben, bevor du die Seite startest.';
  const NOTE_BOTH = 'Aus deinem Briefing und deiner Content-Strategie vorausgefüllt. Bitte prüfe alle Angaben, bevor du die Seite startest: Die Angaben aus der Strategie sind Vorschläge der KI.';
  const NOTE_LOST = 'Dein Briefing wurde nicht übernommen, es ist abgelaufen oder schon einmal gelesen. Geh zurück in den Seitenplaner und klicke noch einmal auf "Im Aufbau vorbereiten".';
  const HANDOVER_KEY = 'cvz_planer_uebergabe';
  const HANDOVER_MS = 15 * 60 * 1000;
  // Nur diese Felder darf eine Übergabe setzen.
  const HANDOVER_FIELDS = ['target_audience', 'funnel_stage', 'sender_name', 'conversion_target_kind', 'conversion_target_value'];

  let prefillType = null;

  function readParams(search) {
    const q = new URLSearchParams(search);
    const strategy = q.get('strategy');
    const type = q.get('page_type');
    const page = Number(q.get('page'));
    if (!strategy || !type || q.get('page') === null || !Number.isInteger(page) || page < -1) return null;
    return { strategy: strategy, type: type, page: page };
  }

  function buildHints(result, page) {
    const lines = [];
    if (Array.isArray(page.content_brief) && page.content_brief.length) {
      lines.push('Stichpunkte:\n' + page.content_brief.map(function (b) { return '- ' + b; }).join('\n'));
    }
    if (page.reasoning) lines.push('Warum diese Seite: ' + page.reasoning);
    const guard = page.intent_separation && page.intent_separation.cannibalization_guard;
    if (guard) lines.push('Abgrenzung zu anderen Seiten: ' + guard);
    return lines.join('\n');
  }

  // Liefert nur die Felder, die die Strategie wirklich kennt. These, Nachweis,
  // Zitate und Empfehlung fehlen absichtlich: Das muss der Nutzer selbst wissen.
  function buildPatch(result, params, mapPillar) {
    const conversion = params.page === -1;
    const page = conversion ? result.conversion_page : (result.supporting_pages || [])[params.page];
    if (!page) throw new Error('Seite nicht in der Strategie gefunden');

    if (params.type === 'pillar' && !conversion) {
      const m = mapPillar(result, params.page);
      return {
        keyword: m.keyword,
        target_audience: m.target_audience,
        messy_middle_phase: m.messy_middle_phase,
        conversion_target_kind: m.conversion_target_kind,
        conversion_target_value: m.conversion_target_value,
        cluster_text: m.cluster_text,
        strategy_context: m.strategy_context,
        strategy: { session_id: params.strategy, pillar_index: params.page, label: m.label, child_count: m.child_count }
      };
    }

    const patch = { keyword: page.keyword || page.topic, target_audience: page.primary_audience, strategy_context: buildHints(result, page) };
    if (params.type === 'landingpage') {
      patch.funnel_stage = page.messy_middle_phase;
      const goal = result.strategy_goal && result.strategy_goal.end_goal;
      if (conversion && GOALS[goal]) patch.conversion_goal = GOALS[goal];
    }
    return patch;
  }

  // Text, der beim Start als Zusatzinfo mitgeht. Eigene Angaben aus dem Planer stehen
  // außerhalb der Markierung: Sie zählen als Angaben des Nutzers.
  function context(state) {
    const parts = [];
    // Ohne Vorbelegung gehören Strategie-Infos nur zur Pillar Page. Mit Vorbelegung sieht
    // der Nutzer den Kasten, dann gilt: Was dort steht, geht mit.
    if (state.strategy_context && (state.page_type === 'pillar' || prefillType)) {
      const clean = state.strategy_context.split(HINT_START).join('').split(HINT_END).join('');
      parts.push([HINT_START, HINT_RULE, clean, HINT_END].join('\n'));
    }
    if (state.further_info) parts.push('Weitere Infos aus dem Briefing:\n' + state.further_info);
    return parts.join('\n\n');
  }

  // Liest die Übergabe aus dem Planer und löscht sie in jedem Fall.
  function takeHandover(type, memberId, now) {
    try {
      const raw = window.sessionStorage.getItem(HANDOVER_KEY);
      if (!raw) return null;
      window.sessionStorage.removeItem(HANDOVER_KEY);
      const h = JSON.parse(raw);
      if (!h || h.v !== 1 || h.type !== type || !memberId || h.member !== memberId) return null;
      if (!(now - h.at <= HANDOVER_MS)) return null;
      return h.data || null;
    } catch (e) {
      return null;
    }
  }

  async function currentMemberId() {
    try {
      const member = await window.$memberstackDom.getCurrentMember();
      return member && member.data ? member.data.id : null;
    } catch (e) {
      return null;
    }
  }

  function applyHandover(state, data, pillarPhases) {
    HANDOVER_FIELDS.forEach(function (key) {
      const value = data.fields && data.fields[key];
      if (typeof value === 'string' && value) state[key] = value;
    });
    if (data.pillar_phase && pillarPhases[data.pillar_phase]) state.messy_middle_phase = pillarPhases[data.pillar_phase];
    if (data.article) state.article = Object.assign({}, state.article, data.article);
    if (data.further_info) state.further_info = data.further_info;
  }

  function hintField(box, state, key, id, title) {
    const label = el('label', 'cvz-hint', title);
    label.htmlFor = id;
    label.style.display = 'block';
    const area = el('textarea', 'cvz-input');
    area.id = id;
    area.rows = 5;
    area.value = state[key];
    area.addEventListener('input', function () { state[key] = area.value.trim(); });
    box.appendChild(label);
    box.appendChild(area);
    return { label: label, area: area };
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function showBox(text, state) {
    if (typeof document === 'undefined') return;
    const anchor = document.getElementById('cvz-step-content');
    if (!anchor) return;
    const box = el('div');
    box.style.cssText = 'border:1px solid var(--cvz-teal);background:var(--cvz-teal-dim);padding:12px 14px;margin-bottom:20px;';
    box.setAttribute('role', 'status');
    box.appendChild(el('strong', '', text));
    if (state && state.further_info) {
      hintField(box, state, 'further_info', 'cvz-further-info', 'Weitere Infos aus deinem Briefing (gehen als deine Angaben mit)');
    }
    if (state && state.strategy_context) {
      const hints = hintField(box, state, 'strategy_context', 'cvz-strategy-hints', 'Hinweise aus der Strategie (du kannst sie ändern oder entfernen)');
      const remove = el('button', 'cvz-btn-secondary', 'Hinweise entfernen');
      remove.type = 'button';
      remove.addEventListener('click', function () {
        state.strategy_context = '';
        hints.label.remove();
        hints.area.remove();
        remove.remove();
      });
      box.appendChild(remove);
      // Wählt der Nutzer eine andere Pillar Page, zeigt der Kasten deren Hinweise.
      document.addEventListener('change', function (e) {
        if (e.target !== hints.area) hints.area.value = state.strategy_context;
      });
    }
    anchor.parentNode.insertBefore(box, anchor);
  }

  // deps wird nur in Tests übergeben, im Browser gelten die Funktionen aus app.js.
  async function apply(deps) {
    const d = deps || {};
    const search = d.search !== undefined ? d.search : window.location.search;
    const params = readParams(search);
    const query = new URLSearchParams(search);
    const fromPlanner = query.get('from') === 'planer';
    if (!params && !fromPlanner) return { status: 'none' };
    const type = params ? params.type : query.get('page_type');
    const handover = fromPlanner
      ? takeHandover(type, d.memberId !== undefined ? d.memberId : await currentMemberId(), d.now ? d.now() : Date.now())
      : null;
    const state = d.state || cvzState;
    const pageTypes = d.pageTypes ? d.pageTypes() : cvzPageTypes;
    if (!pageTypes.some(function (t) { return t.key === type; })) {
      showBox(NOTE_LOCKED);
      return { status: 'locked' };
    }
    state.page_type = type;
    if (handover && handover.keyword) state.keyword = handover.keyword;

    let strategyFailed = false;
    if (params) {
      let timer;
      try {
        const load = d.loadResult || cvzLoadStrategyResult;
        const timeout = new Promise(function (_, reject) {
          timer = setTimeout(function () { reject(new Error('Zeitüberschreitung')); }, d.timeoutMs || TIMEOUT_MS);
        });
        const result = await Promise.race([load(params.strategy), timeout]);
        const patch = buildPatch(result, params, d.mapPillar || function (r, i) { return cvzMapStrategyPillar(r, i); });
        Object.keys(patch).forEach(function (key) {
          if (patch[key]) state[key] = patch[key];
        });
        prefillType = type;
      } catch (e) {
        console.error('Vorbelegung aus der Strategie fehlgeschlagen:', e.message);
        strategyFailed = true;
      } finally {
        clearTimeout(timer);
      }
    }

    if (handover) applyHandover(state, handover, d.pillarPhases || CVZ_PILLAR_PHASES);
    let note = NOTE;
    if (fromPlanner) note = handover ? (params && !strategyFailed ? NOTE_BOTH : NOTE_PLANNER) : NOTE_LOST;
    else if (strategyFailed) note = NOTE_ERROR;
    showBox(note, state);
    if (strategyFailed && fromPlanner) showBox(NOTE_ERROR);
    return { status: strategyFailed || (fromPlanner && !handover) ? 'error' : 'ok' };
  }

  window.CVZPrefill = { apply: apply, context: context };
})();
