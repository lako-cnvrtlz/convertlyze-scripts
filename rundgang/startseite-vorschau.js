/*
 * Werkzeug-Vorschau (.cvh) und Animationen der Diagramme auf der Startseite.
 * Einbindung: Webflow-Embed mit dem HTML der Vorschau, dazu startseite-vorschau.css und dieses Skript mit defer.
 */
(function () {
  if (window._cvlyVorschauInit || !document.querySelector('.cvh')) return;
  window._cvlyVorschauInit = true;

  // Beispielseite im dritten Reiter
  (function () {
    var el = document.querySelector('#cvh-p3 .cvh-page');
    if (!el) return;
    el.classList.add('cvn');
    el.innerHTML =
      '<div class="cvn-nav">Kontora</div>' +
      '<div class="cvn-hero"><div><strong class="cvn-h">Bewerbungen an einem Ort, Rückmeldung in Tagen statt Wochen</strong><p>Für HR-Teams im Mittelstand, ohne Excel-Listen.</p><span class="cvn-btn">30 Minuten Demo buchen</span><p class="cvn-small">Du siehst dein eigenes Stellenprofil im System.</p></div>' +
      '<div class="cvn-app"><div class="cvn-head">Teamlead Vertrieb</div><div class="cvn-cols"><div><p>Neu</p><div><i></i><u></u></div><div><i></i><u></u></div><div><i></i><u></u></div></div><div><p>Fachbereich</p><div><i></i><u></u></div><div><i></i><u></u></div></div><div><p>Einladung</p><div class="on"><i></i><u></u></div></div></div></div></div>' +
      '<div class="cvh-gap">Noch offen: Wer entscheidet mit?</div>';
  })();

  // Reiter der Vorschau
  (function () {
    var box = document.querySelector('.cvh');
    var tabs = box.querySelectorAll('.cvh-tab');
    var panels = box.querySelectorAll('.cvh-panel');
    var current = 0;
    function show(i) {
      current = i;
      box.querySelector('.cvh-url').textContent = panels[i].dataset.url;
      tabs.forEach(function (tab, n) {
        tab.setAttribute('aria-selected', n === i);
        tab.tabIndex = n === i ? 0 : -1;
        panels[n].classList.toggle('on', n === i);
      });
    }
    tabs.forEach(function (tab, n) {
      tab.addEventListener('click', function () {
        box.classList.remove('cvh-play');
        show(n);
      });
      tab.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        var next = (n + (e.key === 'ArrowRight' ? 1 : 3)) % 4;
        tabs[next].click();
        tabs[next].focus();
      });
    });
    box.addEventListener('animationend', function (e) {
      if (e.animationName === 'cvh-fill') show((current + 1) % 4);
    });
    box.addEventListener('pointerenter', function (e) {
      if (e.pointerType === 'mouse') box.classList.add('cvh-hold');
    });
    box.addEventListener('pointerleave', function () {
      box.classList.remove('cvh-hold');
    });
    var clicked = false;
    box.addEventListener('click', function () {
      clicked = true;
    });
    if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      new IntersectionObserver(
        function (entries) {
          if (!clicked) box.classList.toggle('cvh-play', entries[0].isIntersecting);
        },
        { threshold: 0.3 },
      ).observe(box);
    }
  })();

  // Diagramme: einblenden und hochzählen, sobald sie sichtbar sind
  (function () {
    try {
      var d = document,
        root = d.documentElement;
      var svg = d.querySelector('.cvz-chart-svg');
      if (svg) svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (!('IntersectionObserver' in window)) return;
      root.classList.add('cvz-a');
      function ease(t) {
        return 1 - Math.pow(1 - t, 3);
      }
      function textNodes(el) {
        var r = [],
          n = el.firstChild;
        while (n) {
          if (n.nodeType === 3 && /\d/.test(n.nodeValue)) r.push(n);
          n = n.nextSibling;
        }
        return r;
      }
      function countEl(el) {
        var nodes = textNodes(el);
        if (!nodes.length) return;
        var info = nodes.map(function (n) {
          return { n: n, o: n.nodeValue };
        });
        var start = null,
          dur = 1300;
        function fmt(m, k) {
          var dec = (m.split(',')[1] || '').length,
            v = parseFloat(m.replace(',', '.')) * k;
          return v.toLocaleString('de-DE', { minimumFractionDigits: dec, maximumFractionDigits: dec });
        }
        function step(ts) {
          if (start === null) start = ts;
          var k = ease(Math.min(1, (ts - start) / dur));
          info.forEach(function (i) {
            i.n.nodeValue = i.o.replace(/\d+(?:,\d+)?/g, function (m) {
              return fmt(m, k);
            });
          });
          if (k < 1) requestAnimationFrame(step);
          else
            info.forEach(function (i) {
              i.n.nodeValue = i.o;
            });
        }
        requestAnimationFrame(step);
      }
      var targets = [
        ['.cvmk-score-vis', '.cvmk-score-num-lg,.cvmk-cat-bar-score'],
        ['.cvz-chart', '.cvz-count'],
        ['.cvmk-chatlist', ''],
        ['.cvz-build', ''],
      ];
      var io = new IntersectionObserver(
        function (es) {
          es.forEach(function (e) {
            var t = e.target;
            if (t.classList.contains('cvz-build')) {
              t.classList.toggle('cvz-in', e.isIntersecting);
              return;
            }
            if (!e.isIntersecting || t.classList.contains('cvz-in')) return;
            t.classList.add('cvz-in');
            var sel = t.getAttribute('data-cvz-count');
            if (sel) t.querySelectorAll(sel).forEach(countEl);
            io.unobserve(t);
          });
        },
        { threshold: 0.3 },
      );
      targets.forEach(function (p) {
        d.querySelectorAll(p[0]).forEach(function (el) {
          if (p[1]) el.setAttribute('data-cvz-count', p[1]);
          if (el.classList.contains('cvmk-chatlist'))
            el.querySelectorAll('.cvmk-chatbubble').forEach(function (b, i) {
              b.style.transitionDelay = i * 0.18 + 's';
            });
          if (el.classList.contains('cvmk-score-vis'))
            el.querySelectorAll('.cvmk-cat-bar-fill').forEach(function (b, i) {
              b.style.transitionDelay = 0.2 + i * 0.07 + 's';
            });
          io.observe(el);
        });
      });
    } catch (err) {
      document.documentElement.classList.remove('cvz-a');
    }
  })();
})();
