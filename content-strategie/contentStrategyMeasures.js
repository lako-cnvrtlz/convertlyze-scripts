(function () {
  'use strict';
  if (window.CVZ_CS_MEASURES) return; // Init-Guard: Skript nur einmal laden
  // Einbindung: im Embed der Content-Strategie nach dem Hauptskript (contentStrategyAgent.app.js). Benötigt keine eigenen Webflow-Elemente.
  // Der Abschnitt "Maßnahmen" aus dem Content-Plan (SPEC-033). Der Server leitet die Liste beim Laden aus dem Plan ab (result.measures_plan):
  // Gruppe (Zuerst, Später, Ohne feste Seite oder je Kaufphase), Reihenfolge, Seitenname und Marke kommen fertig vom Server. Dieses Skript
  // rechnet nichts nach und zeigt nur an. Das Hauptskript ruft window.CVZ_CS_MEASURES.build(ctx) am Anfang von renderRoadmapSection auf.
  // Gibt build null zurück (alter Bericht ohne measures_plan oder dieses Skript fehlt), zeigt das Hauptskript die bisherige Ansicht.
  // Die Klassen der bisherigen Maßnahmen-Ansicht bleiben, damit Aussehen und Barrierefreiheit gleich sind. Texte gehen nur als Textknoten in die Seite.

  var current = null; // Plan und Wurzel des zuletzt gebauten Abschnitts, die Karten lesen daraus ihre Zeile
  var observer = null;

  // Zeile "Maßnahmen: n" an der Seitenkarte (SPEC-033 AK-6). n kommt vom Server (per_page), der Sprung führt zur ersten Maßnahme der Seite.
  function jumpTo(box, ref) {
    var item = box.querySelector('.cvz-cs-roadmap-item[data-ref="' + ref + '"]');
    if (!item) return;
    var node = item.parentNode;
    while (node && node !== box) { if (node.tagName === 'DETAILS') node.open = true; node = node.parentNode; }
    if (typeof item.scrollIntoView === 'function') item.scrollIntoView({ behavior: 'smooth', block: 'center' });
    item.classList.add('cvz-cs-flash'); // vorhandene Markierung des Hauptskripts
    setTimeout(function () { item.classList.remove('cvz-cs-flash'); }, 1600);
  }
  function decorate(card, ref) {
    if (!current || card.getAttribute('data-cvz-ms') === '1') return;
    var n = current.plan.per_page && current.plan.per_page[String(ref)];
    if (!n) return;
    card.setAttribute('data-cvz-ms', '1');
    var a = current.el('a', { href: '#', class: 'cvz-cs-measures-line' }, ['Maßnahmen: ' + n + ' (zur ersten Maßnahme)']);
    a.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); jumpTo(current.box, ref); });
    var host = card.querySelector('.cvz-cs-page-acc-body') || card;
    host.insertBefore(current.el('p', { class: 'cvz-cs-measures-line-wrap' }, [a]), host.firstChild);
  }
  function scan() {
    if (!current) return;
    var cards = document.querySelectorAll('details.cvz-cs-page-acc[data-ref], .cvz-cs-conversion-card');
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      decorate(c, c.classList.contains('cvz-cs-conversion-card') ? -1 : Number(c.getAttribute('data-ref')));
    }
  }
  function watch() {
    if (observer || typeof MutationObserver !== 'function') return;
    observer = new MutationObserver(scan);
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function build(ctx) {
    var plan = ctx && ctx.result && ctx.result.measures_plan;
    if (!plan || !Array.isArray(plan.groups)) { current = null; return null; }
    var el = ctx.el;
    var box = el('div', { class: 'cvz-cs-roadmap' });
    var groups = plan.groups.filter(function (g) { return g && g.items && g.items.length > 0; });
    if (groups.length === 0) {
      box.appendChild(el('p', { class: 'cvz-cs-hint' }, ['Keine weiteren Maßnahmen. Die Reihenfolge der Seiten steht im Content-Plan.']));
      return box;
    }
    groups.forEach(function (group, gi) {
      var fold = el('details', { class: 'cvz-cs-roadmap-group cvz-cs-fold cvz-cs-roadmap-fold', 'data-group': group.key });
      if (gi === 0) fold.open = true;
      fold.appendChild(el('summary', {}, [
        el('span', { class: 'cvz-cs-badge' }, [group.label]),
        el('span', { class: 'cvz-cs-roadmap-count' }, ['(' + group.items.length + ')']),
      ]));
      if (group.intro) fold.appendChild(el('p', { class: 'cvz-cs-hint' }, [group.intro]));
      var list = el('ul', { class: 'cvz-cs-roadmap-list' });
      group.items.forEach(function (item) {
        var reason = ctx.renderProse ? ctx.renderProse(item.begruendung, 'cvz-cs-roadmap-item-reason') : el('p', { class: 'cvz-cs-roadmap-item-reason' }, [item.begruendung]);
        var li = el('li', { class: 'cvz-cs-roadmap-item', 'data-ref': item.ref === null ? '' : String(item.ref) }, [
          el('p', { class: 'cvz-cs-roadmap-item-title' }, [item.titel]),
          reason,
        ]);
        if (item.ref !== null && item.ref !== undefined && item.page_topic) {
          var color = item.phase && ctx.phaseColors ? ctx.phaseColors[item.phase] : null;
          if (color) li.style.borderLeft = '3px solid ' + color;
          var links = el('p', { class: 'cvz-cs-roadmap-pages' }, ['Im Content-Plan: ']);
          var a = el('a', { href: '#', class: 'cvz-cs-roadmap-link' }, ['→ ' + item.page_topic + (item.ref === -1 ? ' (Conversion-Seite)' : '')]);
          a.addEventListener('click', function (e) { e.preventDefault(); if (ctx.openPageCard) ctx.openPageCard(item.ref); });
          links.appendChild(a);
          if (item.phase_label) links.appendChild(document.createTextNode(' · Phase ' + item.phase_label));
          if (item.marke === 'bestehende_seite') links.appendChild(el('span', { class: 'cvz-cs-badge' }, ['Bestehende Seite']));
          li.appendChild(links);
        }
        list.appendChild(li);
      });
      fold.appendChild(list);
      box.appendChild(fold);
    });
    current = { plan: plan, box: box, el: el };
    watch();
    scan();
    return box;
  }

  window.CVZ_CS_MEASURES = { build: build };
})();
