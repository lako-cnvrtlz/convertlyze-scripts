/*
 * Seitenplaner: mehrere Unternehmen
 *
 * Zweck: Unternehmen anlegen und löschen, die Auswahl von Domain und Thema zeigen
 * (wie im Customer Journey Tracker) und die Auswahl im Browser merken. Die Auswahl
 * gehört nicht zum Stand, damit sich Teammitglieder nicht gegenseitig umschalten.
 * Alle Texte werden als Text gesetzt, nie als Markup.
 * Einbindung: nach planerCore.js, planerBriefing.js und planerStore.js, vor planerUi.js.
 * Benötigte Webflow-Elemente: keine.
 * Ergebnis: window.CVZ_PLANNER_COMPANIES
 */
(function () {
  'use strict';
  if (window._cvlyPlannerCompaniesInit) return;
  var C = window.CVZ_PLANNER_CORE;
  var B = window.CVZ_PLANNER_BRIEFING;
  if (!C || !B || !B.el) return;
  window._cvlyPlannerCompaniesInit = true;

  var el = B.el;
  var VIEW_PREFIX = 'cvz_planner_view_v1_';
  var NEW_VALUE = '__neu';

  function trimmed(v) { return typeof v === 'string' ? v.trim() : ''; }

  function find(stand, id) {
    for (var i = 0; i < stand.unternehmen.length; i++) if (stand.unternehmen[i].id === id) return stand.unternehmen[i];
    return null;
  }

  function topicsOf(stand, id) {
    return stand.topics.filter(function (t) { return t.unternehmen_id === id; });
  }

  function addCompany(stand, input) {
    var domain = trimmed(input && input.domain);
    if (!domain) return { ok: false, grund: 'domain' };
    var company = { id: C.uid('u'), name: trimmed(input && input.name), domain: domain };
    stand.unternehmen.push(company);
    if (C.byteLength(JSON.stringify(stand)) > C.LIMITS.standBytes) { stand.unternehmen.pop(); return { ok: false, grund: 'limit_groesse' }; }
    return { ok: true, company: company };
  }

  function companyImpact(stand, id) {
    var r = { topics: 0, seiten: 0, links: 0 };
    topicsOf(stand, id).forEach(function (t) { r.topics++; r.seiten += t.seiten.length; r.links += t.links.length; });
    return r;
  }

  /* Löscht das Unternehmen mit seinen Topics. Es bleibt immer mindestens ein (leeres) Unternehmen. */
  function deleteCompany(stand, id) {
    var company = find(stand, id);
    if (!company) return { ok: false, grund: 'unternehmen' };
    stand.topics = stand.topics.filter(function (t) { return t.unternehmen_id !== id; });
    stand.unternehmen.splice(stand.unternehmen.indexOf(company), 1);
    if (!stand.unternehmen.length) stand.unternehmen.push(C.newStand().unternehmen[0]);
    return { ok: true };
  }

  function label(company) { return company.domain || company.name || 'Ohne Domain'; }

  function loadView(storage, memberId) {
    var view = { unternehmen: '', topic: '' };
    try {
      var data = JSON.parse(storage.getItem(VIEW_PREFIX + memberId));
      if (data) { view.unternehmen = trimmed(data.unternehmen); view.topic = trimmed(data.topic); }
    } catch (e) { /* ohne gemerkte Auswahl wird das erste Unternehmen gezeigt */ }
    return view;
  }

  function saveView(storage, memberId, view) {
    try { storage.setItem(VIEW_PREFIX + memberId, JSON.stringify(view)); } catch (e) { /* nur Merkhilfe */ }
  }

  function removeView(storage, memberId) {
    try { storage.removeItem(VIEW_PREFIX + memberId); } catch (e) { /* nur Merkhilfe */ }
  }

  /* Eine Zeile mit zwei Auswahlfeldern: links die Domain, rechts das Thema. */
  function picker(ctx) {
    var domain = el('select', { 'data-role': 'pick-company', 'aria-label': 'Domain wählen' },
      ctx.stand.unternehmen.map(function (c) { return el('option', { value: c.id, text: label(c) }); })
        .concat([el('option', { value: NEW_VALUE, text: '+ Neue Domain' })]));
    domain.value = ctx.adding ? NEW_VALUE : ctx.view.unternehmen;
    domain.addEventListener('change', function () {
      if (domain.value === NEW_VALUE) ctx.onNew(); else ctx.onCompany(domain.value);
    });

    var topics = topicsOf(ctx.stand, ctx.view.unternehmen);
    var topic = el('select', { 'data-role': 'pick-topic', 'aria-label': 'Thema wählen' },
      [el('option', { value: '', text: topics.length ? 'Alle Themen' : 'Noch keine Themen' })]
        .concat(topics.map(function (t) { return el('option', { value: t.id, text: t.name }); })));
    topic.value = ctx.view.topic;
    topic.disabled = topics.length === 0;
    topic.addEventListener('change', function () { ctx.onTopic(topic.value); });

    return el('div', { class: 'cvz-pl-picker', 'data-role': 'picker' }, [domain, topic]);
  }

  function newForm(ctx) {
    var domain = el('input', { type: 'text', id: 'cvz-pl-new-domain', 'data-role': 'new-company-domain', placeholder: 'z.B. kunde.de' });
    var name = el('input', { type: 'text', id: 'cvz-pl-new-name', 'data-role': 'new-company-name' });
    return el('div', { class: 'cvz-pl-box', 'data-role': 'new-company' }, [
      el('h3', { text: 'Neue Domain' }),
      el('div', {}, [el('label', { for: 'cvz-pl-new-domain', text: 'Domain' }), domain]),
      el('div', {}, [el('label', { for: 'cvz-pl-new-name', text: 'Name des Unternehmens (optional)' }), name]),
      ctx.error ? el('p', { 'data-role': 'company-error', role: 'alert', class: 'cvz-pl-error', text: ctx.error }) : null,
      ctx.button('Domain anlegen', 'company-save', function () { ctx.onSave({ domain: domain.value, name: name.value }); }, { primary: true }),
      ctx.button('Abbrechen', 'company-cancel', function () { ctx.onCancel(); })
    ]);
  }

  /* Hält die Auswahl und zeichnet die Teile der Oberfläche, die zum Unternehmen gehören. */
  function controller(env) {
    var view = loadView(env.storage, env.memberId);
    var adding = false, error = '', managing = false;

    /* Die gemerkte Auswahl kann auf Gelöschtes zeigen, dann gilt das erste Unternehmen und "Alle Themen". */
    function active() {
      var stand = env.stand();
      var c = find(stand, view.unternehmen) || stand.unternehmen[0];
      view.unternehmen = c.id;
      if (view.topic && !topicsOf(stand, c.id).some(function (t) { return t.id === view.topic; })) view.topic = '';
      return c;
    }

    function topics() {
      var company = active();
      return topicsOf(env.stand(), company.id).filter(function (t) { return !view.topic || t.id === view.topic; });
    }

    function choose(companyId, topicId) {
      view = { unternehmen: companyId, topic: topicId };
      adding = false; error = ''; managing = false;
      env.ui.selected = null; env.ui.confirm = null; env.ui.linkForm = null; env.ui.topicForm = false;
      saveView(env.storage, env.memberId, view);
      env.render();
    }

    /* Ist gerade ein einzelnes Thema gewählt, wechselt die Auswahl zum neuen, sonst wäre es nicht zu sehen. */
    function showNew(topicId) {
      if (view.topic) { view.topic = topicId; saveView(env.storage, env.memberId, view); }
    }

    function showAll() { view.topic = ''; saveView(env.storage, env.memberId, view); }

    function bar() {
      active();
      var ctx = {
        stand: env.stand(), view: view, adding: adding, error: error, button: env.button,
        onCompany: function (id) { choose(id, ''); },
        onTopic: function (id) { choose(view.unternehmen, id); },
        onNew: function () {
          adding = true; error = '';
          env.render();
          env.root.querySelector('[data-role="new-company-domain"]').focus();
        },
        onCancel: function () { adding = false; error = ''; env.render(); },
        onSave: function (input) {
          var r = addCompany(env.stand(), input);
          if (!r.ok) {
            error = r.grund === 'domain' ? 'Bitte gib die Domain an.' : 'Der Stand ist größer als 1 MB. Das ist die Grenze.';
            env.render();
            return;
          }
          env.persist();
          choose(r.company.id, '');
        }
      };
      return el('div', {}, [picker(ctx), adding ? newForm(ctx) : null]);
    }

    /* Alles, was die ganze Domain oder alle Domains betrifft, liegt zugeklappt hinter diesem Knopf. */
    function toggle() {
      var b = env.button('Domain verwalten', 'toggle-manage', function () {
        managing = !managing;
        env.render();
        env.root.querySelector('[data-action="toggle-manage"]').focus();
      });
      b.setAttribute('aria-expanded', managing ? 'true' : 'false');
      return b;
    }

    /* Name und Domain ändern, dazu die übergebenen Elemente (Sicherung) und das Löschen. */
    function box(extra) {
      var company = active();
      var name = el('input', { type: 'text', id: 'cvz-pl-company-name', 'data-role': 'company-name' });
      var domain = el('input', { type: 'text', id: 'cvz-pl-company-domain', 'data-role': 'company-domain' });
      name.value = company.name;
      domain.value = company.domain;
      /* Die Beschriftung im Auswahlfeld läuft mit, ohne neu zu zeichnen, damit der Cursor bleibt. */
      function changed() {
        var option = env.root.querySelector('[data-role="pick-company"] option[value="' + company.id + '"]');
        if (option) option.textContent = label(company);
        env.persist();
      }
      name.addEventListener('input', function () { company.name = name.value; changed(); });
      domain.addEventListener('input', function () { company.domain = domain.value; changed(); });
      var panel = el('div', { 'data-role': 'manage' }, [el('div', { class: 'cvz-pl-box' }, [
        el('h3', { text: 'Domain verwalten' }),
        env.field('Name des Unternehmens', 'cvz-pl-company-name', name),
        env.field('Domain', 'cvz-pl-company-domain', domain)
      ].concat(extra || [], [env.button('Unternehmen löschen', 'delete-company', askDelete)]))]);
      panel.hidden = !managing;
      return panel;
    }

    function askDelete() {
      var stand = env.stand();
      var company = active();
      var i = companyImpact(stand, company.id);
      env.ask('Das Unternehmen "' + (company.name || company.domain || 'ohne Namen') + '" mit allen Topics löschen? Es verschwinden ' + env.plural(i.topics, 'Topic', 'Topics') + ', ' + env.plural(i.seiten, 'Seite', 'Seiten') + ' und ' + env.plural(i.links, 'Link', 'Links') + '.', function () {
        var last = stand.unternehmen.length === 1;
        deleteCompany(stand, company.id);
        view = { unternehmen: '', topic: '' };
        if (last) removeView(env.storage, env.memberId); else saveView(env.storage, env.memberId, view);
        /* Die Sicherung im alten Format enthält nur das erste Unternehmen. */
        if (!last && company.id === C.newStand().unternehmen[0].id) window.CVZ_PLANNER_STORE.clearBackup(env.storage, env.memberId);
        env.onDeleted(last);
      });
    }

    return { active: active, show: choose, topics: topics, showNew: showNew, showAll: showAll, bar: bar, toggle: toggle, box: box };
  }

  window.CVZ_PLANNER_COMPANIES = {
    find: find, topicsOf: topicsOf, label: label,
    addCompany: addCompany, deleteCompany: deleteCompany, companyImpact: companyImpact,
    controller: controller
  };
})();
