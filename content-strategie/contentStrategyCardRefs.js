(function () {
  'use strict';
  if (window.CVZ_CS_CARDREFS) return; // Init-Guard: Skript nur einmal laden
  // Einbindung: im Embed der Content-Strategie nach dem Hauptskript (contentStrategyAgent.app.js). Benötigt keine eigenen Webflow-Elemente.
  // Verweise auf die Seitenkarte. Alles zu einer Seite steht in ihrer Karte. Blöcke daneben (Kannibalisierung, "Zu tun", "Seiten ohne
  // eingehenden Link") zeigen nur eine Zeile mit Sprung zur Karte. Das Hauptskript ruft window.CVZ_CS_CARDREFS auf und übergibt el (Baustein
  // für Elemente) und open (öffnet die Karte, ref -1 ist die Conversion-Seite). Texte gehen nur als Textknoten in die Seite, nie als HTML.
  // Fehlt dieses Skript, bleibt der Text ohne Sprung stehen, es fällt nichts aus. Rechnet nichts nach, liest nur die Berichtsdaten.

  // Welche Karte gehört zum Seitenthema? -1 Conversion-Seite, 0..n unterstützende Seite, null wenn keine passt.
  function refForTopic(result, topic) {
    if (!result || !topic) return null;
    var want = String(topic).trim().toLowerCase();
    var conv = result.conversion_page;
    if (conv && String(conv.topic || '').trim().toLowerCase() === want) return -1;
    var pages = result.supporting_pages || [];
    for (var i = 0; i < pages.length; i++) {
      if (pages[i] && String(pages[i].topic || '').trim().toLowerCase() === want) return i;
    }
    return null;
  }

  // Gibt es zu ref eine Karte im Bericht?
  function hasCard(result, ref) {
    if (typeof ref !== 'number' || !result) return false;
    return ref === -1 ? !!result.conversion_page : !!(result.supporting_pages && result.supporting_pages[ref]);
  }

  // Sprunglink "→ Name". Ohne Karte oder ohne open nur Text, damit nichts ins Leere zeigt.
  function link(el, label, ref, open, result) {
    if (typeof open !== 'function' || !hasCard(result, ref)) return document.createTextNode(label);
    var a = el('a', { href: '#', class: 'cvz-cs-roadmap-link' }, ['→ ' + label]);
    a.addEventListener('click', function (e) { e.preventDefault(); open(ref); });
    return a;
  }

  // Eine Zeile: Text, danach der Sprung zur Karte.
  function line(el, text, label, ref, open, result, cls) {
    var p = el('p', { class: cls || 'cvz-cs-funnel-todo-meta' }, [text ? text + ' ' : '']);
    p.appendChild(link(el, label || 'Zur Karte', ref, open, result));
    return p;
  }

  window.CVZ_CS_CARDREFS = { refForTopic: refForTopic, hasCard: hasCard, link: link, line: line };
})();
