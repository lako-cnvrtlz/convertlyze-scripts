/*
 * Conversion-Rate-Rechner (/content-hub/conversion-rate-berechnen): Rate, Zielrechnung und Trichter.
 * Einbindung: Webflow-Embed mit dem HTML (.cvcr), dazu conversion-rate-rechner.css und dieses Skript mit defer.
 */
(function () {
  'use strict';
  if (window._cvlyConversionRateInit) return;
  if (!document.getElementById('cr-n')) return;
  window._cvlyConversionRateInit = true;
  var $ = function (id) {
    return document.getElementById(id);
  };
  function num(v) {
    var s = String(v == null ? '' : v).replace(/[\s€%]/g, '');
    if (!s) return NaN;
    if (s.indexOf(',') > -1) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
      s = s.replace(/\./g, '');
    }
    var n = parseFloat(s);
    return isFinite(n) ? n : NaN;
  }
  function fmt(n, d) {
    return n.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function pct(p, d) {
    return fmt(p * 100, d) + ' %';
  }
  function eur(n) {
    return fmt(Math.round(n), 0) + ' €';
  }
  function eur2(n) {
    return fmt(n, 2) + ' €';
  }
  function wilson(k, n) {
    var z = 1.96,
      p = k / n,
      z2 = z * z,
      den = 1 + z2 / n,
      c = (p + z2 / (2 * n)) / den,
      h = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / den;
    return [Math.max(0, c - h), Math.min(1, c + h)];
  }
  var lastCI = null,
    curTouched = false;
  function calcA() {
    var n = num($('cr-n').value),
      k = num($('cr-k').value),
      out = $('cr-a-out'),
      err = $('cr-a-err');
    out.hidden = true;
    err.textContent = '';
    lastCI = null;
    if (isNaN(n) || isNaN(k)) {
      calcB();
      return;
    }
    if (n <= 0) {
      err.textContent = 'Die Besucherzahl muss größer als 0 sein.';
      calcB();
      return;
    }
    if (k < 0 || k > n) {
      err.textContent = 'Die Zahl der Conversions muss zwischen 0 und der Besucherzahl liegen.';
      calcB();
      return;
    }
    var p = k / n,
      ci = wilson(k, n);
    lastCI = ci;
    $('cr-a-rate').textContent = pct(p, 2);
    $('cr-a-ci').textContent = pct(ci[0], 1) + ' bis ' + pct(ci[1], 1);
    var half = (ci[1] - ci[0]) / 2,
      note = $('cr-a-note');
    if (k === 0) {
      note.className = 'out-note warn';
      note.textContent =
        'Ohne Conversion lässt sich keine Rate beurteilen. Prüfe, ob das Tracking vollständig misst, bevor du die Seite änderst.';
    } else if (half / p > 0.4) {
      note.className = 'out-note warn';
      note.textContent =
        'Mit ' +
        fmt(k, 0) +
        ' Conversions schwankt die Rate stark. Ein Anstieg oder Rückgang um ein Drittel kann reiner Zufall sein. Bewerte Veränderungen über mehrere Wochen und miss zusätzlich Micro-Conversions.';
    } else {
      note.className = 'out-note';
      note.textContent =
        'Für diese Datenmenge ist die Rate vergleichsweise stabil. Veränderungen unter etwa ' +
        fmt(Math.round((half / p) * 100), 0) +
        ' % sind trotzdem nicht von Zufall zu unterscheiden.';
    }
    if (!curTouched) {
      $('cr-cur').value = fmt(p * 100, 2);
    }
    out.hidden = false;
    calcB();
  }
  function calcB() {
    var v = num($('cr-v').value),
      cur = num($('cr-cur').value),
      tgt = num($('cr-tgt').value),
      q = num($('cr-q').value),
      val = num($('cr-val').value),
      out = $('cr-b-out'),
      err = $('cr-b-err'),
      extra = $('cr-b-extra'),
      note = $('cr-b-note'),
      hint = $('cr-b-hint');
    out.hidden = true;
    err.textContent = '';
    if (isNaN(v) || isNaN(cur) || isNaN(tgt)) return;
    if (v <= 0 || cur < 0 || cur > 100 || tgt < 0 || tgt > 100) {
      err.textContent = 'Bitte gib Besucher größer als 0 und Raten zwischen 0 und 100 Prozent ein.';
      return;
    }
    var now = (v * cur) / 100,
      goal = (v * tgt) / 100,
      add = goal - now,
      msgs = [];
    $('cr-b-now').textContent = fmt(now, 1);
    $('cr-b-goal').textContent = fmt(goal, 1);
    $('cr-b-add').textContent = fmt(add, 1);
    if (tgt <= cur) {
      msgs.push('Die Zielrate liegt nicht über der aktuellen Rate.');
    } else if (lastCI && tgt / 100 >= lastCI[0] && tgt / 100 <= lastCI[1]) {
      msgs.push(
        'Deine Zielrate liegt noch innerhalb der Schwankungsbreite der aktuellen Rate aus Schritt 1. Ein Erfolg wäre bei dieser Datenmenge kaum von Zufall zu unterscheiden.',
      );
    }
    if (!isNaN(q) && !isNaN(val) && q >= 0 && q <= 100 && val >= 0) {
      var cust = (add * q) / 100,
        rev = cust * val;
      $('cr-b-cust').textContent = fmt(cust, 1);
      $('cr-b-rev').textContent = eur(rev);
      $('cr-b-year').textContent = eur(rev * 12);
      extra.hidden = false;
      hint.hidden = true;
    } else {
      extra.hidden = true;
      hint.hidden = false;
    }
    note.textContent = msgs.join(' ');
    note.hidden = !msgs.length;
    out.hidden = false;
  }
  var LAB = ['Besucher zu Anfrage', 'Anfrage zu qualifizierter Anfrage', 'Qualifizierte Anfrage zu Angebot', 'Angebot zu Kunde'],
    LEV = [
      'Seite und Anzeige: Hero, Message Match, CTA, Vertrauenssignale',
      'Zielgruppenansprache, Versprechen der Seite, Formularfragen',
      'Erstgespräch und Positionierung, Erwartungen aus der Seite',
      'Vertrieb, Preis, Referenzen, Fragen von IT und Datenschutz',
    ],
    FI = ['v', 'l', 'q', 'o', 'c'];
  function calcF() {
    var vals = FI.map(function (i) {
        return num($('cr-f-' + i).value);
      }),
      bud = num($('cr-f-b').value),
      out = $('cr-f-out'),
      err = $('cr-f-err'),
      i,
      last = NaN,
      html = '';
    out.hidden = true;
    err.textContent = '';
    if (
      !vals.some(function (x) {
        return !isNaN(x);
      })
    )
      return;
    for (i = 0; i < vals.length; i++) {
      if (!isNaN(vals[i])) {
        if (vals[i] < 0) {
          err.textContent = 'Bitte gib keine negativen Werte ein.';
          return;
        }
        if (!isNaN(last) && vals[i] > last) {
          err.textContent = 'Jede Stufe darf höchstens so viele Kontakte haben wie die davor.';
          return;
        }
        last = vals[i];
      }
    }
    for (i = 1; i < vals.length; i++) {
      var a = vals[i - 1],
        b = vals[i];
      if (!isNaN(a) && !isNaN(b) && a > 0) {
        html +=
          '<tr><td>' + LAB[i - 1] + '</td><td class="r">' + pct(b / a, 1) + '</td><td class="m">' + LEV[i - 1] + '</td></tr>';
      }
    }
    if (!html) {
      err.textContent = 'Trag mindestens zwei aufeinanderfolgende Stufen mit einem Wert größer als 0 ein.';
      return;
    }
    $('cr-f-body').innerHTML = html;
    var sc = $('cr-f-sumc'),
      cp = $('cr-f-cplc'),
      cc = $('cr-f-cacc');
    sc.hidden = true;
    cp.hidden = true;
    cc.hidden = true;
    if (!isNaN(vals[0]) && !isNaN(vals[4]) && vals[0] > 0) {
      $('cr-f-sum').textContent =
        pct(vals[4] / vals[0], 2) + (vals[4] > 0 ? ' (1 von ' + fmt(Math.round(vals[0] / vals[4]), 0) + ')' : '');
      sc.hidden = false;
    }
    if (!isNaN(bud) && bud >= 0) {
      if (!isNaN(vals[1]) && vals[1] > 0) {
        $('cr-f-cpl').textContent = eur2(bud / vals[1]);
        cp.hidden = false;
      }
      if (!isNaN(vals[4]) && vals[4] > 0) {
        $('cr-f-cac').textContent = eur(bud / vals[4]);
        cc.hidden = false;
      }
    }
    out.hidden = false;
  }
  ['cr-n', 'cr-k'].forEach(function (id) {
    $(id).addEventListener('input', calcA);
  });
  ['cr-v', 'cr-tgt', 'cr-q', 'cr-val'].forEach(function (id) {
    $(id).addEventListener('input', calcB);
  });
  ['v', 'l', 'q', 'o', 'c', 'b'].forEach(function (i) {
    $('cr-f-' + i).addEventListener('input', calcF);
  });
  $('cr-cur').addEventListener('input', function () {
    curTouched = true;
    calcB();
  });
  $('cr-example').addEventListener('click', function () {
    $('cr-n').value = '1.200';
    $('cr-k').value = '18';
    curTouched = false;
    calcA();
  });
})();
