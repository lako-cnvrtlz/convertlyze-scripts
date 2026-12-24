/**
 * Convertlyze - Seite zu einer Maßnahme (KI-Sichtbarkeits-Tracker)
 * https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/action-page.js
 *
 * Zweck: Zeigt bei einer Maßnahme, ob eine vorhandene Seite optimiert oder eine neue angelegt werden soll. Gibt es die Seite
 * schon, trägt das Team ihre URL ein.
 *
 * Einbinden (Webflow, vor </body>, VOR dem Tracker-Skript journeyagentapp.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/action-page.js"></script>
 *
 * Benötigte Webflow-Elemente: keine. Der Tracker ruft CvzActionPage.append beim Aufklappen einer Maßnahme auf.
 * Fehlt dieses Skript, zeigt der Tracker die Maßnahme ohne diesen Bereich.
 *
 * render(opts) gibt ein Element zurück oder null, wenn die Maßnahme keine eigene Seite betrifft.
 *   opts.ref: Schlüssel der Maßnahme
 *   opts.item: { page_action: 'staerken' | 'neu', page_path, page_hint } aus dem Plan
 *   opts.domain: eigene Domain, für Links zu Pfaden
 *   opts.pageUrl: vom Team hinterlegte Adresse oder null
 *   opts.editable: false zeigt nur an
 *   opts.drafts: Objekt des Trackers. Es hält angefangene Eingaben, damit sie ein Neuzeichnen überstehen
 *   opts.save(url): speichert (leer entfernt) und liefert { page_url }. Ob die Adresse erlaubt ist, prüft der Server
 *   opts.onSaved(url): meldet den neuen Stand an den Tracker
 */
(function () {
  'use strict';
  if (window._cvzActionPageInit) return;
  window._cvzActionPageInit = true;

  var STYLE_ID = 'cvz-action-page-styles';
  var TEXT = {
    improve: 'Vorhandene Seite optimieren',
    create: 'Neu anlegen oder, falls vorhanden, optimieren',
    hint: 'Diese Seite könnte schon passen:',
    take: 'Übernehmen',
    add: 'Seite gibt es schon? URL hinzufügen',
    change: 'Andere Seite wählen',
    remove: 'Entfernen',
    own: 'Von euch hinterlegt',
    note: 'Der Text stammt noch aus dem Plan und kann eine andere Seite nennen. Der nächste Plan berücksichtigt eure Seite.',
    label: 'URL oder Pfad der Seite',
    placeholder: 'z. B. /preise',
    save: 'Speichern',
    saving: 'Speichert ...',
    cancel: 'Abbrechen',
    failed: 'Die Seite konnte nicht gespeichert werden. Bitte versucht es noch einmal.',
  };

  // Nur Variablen des Trackers (#cvz-visibility-app), keine neuen Farben und keine runden Ecken.
  var CSS = [
    '.cvz-ap { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; min-width: 0; padding: 10px 12px; font-size: 13px; line-height: 1.5; color: var(--cvz-text); border: 1px solid var(--cvz-border); }',
    '.cvz-ap-label { margin: 0; font-weight: 700; }',
    '.cvz-ap-line { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; min-width: 0; max-width: 100%; margin: 0; }',
    '.cvz-ap-link { color: var(--cvz-teal); overflow-wrap: anywhere; }',
    '.cvz-ap-own { padding: 1px 6px; font-size: 11px; color: var(--cvz-text-muted); border: 1px solid var(--cvz-border); }',
    '.cvz-ap-note { margin: 0; font-size: 12px; color: var(--cvz-text-muted); }',
    '.cvz-ap-btn { min-height: 32px; padding: 5px 10px; font: inherit; font-size: 12px; font-weight: 600; color: var(--cvz-teal); background: transparent; border: 1px solid var(--cvz-border); cursor: pointer; }',
    '.cvz-ap-btn:hover, .cvz-ap-btn:focus-visible { border-color: var(--cvz-teal); outline: none; }',
    '.cvz-ap-btn:disabled { opacity: .6; cursor: default; }',
    '.cvz-ap-form { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; width: 100%; margin: 0; }',
    '.cvz-ap-form label { flex: 1 0 100%; font-size: 12px; color: var(--cvz-text-muted); }',
    '.cvz-ap-form input { flex: 1 1 220px; min-width: 0; min-height: 34px; box-sizing: border-box; padding: 5px 8px; font: inherit; font-size: 13px; color: var(--cvz-text); background: var(--cvz-navy); border: 1px solid var(--cvz-border); }',
    '.cvz-ap-form input:focus-visible { border-color: var(--cvz-teal); outline: none; }',
    '.cvz-ap-error { flex: 1 0 100%; margin: 0; font-weight: 600; }',
    '@media (max-width: 600px) { .cvz-ap-btn { min-height: 40px; } .cvz-ap-form input { flex-basis: 100%; min-height: 40px; font-size: 16px; } }',
  ].join('\n');

  var uid = 0;

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function el(tag, className, text) {
    var e = document.createElement(tag);
    if (className) e.className = className;
    if (text) e.textContent = text;
    return e;
  }

  function button(text, onClick) {
    var b = el('button', 'cvz-ap-btn', text);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }

  function bareHost(host) {
    return String(host || '').toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '');
  }

  // Pfad ("/preise"), Subdomain ("blog.beispiel.de/x") oder volle Adresse als { href, label }. Andere Protokolle ergeben null.
  function toPage(value, domain) {
    var text = String(value || '').trim();
    if (!text) return null;
    var isUrl = /^https?:\/\//i.test(text);
    if (!isUrl && /^[a-z][a-z0-9+.-]*:/i.test(text)) return null;
    if (isUrl) {
      var rest = text.replace(/^https?:\/\//i, '');
      var host = bareHost(rest);
      var path = rest.replace(/^[^/]*/, '') || '/';
      return { href: text, label: host === bareHost(domain) ? path : host + path };
    }
    return { href: 'https://' + (text.charAt(0) === '/' ? bareHost(domain) : '') + text, label: text };
  }

  function samePage(a, b) {
    function norm(p) { return p.label.toLowerCase().replace(/\/+$/, ''); }
    return !!a && !!b && norm(a) === norm(b);
  }

  function pageLink(page) {
    var a = el('a', 'cvz-ap-link', page.label);
    a.href = page.href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
  }

  function render(opts) {
    var item = opts.item || {};
    if (item.page_action !== 'staerken' && item.page_action !== 'neu') return null;
    injectStyles();
    var id = 'cvz-ap-url-' + (++uid);
    var root = el('div', 'cvz-ap');
    var teamUrl = opts.pageUrl || null;
    var draft = opts.drafts[opts.ref];

    async function save(value) {
      draft = opts.drafts[opts.ref] = { value: value, saving: true, error: '' };
      draw();
      try {
        var resp = await opts.save(value);
        teamUrl = (resp && resp.page_url) || null;
        draft = null;
        delete opts.drafts[opts.ref];
        opts.onSaved(teamUrl);
      } catch (e) {
        console.error('[CVZ Visibility] Seite zur Maßnahme konnte nicht gespeichert werden:', e);
        // Meldungen des Servers sind für Nutzer geschrieben. Bei Netz- oder Serverfehlern steht der allgemeine Satz da.
        var known = e && e.message && !(e.status === 0 || e.status >= 500);
        draft.saving = false;
        draft.error = known ? e.message : TEXT.failed;
      }
      draw();
      var next = root.querySelector('input') || root.querySelector('button');
      if (next) next.focus();
    }

    function openForm() {
      draft = opts.drafts[opts.ref] = { value: '', saving: false, error: '' };
      draw();
      root.querySelector('input').focus();
    }

    function buildForm() {
      var form = el('form', 'cvz-ap-form');
      form.noValidate = true;
      var label = el('label', '', TEXT.label);
      label.htmlFor = id;
      var input = el('input');
      input.id = id;
      input.type = 'text';
      input.inputMode = 'url';
      input.autocomplete = 'off';
      input.maxLength = 500;
      input.placeholder = TEXT.placeholder;
      input.value = draft.value;
      input.disabled = draft.saving;
      input.addEventListener('input', function () { draft.value = input.value; });
      var ok = el('button', 'cvz-ap-btn', draft.saving ? TEXT.saving : TEXT.save);
      ok.type = 'submit';
      ok.disabled = draft.saving;
      var cancel = button(TEXT.cancel, function () {
        draft = null;
        delete opts.drafts[opts.ref];
        draw();
        root.querySelector('[data-cvz-ap-open]').focus();
      });
      cancel.disabled = draft.saving;
      [label, input, ok, cancel].forEach(function (n) { form.appendChild(n); });
      if (draft.error) {
        var err = el('p', 'cvz-ap-error', draft.error);
        err.id = id + '-error';
        err.setAttribute('role', 'alert');
        input.setAttribute('aria-invalid', 'true');
        input.setAttribute('aria-describedby', err.id);
        form.appendChild(err);
      }
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var value = input.value.trim();
        if (!value) { input.focus(); return; }
        if (!draft.saving) save(value);
      });
      return form;
    }

    function draw() {
      root.textContent = '';
      var planPage = item.page_action === 'staerken' ? toPage(item.page_path, opts.domain) : null;
      var teamPage = toPage(teamUrl, opts.domain);
      var page = teamPage || planPage;
      root.appendChild(el('p', 'cvz-ap-label', page || item.page_action === 'staerken' ? TEXT.improve : TEXT.create));
      if (page) {
        var line = el('div', 'cvz-ap-line');
        line.appendChild(pageLink(page));
        if (teamPage) line.appendChild(el('span', 'cvz-ap-own', TEXT.own));
        root.appendChild(line);
        if (teamPage && !samePage(teamPage, planPage)) root.appendChild(el('p', 'cvz-ap-note', TEXT.note));
      }
      var hint = page ? null : toPage(item.page_hint, opts.domain);
      if (hint) {
        var hintLine = el('div', 'cvz-ap-line');
        hintLine.appendChild(el('span', '', TEXT.hint));
        hintLine.appendChild(pageLink(hint));
        if (opts.editable && !draft) hintLine.appendChild(button(TEXT.take, function () { save(hint.label); }));
        root.appendChild(hintLine);
      }
      if (!opts.editable) return;
      if (draft) { root.appendChild(buildForm()); return; }
      var actions = el('div', 'cvz-ap-line');
      var open = button(page ? TEXT.change : TEXT.add, openForm);
      open.setAttribute('data-cvz-ap-open', '');
      actions.appendChild(open);
      if (teamPage) actions.appendChild(button(TEXT.remove, function () { save(''); }));
      root.appendChild(actions);
    }

    // Klicks im Bereich dürfen die Zeile der Maßnahme nicht zuklappen.
    root.addEventListener('click', function (e) { e.stopPropagation(); });
    draw();
    return root;
  }

  // Angefangene Eingaben je Thema und Maßnahme, damit sie ein Neuzeichnen des Trackers überstehen.
  var drafts = {};

  /**
   * Anbindung an den Tracker: hängt den Bereich an parent an, wenn die Maßnahme eine eigene Seite betrifft.
   *   ctx: { topicId, ref, index, item, domain, activity (Antwort von /action-items/activity), readOnly, apiFetch }
   * Bei abgeschlossenen Maßnahmen (readOnly) erscheint nur eine hinterlegte Seite.
   */
  function append(parent, ctx) {
    var act = ctx.activity || {};
    var pageUrl = (act.pages || {})[ctx.ref] || null;
    if (ctx.readOnly && !pageUrl) return;
    var box = render({
      ref: ctx.topicId + '|' + ctx.ref, item: ctx.item, domain: ctx.domain, pageUrl: pageUrl, drafts: drafts,
      // Ohne pages_available fehlt die Funktion auf dem Server, dann bleibt es bei Label und Link.
      editable: !ctx.readOnly && !!act.pages_available && !!ctx.item.item_key,
      save: function (url) {
        return ctx.apiFetch('/topics/' + ctx.topicId + '/action-items/page', { method: 'POST', body: { item_ref: ctx.ref, item_index: ctx.index, page_url: url } });
      },
      onSaved: function (url) {
        act.pages = act.pages || {};
        if (url) act.pages[ctx.ref] = url; else delete act.pages[ctx.ref];
      },
    });
    if (box) parent.appendChild(box);
  }

  window.CvzActionPage = { render: render, append: append };
})();
