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
    '.secondary-cta',
    '.tag',
    '.w-button',
    '.w-input',
    '.w-select'
  ].join(',');

  function stufen(a, b) {
    var r = 'calc(100% - ';
    return 'polygon(0 ' + b + 'px,' + a + 'px ' + b + 'px,' + a + 'px ' + a + 'px,' + b + 'px ' + a + 'px,' + b + 'px 0,' +
      r + b + 'px) 0,' + r + b + 'px) ' + a + 'px,' + r + a + 'px) ' + a + 'px,' + r + a + 'px) ' + b + 'px,100% ' + b + 'px,' +
      '100% ' + r + b + 'px),' + r + a + 'px) ' + r + b + 'px),' + r + a + 'px) ' + r + a + 'px),' + r + b + 'px) ' + r + a + 'px),' +
      r + b + 'px) 100%,' + b + 'px 100%,' + b + 'px ' + r + a + 'px),' + a + 'px ' + r + a + 'px),' + a + 'px ' + r + b + 'px),0 ' + r + b + 'px))';
  }
  var css = '[data-pix="gross"]{clip-path:' + stufen(4, 12) + ';border-color:transparent!important;border-radius:0!important}' +
    '[data-pix="klein"]{clip-path:polygon(0 3px,3px 3px,3px 0,calc(100% - 3px) 0,calc(100% - 3px) 3px,100% 3px,100% calc(100% - 3px),calc(100% - 3px) calc(100% - 3px),calc(100% - 3px) 100%,3px 100%,3px calc(100% - 3px),0 calc(100% - 3px));border-radius:0!important}' +
    '[data-pix]:focus-visible,[data-pix="klein"]:focus{clip-path:none}';
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  /* Beschneiden würde alles abschneiden, was über den Rand ragt (Hinweise, Marken). Solche Elemente bleiben wie sie sind. */
  function ragtHeraus(el) {
    if (el.querySelector('.w-dropdown,[role="tooltip"],[class*="tooltip"],[class*="-tip"]')) return true;
    var a = el.getBoundingClientRect();
    return Array.prototype.some.call(el.querySelectorAll('*'), function (k) {
      var b = k.getBoundingClientRect();
      if (!b.width || !b.height) return false;
      if (b.top >= a.top - 2 && b.left >= a.left - 2 && b.right <= a.right + 2 && b.bottom <= a.bottom + 2) return false;
      return getComputedStyle(k).position === 'absolute';
    });
  }

  function gefuellt(s) {
    return s.backgroundImage !== 'none' || !/^(transparent|rgba\(.*, 0\))$/.test(s.backgroundColor);
  }

  function anwenden() {
    document.querySelectorAll(KARTEN + ',' + KLEIN).forEach(function (el) {
      if (el.hasAttribute('data-pix') || el.closest('.cvck,#CybotCookiebotDialog')) return;
      if (!el.offsetWidth || ragtHeraus(el)) return;
      var s = getComputedStyle(el);
      /* Ein kräftiger Rahmen hebt etwas hervor und bleibt deshalb stehen. */
      var gross = el.matches(KARTEN) && !el.matches(KLEIN) && gefuellt(s) && parseFloat(s.borderTopWidth) < 2 && el.offsetHeight > 60;
      el.setAttribute('data-pix', gross ? 'gross' : 'klein');
    });
  }

  var geplant;
  function planen() {
    clearTimeout(geplant);
    geplant = setTimeout(anwenden, 150);
  }
  function start() {
    anwenden();
    new MutationObserver(planen).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
    window.addEventListener('load', planen);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
