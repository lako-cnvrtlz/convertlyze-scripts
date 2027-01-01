/* Pixel-Ecken: Karten, Buttons, Labels und Felder bekommen gestufte Ecken.
 * Einbindung: Website, Fußbereich, als registriertes Skript. Benötigte Webflow-Elemente: keine.
 * Läuft vorerst nur auf der Testadresse (webflow.io).
 */
(function () {
  'use strict';
  if (window._cvzPixelInit) return;
  window._cvzPixelInit = true;
  if (!/\.webflow\.io$/.test(window.location.hostname)) return;

  var KARTEN = [
    '.analysefunktion-card-paragraph-quelle',
    '.authorbox',
    '.beispielanalyse-cta-card',
    '.blogpost-card',
    '.blogpost-card-info-autorenbox',
    '.box-benachrichtigungen-einstellungen',
    '.box-einstellungen-benachrichtigungen',
    '.box-einstellungen-benachrichtigungen-hidden',
    '.box-zahlungsmethoden',
    '.box-zahlungsmethoden-gross',
    '.card-2',
    '.card-3',
    '.card-analysefunktion-headline',
    '.card-preise-landingpage',
    '.card-preise-landingpage-2',
    '.card_base',
    '.card_sessions',
    '.card_text_knowledge_hub',
    '.card_vergleich',
    '.citation-box',
    '.cnvz-dk-mcard',
    '.cvab-card',
    '.cvab-card-1',
    '.cvab-interp-card',
    '.cvab-mini-card',
    '.cvab-ui-card',
    '.cvcs-card',
    '.cvcs-card-1',
    '.cvcs-card-1-2',
    '.cvcs-interp-card',
    '.cvcs-mini-card',
    '.cvcta-b-pcard',
    '.cvcta-r-panel',
    '.cvcta-t-panel',
    '.cvf-ab-timebox',
    '.cvf-kt-card',
    '.cvf-panel',
    '.cvf-roi-box',
    '.cvfag-dcard',
    '.cvfag-hero-panel',
    '.cvfag-pcard',
    '.cvfag-plan',
    '.cvfag-resell-box',
    '.cvfag-roi-box',
    '.cvfag-roi-stat',
    '.cvfag-scard',
    '.cvfag-stat-callout',
    '.cvfag-wl-card',
    '.cvfpr-card',
    '.cvmf-card',
    '.cvmk-adjacent-card',
    '.cvmk-blog-authorbox',
    '.cvmk-cluster-card',
    '.cvmk-final-box',
    '.cvmk-hero-panel',
    '.cvmk-hero-tile',
    '.cvmk-hubcard',
    '.cvmk-lp-demo-card',
    '.cvmk-lp-video-card',
    '.cvmk-note-card',
    '.cvmk-pcard',
    '.cvmk-pcard-answer',
    '.cvmk-plan',
    '.cvmk-rep-card',
    '.cvmk-rescard',
    '.cvmk-roi-box',
    '.cvmk-scard',
    '.cvmk-stat-callout',
    '.cvtp-card',
    '.cvv-bf-card',
    '.cvv-r-panel',
    '.cvv-r-scard',
    '.cvv-s-card',
    '.cvv-t-pcard-1',
    '.cvv-t-pcard-2',
    '.cvv-t-pcard-3',
    '.cvv-t-pcard-4',
    '.cvz-agency-card',
    '.daten-card-paragraph',
    '.datenschutz-card',
    '.docs_end-tile',
    '.docs_intro-tile',
    '.empty-state',
    '.founder-zitat-box',
    '.founder-zitat-box-landingpage-2',
    '.free-plan-block',
    '.h3-2.box-analyse-zahlen',
    '.h3-2.headline-autorenbox',
    '.hauptprobleme_box',
    '.individual-plan-block',
    '.interpretation-wichtig-box',
    '.ki-agent-card-beispiel-output-box',
    '.ki-agent-card-beispiel-output-box-white',
    '.ki-agent-card-beispiel-output-white',
    '.kontakt-card',
    '.kontakt-card-faq',
    '.kontakt-side-card',
    '.kontaktformular-box',
    '.kontaktformular-box-rechts',
    '.kp-card',
    '.nachricht-erhalten-box',
    '.pay-per-use-card',
    '.preise-card-homepage',
    '.probleme-card-copy',
    '.probleme-card_below',
    '.result-card',
    '.roadmap-card',
    '.stat_card',
    '.stat_icon',
    '.stats-card',
    '.zahlen-cards-lp',
    '.zielgruppe-card'
  ].join(',');
  var KLEIN = [
    '._w-input-1-parent._w-input-1',
    '.analyseformular-button',
    '.ankerlink-button-hidden',
    '.blogpost-card-eyebrow',
    '.btn',
    '.btn-2',
    '.btn-einladung-annehmen',
    '.btn-outline-1',
    '.btn-primary-1',
    '.button',
    '.button-bg',
    '.button-einstellungen-infos',
    '.button-upgrade',
    '.cnvz-dk-badge',
    '.cnvz-dk-cta',
    '.cvab-cta',
    '.cvab-pv-cta',
    '.cvab-ui-badge',
    '.cvab-ui-btn',
    '.cvab-ui-btn-ghost',
    '.cvab-ui-chip',
    '.cvab-ui-chip-on',
    '.cvab-ui-input',
    '.cvab-ui-input-on',
    '.cvab-ui-mockbtn',
    '.cvck-chip',
    '.cvck-chip-amber-full',
    '.cvck-chip-blue-full',
    '.cvck-chip-green-full',
    '.cvck-chip-grey-full',
    '.cvck-chip-red-full',
    '.cvcs-cta',
    '.cvcta-b-btn',
    '.cvcta-b-btn2',
    '.cvcta-b-input',
    '.cvcta-btn-ghost',
    '.cvcta-btn-primary',
    '.cvcta-c-pillar',
    '.cvf-badge',
    '.cvfag-btn',
    '.cvfag-final-cta',
    '.cvfag-hp-chip',
    '.cvfag-hp-wire-cta',
    '.cvfag-plan-badge',
    '.cvfag-wl-tag',
    '.cvfcta',
    '.cvfcta-btn',
    '.cvfh-btn-p',
    '.cvfh-btn-s',
    '.cvfpr-badge',
    '.cvfpr-btn',
    '.cvfpr-btn-pro',
    '.cvfpr-cta-btn',
    '.cvgl-field',
    '.cvh-btn',
    '.cvh-tag',
    '.cvmk-btn',
    '.cvmk-chip',
    '.cvmk-hp-chip',
    '.cvmk-hp-wire-cta',
    '.cvmk-pillar-card',
    '.cvmk-plan-badge',
    '.cvmk-vp-chip',
    '.cvsv-btn',
    '.cvsv-field',
    '.cvsv-nav-btn',
    '.cvtp-btn',
    '.cvv-a-field',
    '.cvv-a-pbtn',
    '.cvv-bf-chip',
    '.cvv-lp-navbtn',
    '.cvv-pdf-chip',
    '.cvv-s-btn',
    '.cvv-s-select',
    '.cvx-chip',
    '.cvz-build-tag',
    '.cvz-pg-btn',
    '.eyebrow',
    '.eyebrow-card-blog',
    '.eyebrow-card-knowledge-hub',
    '.eyebrow-feedback',
    '.eyebrow-invite',
    '.eyebrow-ohne-hintergrund-left',
    '.eyebrow-willkommen',
    '.field',
    '.form_button',
    '.form_button-invite',
    '.form_button-login',
    '.kategorie-eyebrow',
    '.kc-btn-ghost',
    '.kcb-badge',
    '.kcb-btn',
    '.ki-agent-button',
    '.kontakt-button',
    '.kontakt-button-outline',
    '.kontakt-button._w-button',
    '.kontakt-input',
    '.kontakt-input._w-input',
    '.kontakt-input._w-input-1',
    '.kontakt-input._w-select',
    '.kontakt-textarea',
    '.kontakt-textarea._w-input',
    '.kontaktformular-button',
    '.kp-chip',
    '.kp-chip-me',
    '.lp-nav-cta',
    '.ms-button-2',
    '.msn-btn-g',
    '.msn-btn-p',
    '.msn-pill',
    '.nav-bar-button-copy',
    '.secondary-cta',
    '.tag',
    '.w-button',
    '.w-input',
    '.w-select'
  ].join(',');

  var LINIE = '#35565C';

  /* Diese Elemente behalten ihre Form: eigene Ecken, Menü, Cookie-Banner, Tabellen und Grafiken. */
  var NIE = '.cvck,#CybotCookiebotDialog,[data-pix-aus]';
  var AUSNAHMEN = NIE + ',.w-nav,nav,svg,table,pre,.w-dropdown-list';
  /* Hinter dem Login liegen Aufklappmenüs und Dialoge in den Karten, die das Beschneiden abschneiden würde.
     Dort gelten nur die Listen oben. */
  var NUR_LISTEN = /^\/(member|analyse)(\/|$)/.test(window.location.pathname);

  function stufen(a, b) {
    var r = function (n) { return 'calc(100% - ' + n + 'px)'; };
    var p = [[0, b], [a, b], [a, a], [b, a], [b, 0]];
    var x = function (q) { return q + 'px'; };
    return 'polygon(' + [].concat(
      p.map(function (q) { return x(q[0]) + ' ' + x(q[1]); }),
      p.slice().reverse().map(function (q) { return r(q[0]) + ' ' + x(q[1]); }),
      p.map(function (q) { return r(q[0]) + ' ' + r(q[1]); }),
      p.slice().reverse().map(function (q) { return x(q[0]) + ' ' + r(q[1]); })
    ).join(',') + ')';
  }

  /* Rahmenlinie, die den Stufen folgt. Der normale Rahmen würde an den beschnittenen Ecken enden. */
  var rahmenCache = {};
  function rahmen(a, b, w, farbe, flaeche) {
    var key = [a, b, w, farbe, flaeche].join('|');
    if (rahmenCache[key]) return rahmenCache[key];
    var ecke = b + w, S = ecke * 3;
    function pfad(d) {
      var p = a ? [[d, b + d], [a + d, b + d], [a + d, a + d], [b + d, a + d], [b + d, d]] : [[d, b + d], [b + d, b + d], [b + d, d]];
      var um = p.slice().reverse();
      var alle = [].concat(
        p,
        um.map(function (q) { return [S - q[0], q[1]]; }),
        p.map(function (q) { return [S - q[0], S - q[1]]; }),
        um.map(function (q) { return [q[0], S - q[1]]; })
      );
      return 'M' + alle.map(function (q) { return q.join(' '); }).join('L') + 'Z';
    }
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + S + '" height="' + S + '">' + (flaeche ? '<path fill="' + flaeche + '" d="' + pfad(0) + '"/>' : '') + '<path fill="' + farbe + '" fill-rule="evenodd" d="' + pfad(0) + pfad(w) + '"/></svg>';
    return (rahmenCache[key] = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '") ' + ecke + (flaeche ? ' fill' : '') + ' / ' + ecke + 'px / 0 stretch');
  }

  var css = '[data-pix="gross"]{clip-path:' + stufen(4, 12) + ';border-radius:0!important}' +
    '[data-pix="klein"]{clip-path:polygon(0 3px,3px 3px,3px 0,calc(100% - 3px) 0,calc(100% - 3px) 3px,100% 3px,100% calc(100% - 3px),calc(100% - 3px) calc(100% - 3px),calc(100% - 3px) 100%,3px 100%,3px calc(100% - 3px),0 calc(100% - 3px));border-radius:0!important}' +
    '[data-pix-oben]::after{content:"";position:absolute;inset:0;border:1px solid transparent;border-image:var(--pix-rahmen);pointer-events:none;z-index:1}' +
    '[data-pix]:focus-visible,[data-pix="klein"]:focus{clip-path:none;border-image:none!important}';
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  function sichtbar(farbe) {
    return !/^(transparent|rgba\(.*, 0\))$/.test(farbe);
  }
  function gefuellt(s) {
    return s.backgroundImage !== 'none' || sichtbar(s.backgroundColor);
  }
  /* Breite des Rahmens, wenn er rundum gleich ist, sonst 0 (zum Beispiel bei einer Farbkante links) */
  function rundum(s) {
    var w = parseFloat(s.borderTopWidth);
    if (!w || s.borderTopStyle !== 'solid' || !sichtbar(s.borderTopColor)) return 0;
    return ['Right', 'Bottom', 'Left'].every(function (k) {
      return s['border' + k + 'Width'] === s.borderTopWidth && s['border' + k + 'Style'] === 'solid' && s['border' + k + 'Color'] === s.borderTopColor;
    }) ? w : 0;
  }

  /* Beschneiden würde alles abschneiden, was über den Rand ragt (Hinweise, Marken). Solche Elemente bleiben wie sie sind. */
  function ragtHeraus(el) {
    if (el.querySelector('.w-dropdown,[role="tooltip"],[class*="tooltip"],[class*="-tip"]')) return true;
    if (getComputedStyle(el).overflow === 'hidden') return false;
    var a = el.getBoundingClientRect();
    return Array.prototype.some.call(el.querySelectorAll('*'), function (k) {
      var b = k.getBoundingClientRect();
      if (!b.width || !b.height) return false;
      if (b.top >= a.top - 2 && b.left >= a.left - 2 && b.right <= a.right + 2 && b.bottom <= a.bottom + 2) return false;
      return getComputedStyle(k).position === 'absolute';
    });
  }

  /* Stößt das Element an ein Nachbarfeld, gehört es zu einer Gruppe. Dann bekommt nur die Gruppe die Ecken. */
  function hatAnschluss(el, a) {
    if (/^(A|BUTTON)$/.test(el.tagName) && a.height < 64) return false;
    return [el.previousElementSibling, el.nextElementSibling].some(function (n) {
      if (!n || /^(STYLE|SCRIPT|LINK)$/.test(n.tagName)) return false;
      var b = n.getBoundingClientRect();
      if (!b.width || !b.height || getComputedStyle(n).position === 'absolute') return false;
      var s = getComputedStyle(n);
      if (!gefuellt(s) && !rundum(s)) return false;
      var dx = Math.max(a.left - b.right, b.left - a.right), dy = Math.max(a.top - b.bottom, b.top - a.bottom);
      return Math.max(dx, dy) < 2.5;
    });
  }

  /* Erkennt Kästen, die in keiner Liste stehen: ein Rahmen rundum oder eine eigene Fläche. */
  function istKasten(el, s) {
    var a = el.getBoundingClientRect();
    if (a.width < 32 || a.height < 20) return false;
    if (a.width >= document.documentElement.clientWidth - 2) return false;
    if (el.tagName === 'INPUT' && /^(checkbox|radio|range|hidden|file|color)$/.test(el.type)) return false;
    if (/^(IMG|VIDEO|CANVAS|PROGRESS|IFRAME|HR|TD|TH|TR)$/.test(el.tagName)) return false;
    if (s.position === 'fixed' || s.display === 'inline') return false;
    /* Kreise (Porträt, Anzeige, Abspielknopf) bleiben rund, längliche Marken nicht. */
    if ((/%/.test(s.borderTopLeftRadius) || parseFloat(s.borderTopLeftRadius) >= a.height / 2 - 1) && a.width < a.height * 1.4) return false;
    var r = rundum(s);
    if (!r) {
      if (!gefuellt(s) || s.backgroundImage !== 'none') return false;
      var p = el.parentElement;
      while (p && !gefuellt(getComputedStyle(p))) p = p.parentElement;
      if (p && getComputedStyle(p).backgroundColor === s.backgroundColor) return false;
      if (!el.childElementCount && !el.textContent.trim()) return false;
    }
    return !hatAnschluss(el, a);
  }

  function zeichne(el) {
    var s = getComputedStyle(el), w = rundum(s);
    if (!w || w > 3) { el.style.borderImage = ''; el._pixRahmen = ''; return; }
    var f = el._pixFlaeche, farbe = s.borderTopColor;
    var gross = (el.getAttribute('data-pix') || el.getAttribute('data-pix-frei')) === 'gross';
    /* Karten tragen in Webflow teils noch einen fast weißen Rahmen, hier bekommen alle dieselbe Linienfarbe. */
    if (gross && farbe === 'rgb(221, 222, 225)') farbe = LINIE;
    var neu = gross ? rahmen(4, 12, w, farbe, f) : rahmen(0, 3, w, farbe, f);
    if (el._pixRahmen === neu) return;
    el._pixRahmen = neu;
    /* Bild oder Video füllt den Kasten bis in die Ecken, dann liegt die Linie darüber. */
    var voll = el.querySelector(':scope > video, :scope > img');
    if (voll && s.position !== 'static' && getComputedStyle(el, '::after').content === 'none') {
      el.style.setProperty('--pix-rahmen', neu);
      el.setAttribute('data-pix-oben', '');
      return;
    }
    el.style.borderImage = neu;
    if (f) { el.style.backgroundColor = 'transparent'; el.style.borderRadius = '0'; }
  }

  var geprueft = new WeakSet();
  function markiere(el, liste) {
    if (el.hasAttribute('data-pix') || el.hasAttribute('data-pix-frei') || geprueft.has(el) || el.closest(liste ? NIE : AUSNAHMEN) || !el.offsetWidth) return;
    var s = getComputedStyle(el);
    if (s.visibility === 'hidden') return;
    if (!liste && !istKasten(el, s)) { geprueft.add(el); return; }
    var ragt = ragtHeraus(el);
    /* Ragt etwas heraus, wird nicht beschnitten: Fläche und Linie kommen dann zusammen aus dem Rahmenbild. */
    if (ragt && (liste || !rundum(s) || s.backgroundImage !== 'none' || el.querySelector('.w-dropdown'))) { geprueft.add(el); return; }
    var gross = el.offsetHeight > 60 && el.offsetWidth > 120 && (!liste || (el.matches(KARTEN) && !el.matches(KLEIN)));
    if (ragt) el._pixFlaeche = s.backgroundColor;
    el.setAttribute(ragt ? 'data-pix-frei' : 'data-pix', gross ? 'gross' : 'klein');
  }

  function anwenden() {
    document.querySelectorAll(KARTEN + ',' + KLEIN).forEach(function (el) { markiere(el, true); });
    if (!NUR_LISTEN) document.querySelectorAll('body *').forEach(function (el) {
      if (el.offsetWidth >= 32) markiere(el, false);
    });
    document.querySelectorAll('[data-pix],[data-pix-frei]').forEach(zeichne);
  }

  var geplant;
  function planen() {
    clearTimeout(geplant);
    geplant = setTimeout(anwenden, 150);
  }
  /* Beim Überfahren und Auswählen wechselt die Rahmenfarbe, die Linie zieht mit. */
  function nachziehen(e) {
    var el = e.target.closest && e.target.closest('[data-pix],[data-pix-frei]');
    if (el) zeichne(el);
  }
  function start() {
    anwenden();
    /* Reiter und Aufklapper ändern nur ihre Klasse. Was sich geändert hat, wird neu beurteilt. */
    new MutationObserver(function (liste) {
      liste.forEach(function (m) {
        if (m.type !== 'attributes') return;
        geprueft.delete(m.target);
        m.target.querySelectorAll('*').forEach(function (k) { geprueft.delete(k); });
      });
      planen();
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'open', 'aria-selected'] });
    window.addEventListener('load', planen);
    ['mouseover', 'mouseout', 'transitionend'].forEach(function (n) { document.addEventListener(n, nachziehen); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
