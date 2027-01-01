/*
 * Ablauf des Tracker-Rundgangs auf der Lösungsseite und der Anzeigenseite.
 * Einbindung: Webflow-Embed mit dem Grundgerüst (#cvz-jt), dazu tracker-rundgang.css und tracker-rundgang-daten.js.
 */
!(function () {
  'use strict';
  var e = document.getElementById('cvz-jt');
  if (e && !e.getAttribute('data-ready')) {
    var t = window.__cvzJt;
    if (t) {
      e.setAttribute('data-ready', '1');
      for (
        var n = t.NAME,
          a = t.TERM,
          s = t.IMPL,
          i = t.FO_RUNS,
          r = t.FO_QUERIES,
          l = t.AIO,
          p = t.ASSESS,
          o = t.C1,
          d = t.C2,
          c = t.C3,
          u = t.CHN,
          h = t.DV,
          g = t.FO,
          m = t.FO_TOTAL,
          f = t.FR,
          v = t.GSC,
          b = t.IMPC,
          x = t.KN,
          y = t.KW,
          w = t.ME,
          k = t.NPR,
          z = t.P1,
          A = t.P2,
          P = t.PCOL,
          T = t.PH,
          E = t.PLAN,
          S = t.PN,
          D = t.PR,
          j = t.ROLES,
          M = t.S,
          R = t.SC,
          C = t.SRC,
          L = t.STEPS,
          W = t.TABS,
          I = t.TL,
          G = t.TOPIC,
          B = t.cells,
          Z = t.phIdx,
          K = t.phName,
          OP = t.OWNP,
          OC = t.OWNPC,
          PP = t.PHPAGES,
          CPG = t.CPAGES,
          BP = t.BP,
          RSQ = t.RS,
          F = e.querySelector('.jt-app'),
          N = e.querySelector('.jt-cap'),
          Q = e.querySelector('.jt-steps'),
          U = 0;
        U < 10;
        U++
      )
        I.labels.push(J(7 * (9 - U)));
      var O = {
        ov: function () {
          var e = 'padding:3px 10px;font-size:12px';
          function t(t, a) {
            return (
              "<tr class='k' data-step='2'><td>" +
              t +
              '</td><td>' +
              $('Aktiv', '#A9C9C4') +
              '</td><td>' +
              a +
              '</td><td' +
              (t === n ? " data-a='4'" : '') +
              "><span class='btn o' data-strat='1' style='" +
              e +
              "'>Content-Strategie erstellen</span></td><td><span class='btn o' style='" +
              e +
              ";color:var(--mu);border-color:var(--bd)'>Deaktivieren</span></td></tr>"
            );
          }
          return (
            "<div class='row'><span class='sel'>" +
            w +
            " ▾</span><span class='sel'>Thema wählen … ▾</span></div><p class='mu sm g z10' data-a='3'>Team-weit: 4 von 5 Themen genutzt · 1 verfügbar</p><div class='card' data-a='1'><span class='btn o'>− Formular schließen</span><div class='row' style='margin:10px 0 8px'><span class='sel'>" +
            w +
            " ▾</span><span class='inp'>" +
            G +
            "</span></div><div class='row' style='margin:0'><span class='inp'>https://" +
            w +
            "/dokumentenverarbeitung</span></div><span class='hint'>Muss auf eurer Domain liegen. Daraus leiten wir Zielgruppe und Buying Center ab.</span><div class='row' style='margin:12px 0 0'><button type='button' class='btn' data-step='1'>Weiter</button></div></div><h3 class='h3' style='margin-top:20px'>" +
            w +
            "</h3><div class='tabs'><span class='tab on'>Themen</span><span class='tab'>Übersicht</span></div>" +
            te('Themen in dieser Domain', 'margin-top:0') +
            "<div class='tw' data-a='2'><table><thead><tr><th>Thema</th><th>Status</th><th>Gestartet</th><th>Content-Strategie</th><th>Aktion</th></tr></thead><tbody>" +
            t(n, 'vor 4 Wochen') +
            t('Rechnungsverarbeitung', 'vor 3 Wochen') +
            '<tr><td>Belegerfassung Mittelstand</td><td>' +
            $("<span class='spin'></span>Sammelt Daten", '#c98e2a') +
            "<span class='hint'>Das wird mehrere Minuten dauern. Sobald der Lauf fertig ist, aktualisiert sich die Seite automatisch.</span></td><td>gerade eben</td><td></td><td></td></tr></tbody></table></div><p class='mu sm z1'>Tipp: Klick auf eine aktive Zeile öffnet das Thema.</p>" +
            re()
          );
        },
        bc: function () {
          var e = j
            .map(function (e, t) {
              var n = 0;
              return (
                T.forEach(function (e) {
                  D[e[0]].forEach(function (e) {
                    e[2] === t && n++;
                  });
                }),
                "<div class='rc" +
                  (e.champ ? ' champ' : '') +
                  "'" +
                  (0 === t ? " data-a='2'" : '') +
                  "><div class='top'><span class='fl2'><b>Rolle</b></span><span class='fld grow'>" +
                  e.n +
                  "</span><span class='mu sm'>" +
                  n +
                  " Prompts</span><span class='chp" +
                  (e.champ ? ' on' : '') +
                  "'" +
                  (0 === t ? " data-a='3'" : '') +
                  '>' +
                  (e.champ ? '✓ ' : '') +
                  "Treibt den Kauf</span></div><div class='top'><span class='fl2'><b>Steigt ein in:</b></span><span class='fld'>" +
                  K(e.entry) +
                  " ▾</span></div><span class='fl2'><b>Motivation:</b> Was will diese Rolle mit dem Kauf erreichen?</span><span class='fld'>" +
                  e.mot +
                  "</span><span class='fl2'><b>Einwand:</b> Woran kann der Kauf bei dieser Rolle scheitern?</span><span class='fld'>" +
                  e.obj +
                  "</span><div class='top z11'><span class='btn o z12'>Rolle entfernen</span></div></div>"
              );
            })
            .join('');
          return (
            "<button type='button' class='mu sm lk z13' data-step='0'>← Zurück zum Thema</button><div class='card z14'><p class='z15'>Wer entscheidet beim Kauf von „" +
            G +
            "“ mit?</p><p class='bcn'>Eure Angebotsseite wurde für den Vorschlag gelesen.</p><div data-a='1'><p class='fl2 z2'><b>Zielgruppe</b></p><span class='fld' style='display:block'>Mittelständische Unternehmen mit hohem Rechnungs- und Belegaufkommen in Buchhaltung und Einkauf.</span></div><div><p class='fl2' style='margin:0 0 4px'><b>Getroffene Annahmen, bitte kurz prüfen</b></p><ul class='z16'><li>Die Buchhaltung recherchiert selbst und sucht nach Entlastung im Monatsabschluss.</li><li>Die IT-Leitung prüft vor allem Schnittstellen und Betriebsaufwand.</li></ul></div><p class='fl2' style='margin:0'><b>Die 3 wichtigsten Rollen (3 von max. 3)</b></p><p class='bcn'>Wir messen bewusst nur die 3 wichtigsten Rollen: die Rolle, die den Kauf vorantreibt, und die Rollen, die selbst recherchieren oder den Kauf mit einem Einwand kippen können. Dafür bekommt jede dieser Rollen ab ihrer Einstiegsphase in jeder Phase eigene Prompts. So reicht es pro Rolle und Phase für eine klare Aussage.</p><div>" +
            e +
            "</div><div class='row' style='margin:0'><button type='button' class='btn' data-step='2'>Thema anlegen</button><button type='button' class='btn o' data-step='0'>Zurück</button><button type='button' class='btn o z4' data-step='2'>Rollen später festlegen</button></div></div>"
          );
        },
      };
      ((O.situation = me),
        (O.wissen = me),
        (O.journey = function () {
          function e(e, t) {
            return t ? " data-a='" + e + "'" : '';
          }
          var t = T.map(function (t, n) {
            var a = t[0],
              s = 0 === n,
              i = u
                .map(function (e) {
                  var n = R[a][e[0]],
                    s = n[0] - n[1];
                  return (
                    "<div class='cr'><span class='cl'>" +
                    e[1] +
                    ge(n[0], t[2]) +
                    (s >= 10
                      ? "<span class='dl up'>▲ " + s + ' Pp</span>'
                      : s <= -10
                        ? "<span class='dl dn'>▼ " + -s + ' Pp</span>'
                        : "<span class='dl fl'>→</span>") +
                    '</div>'
                  );
                })
                .join(''),
              r = l[a],
              p = r ? (0 === r[0] ? ['kein Overview', 0] : [r[1] + ' von ' + r[0] + ' verlinkt', r[1] > 0]) : ['nicht geprüft', 0],
              o =
                "<div class='cr' style='margin:2px 0 0;padding-right:32px'" +
                e(2, s) +
                "><span class='cl'>Google AI Overview</span><span style='flex:1;font-size:12px;" +
                (p[1] ? 'color:var(--t);font-weight:600' : 'color:var(--mu)') +
                "'>" +
                p[0] +
                '</span>' +
                $('täglich / wöchentlich', '#B7CAC6', 1) +
                '</div>',
              d =
                "<div class='tc'" +
                e(3, s) +
                "><span class='z5'>Meistverlinkte Quellen</span>" +
                C[a]
                  .map(function (e) {
                    return (
                      "<div class='cr' style='margin:4px 0 2px'><span class='cl z17'>" +
                      e[0] +
                      ge(e[1], '#4a5568') +
                      "</div><span class='z18'>" +
                      (e[3] ? $('Wettbewerber', '#de5b50', 1) : '') +
                      "<span style='color:var(--am)'>" +
                      e[2] +
                      '</span></span>'
                    );
                  })
                  .join('') +
                '</div>',
              c = (function (e) {
                var t = R[e],
                  n = '',
                  a = '',
                  s = 0;
                if (
                  (u.forEach(function (e) {
                    var i = t[e[0]],
                      r = i[0] - i[1];
                    ((s = Math.max(s, i[0])), r <= -10 && !n && (n = e[1]), r >= 10 && !a && (a = e[1]));
                  }),
                  n)
                )
                  return ['#de5b50', 'Rückgang bei ' + n + '. Prüft, wer stattdessen verlinkt wird.', 0];
                var i = C[e][0];
                return 0 === s && i[1] >= 30
                  ? ['#c98e2a', 'Chance: ' + i[0] + ' wird in ' + i[1] + ' % der Antworten verlinkt, eure Domain noch nicht.', 1]
                  : a
                    ? ['#A9C9C4', 'Zuwachs bei ' + a + '. Prüft unter „Verlauf & Änderungen“, was dazu beigetragen hat.', 0]
                    : null;
              })(a),
              h = c
                ? "<div style='margin-top:10px;padding:8px 30px 8px 10px;border-left:3px solid " +
                  c[0] +
                  ';background:' +
                  c[0] +
                  "1a;font-size:12px;line-height:1.45;color:var(--tx)'" +
                  e(4, 'comparison' === a) +
                  '>' +
                  c[1] +
                  (c[2] ? ' ' + ae('Zu den Maßnahmen', 'massnahmen') : '') +
                  '</div>'
                : '';
            return (
              "<div class='pc' style='--c:" +
              t[2] +
              ";cursor:default'" +
              e(1, s) +
              "><p class='pn'>" +
              t[1] +
              ' (' +
              D[a].length +
              ')</p>' +
              i +
              o +
              d +
              opp(a, s) +
              h +
              '</div>'
            );
          }).join('');
          return (
            le() +
            se() +
            Y('Verlinkungen zuletzt gemessen', 1) +
            X('Nächster Durchlauf (Verlinkungen)', 1) +
            Y('Content-Lücken und Quellen zuletzt analysiert', 6) +
            X('Nächster Durchlauf (Content-Lücken, Quellen)', 24) +
            te('KI-Sichtbarkeit nach Journey-Phase') +
            "<p class='sub'>Wie oft eure Domain in KI-Antworten als Quelle verlinkt wird: letzte 28 Tage, verglichen mit den 28 Tagen davor. Pfeile markieren echte Veränderungen.</p><div class='ph'>" +
            t +
            "</div><p class='mu sm' style='margin-top:14px'>Tipp: Die einzelnen Prompts und ihre Antworten findest du im Tab „Daten“.</p>"
          );
        }),
        (O.aktionsplan = function () {
          var e = '',
            t = 1;
          return (
            ['alle_phasen', 'exploration', 'evaluation', 'comparison', 'decision'].forEach(function (n) {
              var a = E.filter(function (e) {
                return e.ph === n && 'verworfen' !== M.st[e.id];
              });
              a.length &&
                ((e +=
                  "<div class='gp' style='--c:" +
                  P[n] +
                  (t ? ';padding-bottom:12px' : '') +
                  "'" +
                  (t ? " data-a='2'" : '') +
                  '>' +
                  S[n] +
                  ' (' +
                  a.length +
                  ')</div>' +
                  a.map(fe).join('')),
                (t = 0));
            }),
            "<p class='sub' style='margin-top:0'>Zuletzt generiert: " +
              q(6) +
              ', 08:12 Uhr. ' +
              E.length +
              " Maßnahmen priorisiert nach Phase und Impact. <button type='button' data-jump='1' class='z19'>Eigene Maßnahme oder Ereignis eintragen ↓</button></p>" +
              e +
              "<div id='jt-chg' data-a='4' class='z20'>" +
              te('Eigene Maßnahmen und Ereignisse', 'margin:0 0 8px') +
              "<p class='sub'>Tragt ein, was ihr vorhabt, umgesetzt habt oder was passiert ist, auch außerhalb des Plans (z. B. Relaunch, Kampagne, Pressebericht). Erledigte Plan-Maßnahmen erscheinen im Verlauf automatisch.</p><div class='card'><div class='row' style='margin:0'><span class='sel'>" +
              q(0) +
              "</span><span class='sel'>Neue Seite ▾</span><span class='inp'>Was habt ihr geändert? (z.B. Headline der CRO-Landingpage überarbeitet)</span><span class='inp z21'>URL (optional)</span><span class='sel'>Status: Erledigt ▾</span><span class='btn'>Speichern</span></div></div></div><p class='hint'>Eingetragene Maßnahmen erscheinen unten in der Änderungs-Chronik.</p>"
          );
        }),
        (O.verlauf = function () {
          var e = I.labels.length,
            t = e,
            n = 0;
          function a(e) {
            return 34 + (594 * (e - n)) / (t - 1);
          }
          function s(e) {
            return 160 - (e / 40) * 146;
          }
          function i(e, t) {
            return e
              .map(function (e, i) {
                return i < n ? '' : (i === n ? 'M' : 'L') + a(i) + ' ' + s(t(e));
              })
              .join(' ');
          }
          var r = p.slice();
          Object.keys(M.done).forEach(function (e) {
            if (M.done[e]) {
              var t = E.filter(function (t) {
                return t.id === e;
              })[0];
              r.push([
                0,
                'diese Woche',
                'Maßnahmenplan',
                t.t,
                'Zu früh für ein Urteil',
                '#B7CAC6',
                'Gerade erst umgesetzt. Die Wirkung wird ab der vierten Woche bewertet.',
              ]);
            }
          });
          var l = I.marks.slice();
          r.length > p.length && l.push(e - 1);
          var o = "<svg viewBox='0 0 640 190' role='img' aria-label='Sichtbarkeit pro Phase über die Wochen'>";
          ([0, 10, 20, 30, 40].forEach(function (e) {
            o +=
              "<line x1='34' x2='628' y1='" +
              s(e) +
              "' y2='" +
              s(e) +
              "' stroke='#35565C'/><text x='28' y='" +
              (s(e) + 4) +
              "' fill='#B7CAC6' font-size='10' text-anchor='end'>" +
              e +
              '%</text>';
          }),
            I.labels.forEach(function (t, s) {
              s >= n &&
                (((s - n) % 2 == 0 && s < e - 2) || s === e - 1) &&
                (o +=
                  "<text x='" +
                  a(s) +
                  "' y='180' fill='#B7CAC6' font-size='10' text-anchor='" +
                  (s === e - 1 ? 'end' : 'middle') +
                  "'>" +
                  t +
                  '</text>');
            }),
            l.forEach(function (e) {
              e >= n &&
                (o +=
                  "<line x1='" +
                  a(e) +
                  "' x2='" +
                  a(e) +
                  "' y1='14' y2='160' stroke='#B7CAC6' stroke-dasharray='3,3' opacity='.7'/><circle cx='" +
                  a(e) +
                  "' cy='14' r='4' fill='#B7CAC6'/>");
            }),
            T.forEach(function (e) {
              var t = I[e[0]];
              o +=
                "<path d='" +
                i(t, function (e) {
                  return e;
                }) +
                "' fill='none' stroke='" +
                e[2] +
                "' stroke-width='2'/>" +
                t
                  .map(function (t, i) {
                    return i < n ? '' : "<circle cx='" + a(i) + "' cy='" + s(t) + "' r='2.5' fill='" + e[2] + "'/>";
                  })
                  .join('');
            }),
            (o +=
              "</svg><div class='lg'>" +
              T.map(function (e) {
                return "<span style='--c:" + e[2] + "'><i></i>" + e[1] + '</span>';
              }).join('') +
              "<span><i class='z22'></i>Maßnahme</span></div>"));
          var d = [4, 12, 26]
              .map(function (e) {
                return "<button type='button' class='chp" + (e === M.wk ? ' on' : '') + "' data-wk='" + e + "'>" + e + ' Wochen</button>';
              })
              .join(''),
            c = r
              .map(function (e) {
                return (
                  "<div class='card' style='padding:12px 16px;margin-bottom:8px;border-left:3px solid " +
                  e[5] +
                  "'><p class='mu sm' style='margin:0 0 4px'>" +
                  q(e[0]) +
                  ' (' +
                  e[1] +
                  ') · ' +
                  e[2] +
                  "</p><p class='z23'>" +
                  e[3] +
                  '</p>' +
                  $(e[4], e[5], 1) +
                  "<p class='mu sm' style='margin:6px 0 0'>" +
                  e[6] +
                  '</p></div>'
                );
              })
              .join(''),
            u = M.log
              .filter(function (e) {
                return !e[3];
              })
              .concat([
                [30, 'System-Erkennung', 'Gemini verlinkt die Domain erstmals bei „Wie funktioniert automatische Rechnungserkennung?“', 2],
              ])
              .sort(function (e, t) {
                return e[0] - t[0];
              })
              .map(function (e) {
                return (
                  "<div class='card z24'><span style='flex:0 0 10px;width:10px;height:10px;border-radius:50%;background:" +
                  (2 === e[3] ? '#A99CE0' : '#A9C9C4') +
                  ";margin-top:4px'></span><div><p class='mu z25'>" +
                  q(e[0]) +
                  ' · ' +
                  e[1] +
                  "</p><p class='z26'>" +
                  e[2] +
                  '</p></div></div>'
                );
              })
              .join('');
          return [
            "<div data-a='1'>" +
              te('Sichtbarkeit im Verlauf', 'margin-top:0') +
              "<div class='card' style='margin-top:8px'>" +
              o +
              "</div><p class='hint z2'>Ein Punkt pro Woche: Anteil der Antworten der letzten 28 Tage, in denen eine eurer Seiten verlinkt wurde, je Phase, gemittelt über ChatGPT und Gemini. Senkrechte Linien: eure Maßnahmen.</p></div>",
            "<div data-a='5'>" +
              te('Bereits umgesetzt und was sich seitdem getan hat', 'margin-top:22px') +
              "<p class='sub'>Diese Maßnahmen empfehlen wir nicht erneut. Bewertet wird frühestens nach 4 Wochen. Gemessen wird ein zeitlicher Zusammenhang, kein Beweis für Ursache und Wirkung.</p>" +
              c +
              '</div>',
            "<div data-a='6'>" +
              te('Änderungs-Chronik', 'margin-top:24px') +
              "<p class='sub'>Alle eingetragenen Maßnahmen und System-Erkennungen, chronologisch.</p>" +
              u +
              '</div>',
          ];
        }),
        (O.massnahmen = function () {
          var vv = O.verlauf(),
            ds = E.filter(function (e) {
              return 'verworfen' === M.st[e.id];
            }),
            dh = ds.length
              ? te('Verworfen (' + ds.length + '), wird im nächsten Plan nicht erneut vorgeschlagen', 'margin-top:18px') +
                ds
                  .map(function (e) {
                    return (
                      "<div class='card z27'><div class='z28'><p class='z29'>" +
                      e.t +
                      "</p><p class='mu sm' style='margin:3px 0 0'>Grund: passt nicht zum Angebot</p></div><button type='button' class='chp' data-st='" +
                      e.id +
                      "|offen'>Wieder öffnen</button></div>"
                    );
                  })
                  .join('')
              : '';
          return le() + se() + vv[0] + te('Maßnahmenplan', 'margin-top:26px;font-weight:700') + O.aktionsplan() + dh + vv[1] + vv[2] + re();
        }),
        (O.wettbewerb = function () {
          var rows = [
              [w, BP.own],
              [o, BP.c1],
              [d, BP.c2],
            ],
            tot = BP.total,
            sg = function (v, c) {
              return v ? "<i style='display:block;height:100%;width:" + ((v / tot) * 100).toFixed(1) + '%;background:' + c + "'></i>" : '';
            },
            bpr = rows
              .map(function (r, ix) {
                var s = r[1];
                return (
                  "<div class='z30'><span style='flex:0 0 200px;color:" +
                  (ix ? 'var(--tx)' : 'var(--t)') +
                  ";font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap'>" +
                  r[0] +
                  "</span><span class='z31'>" +
                  sg(s[0], '#A9C9C4') +
                  sg(s[1], '#5aacd2') +
                  sg(s[2], '#c98e2a') +
                  "</span><span class='mu sm z32'>" +
                  (s[0] + s[1] + s[2]) +
                  ' von ' +
                  tot +
                  '</span></div>'
                );
              })
              .join(''),
            ph = [['total', 'Alle Phasen']].concat(
              T.map(function (e) {
                return [e[0], e[1]];
              }),
            ),
            chips = ph
              .map(function (e) {
                return "<button type='button' class='chp" + (M.cp === e[0] ? ' on' : '') + "' data-cp='" + e[0] + "'>" + e[1] + '</button>';
              })
              .join(' '),
            cl =
              (CPG[M.cp] || [])
                .map(function (c) {
                  var tt = 0;
                  c[1].forEach(function (p) {
                    tt += p[1];
                  });
                  return (
                    "<div class='si'><div class='sh'><p class='st'>" +
                    c[0] +
                    "</p><div class='sb'><span>" +
                    tt +
                    ' Antworten</span></div></div>' +
                    c[1]
                      .map(function (p) {
                        return (
                          "<div class='z33'><span class='z34'>" + p[0] + "</span><span class='mu sm'>" + p[1] + ' Antworten</span></div>'
                        );
                      })
                      .join('') +
                    '</div>'
                  );
                })
                .join('') || "<p class='sub'>Für diese Phase hat keine KI eine Seite eurer beobachteten Wettbewerber verlinkt.</p>",
            srcs = [
              [z, 'Erklärseite', 0, 9],
              [o, 'Wettbewerber', 1, 7],
              [c, 'Wettbewerber', 1, 6],
            ]
              .map(function (e) {
                var t = e[2] ? '#de5b50' : '#B7CAC6';
                return (
                  "<div class='z6'><strong class='z7'>" +
                  e[0] +
                  '</strong>' +
                  $(e[1], t, 1) +
                  "<span class='z8'><span style='display:block;height:100%;width:" +
                  Math.round((e[3] / 16) * 100) +
                  '%;background:' +
                  t +
                  "'></span></span><span class='mu sm z3'>bei " +
                  e[3] +
                  ' von 16 Fragen</span></div>'
                );
              })
              .join('');
          return (
            le() +
            se() +
            Y('Verlinkungen zuletzt gemessen', 1) +
            Y('Quellen und KI-Wissen zuletzt analysiert', 6) +
            X('Nächster Durchlauf (Quellen, KI-Wissen)', 24) +
            "<div data-a='1'>" +
            te('Verlinkt oder genannt?') +
            "<p class='sub'>Eine KI kann eine Marke im Antworttext nennen, eine Seite der Marke als Quelle verlinken oder beides. Das sind verschiedene Signale. Gezählt wird je Antwort der letzten 28 Tage (ChatGPT).</p><div class='lg' style='margin:0 0 10px'><span><i style='background:#A9C9C4'></i>beides: genannt und verlinkt</span><span><i style='background:#5aacd2'></i>nur verlinkt: Quelle, Marke steht nicht im Text</span><span><i style='background:#c98e2a'></i>nur genannt: im Text, ohne Quelle</span></div>" +
            bpr +
            "</div><div data-a='2' style='margin-top:26px'>" +
            te('Welche Seiten der Wettbewerber werden verlinkt?', 'margin:0 0 6px') +
            "<p class='sub'>Beobachtete Wettbewerber, letzte 28 Tage (ChatGPT). Über die Phase siehst du, mit welchen Inhalten Wettbewerber in einer Kaufphase sichtbar sind. Das zeigt, welche Seitentypen und Themen bei euch noch fehlen könnten.</p><div class='z35'>" +
            chips +
            '</div>' +
            cl +
            "</div><div data-a='3' style='margin-top:26px'>" +
            te('Meistverlinkte Quellen (letzte 30 Tage)', 'margin:0 0 8px') +
            srcs +
            "<p class='hint'>KI-Antworten verlinken meist mehrere Quellen. Ziel ist, neben diesen Quellen mitverlinkt zu werden.</p></div><div data-a='4' style='margin-top:26px'>" +
            te('Beobachtete Wettbewerber', 'margin:0 0 6px') +
            "<p class='sub'>Diese Domains steuern den Alert „Wettbewerber überholt euch“ und werden in der Share-of-Voice-Analyse gesondert hervorgehoben.</p><div class='ch'><span>" +
            o +
            '</span><span>' +
            d +
            '</span><span>' +
            c +
            '</span></div></div>' +
            re()
          );
        }),
        (O.daten = function () {
          var e = { keywords: y.length, fragen: f.length, prompts: k, fanout: r, gsc: v.length },
            t =
              le() +
              se() +
              "<div class='sn' data-a='1'>" +
              h
                .map(function (t) {
                  return (
                    "<button type='button' class='snb" +
                    (M.dv === t[0] ? ' on' : '') +
                    "' data-dv='" +
                    t[0] +
                    "'>" +
                    t[1] +
                    '<i>(' +
                    e[t[0]] +
                    ')</i></button>'
                  );
                })
                .join('') +
              '</div>';
          return (
            (t +=
              'keywords' === M.dv || 'fragen' === M.dv || 'gsc' === M.dv
                ? Y('Zuletzt aktualisiert', 6) + X('Nächster Durchlauf (Keywords, Fragen, GSC)', 24)
                : Y('KI-Antworten zuletzt gemessen', 1) + X('Nächster Durchlauf (Prompts)', 1)),
            'keywords' === M.dv
              ? (t += "<div data-a='2'>" + te('Thematisch passende Keywords', 'margin-top:16px') + ve(y) + '</div>')
              : 'fragen' === M.dv
                ? (t += te('Fragen aus Google (People Also Ask) und KI-Vorschläge', 'margin-top:16px') + ve(f))
                : 'prompts' === M.dv
                  ? (t += "<div data-a='3' class='z1'>" + be() + '</div>')
                  : 'fanout' === M.dv
                    ? (t +=
                        "<div data-a='4' class='z1'>" +
                        (function () {
                          var e,
                            t = g[0],
                            n = t.days,
                            a = '' === M.fd ? -1 : +M.fd;
                          if (a < 0)
                            e = t.q
                              .map(function (e) {
                                return '<span>' + e[0] + '<b>' + e[1] + '×</b></span>';
                              })
                              .join('');
                          else {
                            var s = n[a + 1];
                            e = n[a][1]
                              .map(function (e) {
                                return '<span>' + e + (s && s[1].indexOf(e) < 0 ? "<b class='nw'>neu</b>" : '') + '</span>';
                              })
                              .join('');
                          }
                          var l =
                              "<button type='button' class='chp" +
                              (a < 0 ? ' on' : '') +
                              "' data-fd=''>Gesamt</button>" +
                              n
                                .map(function (e, t) {
                                  return (
                                    "<button type='button' class='chp" +
                                    (a === t ? ' on' : '') +
                                    "' data-fd='" +
                                    t +
                                    "'>" +
                                    H(e[0]) +
                                    '</button>'
                                  );
                                })
                                .join(''),
                            p =
                              a < 0
                                ? 'Alle Queries im gewählten Zeitraum, mit Anzahl der Läufe, in denen sie vorkamen.'
                                : n[a][1].length +
                                  ' Queries am ' +
                                  H(n[a][0]) +
                                  (n[a + 1] ? '. „neu“ = nicht im vorherigen Messtag (' + H(n[a + 1][0]) + ') enthalten.' : '.'),
                            o = g
                              .map(function (t, n) {
                                var a = M.fo === n;
                                return (
                                  "<div class='fo'><button type='button' class='fs' data-fo='" +
                                  n +
                                  "'><span style='color:var(--t)'>" +
                                  (a ? '▾' : '▸') +
                                  '</span>' +
                                  t.p +
                                  '<span>' +
                                  t.n +
                                  ' von 8 Läufen mit Fan-out</span></button>' +
                                  (a && t.days
                                    ? "<div class='z36'>" +
                                      l +
                                      "</div><p class='mu sm' style='margin:0'>" +
                                      p +
                                      "</p><div class='fc'>" +
                                      e +
                                      '</div>'
                                    : '') +
                                  (a && !t.days
                                    ? "<p class='mu sm' style='margin:8px 0 0'>Beispieldaten für diesen Prompt sind im Rundgang nicht hinterlegt. Probiert den ersten Prompt aus.</p>"
                                    : '') +
                                  '</div>'
                                );
                              })
                              .join('');
                          return (
                            te('Fan-out-Queries (ChatGPT)', 'margin-top:4px') +
                            "<p class='sub'>Ein Prompt ist die Frage, die wir ChatGPT stellen. Eine Query ist eine Suchanfrage, die ChatGPT daraufhin selbst im Web startet, um Quellen für seine Antwort zu finden. Aus einem Prompt entstehen meist mehrere Queries. Die Liste gilt nur für ChatGPT, für Gemini liefert der Datenanbieter diese Information nicht.</p><div class='z37'>" +
                            [4, 12, 26]
                              .map(function (e) {
                                return (
                                  "<button type='button' class='chp" +
                                  (e === M.fw ? ' on' : '') +
                                  "' data-fw='" +
                                  e +
                                  "'>" +
                                  e +
                                  ' Wochen</button>'
                                );
                              })
                              .join('') +
                            "</div><p class='z38'>Bei " +
                            m +
                            ' von ' +
                            i +
                            ' ChatGPT-Läufen (' +
                            Math.round((m / i) * 100) +
                            ' %) hat ChatGPT Suchanfragen geliefert. Nur diese Läufe sind in der Auswertung.</p><p style="margin:0 0 10px;font-size:12px;color:var(--am)">Wenige Läufe mit Fan-out-Daten: Die Liste ist eine Stichprobe und kann sich mit weiteren Läufen noch deutlich ändern.</p>' +
                            te(
                              'Pro Prompt: in welche Suchanfragen ChatGPT ihn zerlegt (' + r + ' verschiedene Queries insgesamt)',
                              'margin:8px 0 4px',
                            ) +
                            "<p class='hint z2'>Klicke auf einen Prompt, um seine Queries zu sehen und nach Messtag durchzublättern.</p>" +
                            o
                          );
                        })() +
                        '</div>')
                    : 'quellen' === M.dv
                      ? (t += quv())
                      : (t +=
                          "<div data-a='6' class='z1'>" +
                          te('Google-Search-Console-Performance', 'margin-top:4px') +
                          "<p class='sub'>Keywords, bei denen ihr auf Position 15+ rankt und mindestens 30 Impressionen habt. Das sind Seiten, die knapp an Seite 1 vorbeischrammen.</p><span class='btn o' style='margin-bottom:12px'>GSC-Daten jetzt nachziehen</span><div class='tw'><table style='min-width:760px'><thead><tr><th>Suchanfrage</th><th>Rankende URL</th><th class='r'>Klicks</th><th class='r'>Impressionen</th><th class='r'>CTR</th><th class='r'>Position</th><th>AI Overview</th></tr></thead><tbody>" +
                          v
                            .map(function (e) {
                              return (
                                '<tr><td>' +
                                e[0] +
                                '</td><td>' +
                                e[1] +
                                "</td><td class='r'>" +
                                e[2] +
                                "</td><td class='r'>" +
                                e[3] +
                                "</td><td class='r'>" +
                                e[4] +
                                "</td><td class='r' style='color:var(--am)'>" +
                                e[5] +
                                '</td><td>' +
                                e[6] +
                                '</td></tr>'
                              );
                            })
                            .join('') +
                          '</tbody></table></div></div>'),
            t
          );
        }),
        (Q.innerHTML = L.map(function (e, t) {
          return (
            "<button type='button' class='jt-step' data-step='" +
            t +
            "'><span class='n'>0" +
            (t + 1) +
            '</span><span><b>' +
            e.t +
            '</b><small>' +
            e.s +
            '</small></span></button>'
          );
        }).join('')),
        e.addEventListener('click', function (e) {
          var t = e.target.closest
            ? e.target.closest(
                '[data-go],[data-strat],[data-pdf],[data-step],[data-nav],[data-wk],[data-st],[data-cp],[data-qb],[data-fw],[data-fd],[data-fo],[data-dv],[data-sd],[data-jump],[data-done],[data-ge]',
              )
            : null;
          if (t) {
            var n = function (e) {
              return t.getAttribute(e);
            };
            if (t.hasAttribute('data-go')) return ((M.dv = n('data-go')), void xe(!0));
            if (t.hasAttribute('data-strat')) return ((M.to = 'strat'), void xe(!0));
            if (t.hasAttribute('data-pdf')) return ((M.to = 'pdf'), void xe(!0));
            if (t.hasAttribute('data-nav')) return ye(M.step + parseInt(n('data-nav'), 10));
            if (t.hasAttribute('data-step')) return ye(parseInt(n('data-step'), 10));
            if (t.hasAttribute('data-jump')) {
              var a = F.querySelector('#jt-chg');
              a && (F.scrollTop = a.getBoundingClientRect().top - F.getBoundingClientRect().top + F.scrollTop - 10);
            } else {
              if (t.hasAttribute('data-cp')) M.cp = n('data-cp');
              else if (t.hasAttribute('data-qb')) M.qb = n('data-qb');
              else if (t.hasAttribute('data-fw')) M.fw = parseInt(n('data-fw'), 10);
              else if (t.hasAttribute('data-fd')) M.fd = n('data-fd');
              else if (t.hasAttribute('data-fo')) {
                var s = parseInt(n('data-fo'), 10);
                M.fo = M.fo === s ? -1 : s;
              } else if (t.hasAttribute('data-dv')) M.dv = n('data-dv');
              else if (t.hasAttribute('data-sd')) M.sd = !M.sd;
              else if (t.hasAttribute('data-st')) {
                var sp = n('data-st').split('|'),
                  sr = E.filter(function (e) {
                    return e.id === sp[0];
                  })[0],
                  nx = M.st[sp[0]] === sp[1] ? 'offen' : sp[1];
                ((M.st[sp[0]] = nx),
                  (M.done[sp[0]] = 'erledigt' === nx),
                  (M.log = M.log.filter(function (e) {
                    return e[2] !== sr.t;
                  })),
                  'erledigt' === nx && M.log.push([0, 'Maßnahmenplan', sr.t, 1]),
                  (M.to = 'erledigt' === nx ? 'done' : 'verworfen' === nx ? 'discard' : ''));
              } else if (t.hasAttribute('data-ge')) {
                var l = n('data-ge');
                M.ge = M.ge === l ? null : l;
              }
              xe(!0);
            }
          }
        }),
        e.addEventListener('mouseover', function (e) {
          we(e, !0);
        }),
        e.addEventListener('mouseout', function (e) {
          we(e, !1);
        }),
        e.addEventListener('keydown', function (e) {
          ('ArrowRight' === e.key && ye(M.step + 1), 'ArrowLeft' === e.key && ye(M.step - 1));
        }),
        xe(!1));
    }
  }
  function stc(id) {
    var cur = M.st[id] || 'offen';
    return [
      ['offen', 'Offen'],
      ['in_arbeit', 'In Arbeit'],
      ['zurueckgestellt', 'Zurückgestellt'],
      ['verworfen', 'Verworfen'],
      ['erledigt', 'Erledigt'],
    ]
      .map(function (s) {
        return (
          "<button type='button' class='chp" + (cur === s[0] ? ' on' : '') + "' data-st='" + id + '|' + s[0] + "'>" + s[1] + '</button>'
        );
      })
      .join('');
  }
  function opg(att) {
    return (
      '<div' +
      att +
      " style='margin-top:26px'>" +
      te('Welche eurer Seiten die KI verlinkt', 'margin:0 0 6px') +
      "<p class='sub'>ChatGPT und Gemini nennen in ihren Antworten Quellen mit Link. Hier steht, welche eurer Seiten dabei vorkommen, wie oft und seit wann. Ein Klick auf eine Seite zeigt die Fragen dazu und die Textstelle, die die KI übernommen hat.</p><p class='hint' style='margin:0 0 8px'><b>aktiv</b> wird weiter verlinkt · <b>neu</b> seit kurzem, an mindestens 2 Tagen · <b>einmalig</b> nur an einem Tag, oft Zufall · <b>nicht mehr</b> früher verlinkt, seit über 14 Tagen nicht. Gezählt werden die letzten 180 Tage.</p><div class='tw'><table><thead><tr><th>Seite</th><th>Status</th><th class='r'>Antworten</th><th>Seit</th></tr></thead><tbody>" +
      OP.map(function (p) {
        return (
          "<tr><td><span class='z9'>" +
          p[0] +
          '</span></td><td>' +
          $(p[1], OC[p[1]]) +
          "</td><td class='r'>" +
          p[3] +
          '</td><td>' +
          p[4] +
          '</td></tr>'
        );
      }).join('') +
      '</tbody></table></div></div>'
    );
  }
  function opp(ph, first) {
    var l = PP[ph] || [];
    return (
      "<div class='tc'" +
      (first ? " data-a='5'" : '') +
      "><span class='z5'>Eure Seiten in dieser Phase</span>" +
      (l.length
        ? l
            .slice(0, 3)
            .map(function (p) {
              return (
                "<div class='cr' style='margin:4px 0 2px'><span class='z39'>" +
                p[0] +
                "</span><span class='cn' style='flex:0 0 auto'>" +
                p[1] +
                (1 === p[1] ? ' Antwort' : ' Antworten') +
                '</span></div>'
              );
            })
            .join('')
        : "<div class='cr' style='margin:4px 0 2px'><span class='mu' style='font-size:12px'>Keine eurer Seiten verlinkt.</span></div>") +
      '</div>'
    );
  }
  function quv() {
    var own = RSQ.own,
      bk = function (r) {
        return 0 === r[3] ? 'nie' : r[3] / r[2] < 0.34 ? 'selten' : 'oft';
      },
      fl = [
        ['alle', 'Alle'],
        ['nie', 'Gefunden, nie verlinkt'],
        ['selten', 'Selten verlinkt'],
        ['oft', 'Oft verlinkt'],
      ],
      chips = fl
        .map(function (f) {
          return "<button type='button' class='chp" + (M.qb === f[0] ? ' on' : '') + "' data-qb='" + f[0] + "'>" + f[1] + '</button>';
        })
        .join(' '),
      lst =
        RSQ.list
          .filter(function (r) {
            return 'alle' === M.qb || bk(r) === M.qb;
          })
          .map(function (r) {
            var cp = r[0] === o || r[0] === c,
              b = bk(r),
              bl = { nie: ['Nie verlinkt', '#de5b50'], selten: ['Selten verlinkt', '#c98e2a'], oft: ['Oft verlinkt', '#4ec68a'] }[b];
            return (
              "<div class='si'><div class='sh'><p class='st'>" +
              r[0] +
              "</p><div class='sb'><span>" +
              $(r[1], '#B7CAC6', 1) +
              '</span>' +
              (cp ? '<span>' + $('Wettbewerber', '#de5b50', 1) + '</span>' : '') +
              '<span>' +
              $(bl[0], bl[1]) +
              "</span></div></div><p class='sx'>in " +
              r[2] +
              ' Läufen gefunden, in ' +
              r[3] +
              ' davon verlinkt</p></div>'
            );
          })
          .join('') || "<p class='sub'>Keine Domain in dieser Auswahl.</p>";
    return (
      "<div data-a='5' class='z1'>" +
      te('Welche Seiten findet ChatGPT, und welche nennt es?', 'margin-top:4px') +
      "<p class='sub'>Bei der Websuche sieht ChatGPT viel mehr Seiten, als es am Ende verlinkt. Hier steht beides nebeneinander, je Domain. „Gefunden“ heißt: Die Seite war unter den Suchtreffern. Ob ChatGPT sie geöffnet hat, ist nicht bekannt. Nur für ChatGPT verfügbar, bei Gemini sind die Suchtreffer nicht sichtbar.</p><div class='card' style='padding:12px 14px'><b style='color:var(--t)'>" +
      w +
      " (eure Domain)</b><span class='mu sm z40'>in " +
      own[1] +
      ' Läufen gefunden, in ' +
      own[2] +
      " davon verlinkt</span></div><div class='z41'>" +
      chips +
      '</div>' +
      lst +
      "<p class='hint'>Sortiert nach der Zahl der Läufe, in denen die Domain gefunden wurde.</p></div>"
    );
  }
  function V(e) {
    return (e < 10 ? '0' : '') + e;
  }
  function q(e) {
    var t = new Date(Date.now() - 864e5 * e);
    return V(t.getDate()) + '.' + V(t.getMonth() + 1) + '.' + t.getFullYear();
  }
  function H(e) {
    return q(e).slice(0, 6);
  }
  function J(e) {
    var t = new Date(Date.now() - 864e5 * e);
    return (
      (t = new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()))).setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7)),
      'KW ' + Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7)
    );
  }
  function _(e) {
    return e < 1 ? 'heute' : 'vor ' + e + (1 === e ? ' Tag' : ' Tagen');
  }
  function Y(e, t) {
    return "<span class='hint'>" + e + ': ' + _(t) + ' (' + q(t) + ')</span>';
  }
  function X(e, t) {
    return "<span class='hint'>" + e + ': in ' + t + (1 === t ? ' Tag' : ' Tagen') + ' (ab ' + q(-t) + ')</span>';
  }
  function $(e, t, n) {
    return "<span class='chip" + (n ? ' p' : '') + "' style='--c:" + t + "'>" + e + '</span>';
  }
  function ee(e) {
    return "<span class='kc" + (e[2] ? ' own' : '') + "'><b>" + e[0] + ':</b> ' + e[1] + (e[3] ? '' : ' ↗') + '</span>';
  }
  function te(e, t) {
    return "<p class='lbl' style='" + (t || 'margin-top:16px') + "'>" + e + '</p>';
  }
  function ne(e) {
    for (var t = 0; t < L.length; t++) if (L[t].k === e) return t;
    return 0;
  }
  function ae(e, t) {
    return (
      "<button type='button' data-step='" +
      ne(t) +
      "' style='background:none;border:0;padding:0;color:var(--t);font-size:inherit'>" +
      e +
      ' →</button>'
    );
  }
  function se() {
    return (
      "<div class='tabs'>" +
      W.map(function (e) {
        return (
          "<button type='button' class='tab" + (L[M.step].k === e[0] ? ' on' : '') + "' data-step='" + ne(e[0]) + "'>" + e[1] + '</button>'
        );
      }).join('') +
      '</div>'
    );
  }
  function ie(e, t) {
    return !1 === t ? '' : " data-a='" + e + "'";
  }
  function re() {
    var e = {
      strat: '→ In der App öffnet sich jetzt das Content-Strategie-Tool. Thema, Domain und die Tracker-Daten sind schon eingetragen.',
      pdf: '→ In der App startet jetzt der Download. Mit Pro oder Enterprise trägt der Bericht euer Logo und eure Akzentfarbe.',
      done: '✓ Als erledigt eingetragen (Typ: Maßnahmenplan). Marker und Wirkung findest du im Verlauf.',
      discard: '✓ Verworfen. In der App gibst du dafür einen Grund an. Die Maßnahme wird im nächsten Plan nicht erneut vorgeschlagen.',
    }[M.to];
    return e ? "<div class='toast'>" + e + '</div>' : '';
  }
  function le(e) {
    return (
      "<div class='row' style='margin-bottom:10px'><span class='sel'>" +
      w +
      " ▾</span><span class='sel'>" +
      n +
      " ▾</span></div><div class='ha'><button type='button' class='mu sm lk' data-step='0'>← Zur Domain-Übersicht</button><div><span class='btn o' data-pdf='1'" +
      (e ? " data-a='7' style='padding-right:30px'" : '') +
      ">Als PDF exportieren</span><span class='btn o z4'>Thema deaktivieren</span></div></div>"
    );
  }
  function pe(e) {
    return "<span class='fv' style='--c:" + e + "'></span>";
  }
  function oe(e, t, n) {
    return (
      "<div class='evb' style='border-color:" +
      n +
      "55'><i style='color:" +
      n +
      "'>" +
      e +
      "</i><strong style='color:" +
      n +
      "'>" +
      t +
      '</strong></div>'
    );
  }
  function de(e) {
    return "<p class='z42'>" + e + '</p>';
  }
  function ce(e, t) {
    return (
      '<div>' +
      de('Zugrunde liegende Daten') +
      "<div class='tw z43'><table style='font-size:12px'><thead><tr>" +
      e
        .map(function (e, t) {
          return '<th' + (t ? " class='r'" : '') + '>' + e + '</th>';
        })
        .join('') +
      '</tr></thead><tbody>' +
      t
        .map(function (e) {
          return (
            '<tr>' +
            e
              .map(function (e, t) {
                return '<td' + (t ? " class='r'" : '') + '>' + e + '</td>';
              })
              .join('') +
            '</tr>'
          );
        })
        .join('') +
      '</tbody></table></div></div>'
    );
  }
  function ue(e, t, n) {
    var a = Math.round((e / t) * 100);
    return (
      "<td style='background:" +
      (0 === a ? 'rgba(222,91,80,.10)' : 'rgba(169,201,196,' + (0.08 + (a / 100) * 0.42).toFixed(2) + ')') +
      (n ? ';border-left:1px solid var(--bd)' : '') +
      "'><div class='pv" +
      (0 === a ? ' z' : '') +
      "' style='font-size:" +
      (n ? 16 : 14) +
      "px'>" +
      a +
      '%</div><small>' +
      e +
      ' von ' +
      t +
      (1 === t ? ' Frage' : ' Fragen') +
      '</small></td>'
    );
  }
  function he(e) {
    return $(x.lv[e][0], x.lv[e][1], 1);
  }
  function ge(e, t) {
    return (
      "</span><div class='bw'><span class='bf' style='width:" +
      e +
      '%;background:' +
      t +
      "'></span></div><span class='cn'>" +
      e +
      '%</span>'
    );
  }
  function me() {
    var e = 'wissen' === L[M.step].v;
    function t(t) {
      return e ? '' : ie(t);
    }
    function a(t) {
      return e ? ie(t) : '';
    }
    var s = [
        'Solide. Erklär-Artikel werden verlinkt, vor allem von Gemini.',
        'Ausbaufähig. Kriterien-Fragen zu Kosten und DSGVO werden vor allem bei Wettbewerbern verlinkt.',
        'Kritisch. Keine eigene Vergleichsseite, ein Vergleichsportal dominiert.',
        'Schwach. Preis- und Erfahrungsfragen ohne eigene Seite, die verlinkt wird.',
      ],
      i = T.map(function (e, t) {
        return "<div class='si'><p class='st'>" + e[1] + "</p><p class='sx' style='margin-top:4px'>" + s[t] + '</p></div>';
      }).join(''),
      r = [
        [z, 'Erklärseite', 0, 9],
        [o, 'Wettbewerber', 1, 7],
        [c, 'Wettbewerber', 1, 6],
      ]
        .map(function (e) {
          var t = e[2] ? '#de5b50' : '#B7CAC6';
          return (
            "<div class='z6'><strong class='z7'>" +
            e[0] +
            '</strong>' +
            $(e[1], t, 1) +
            "<span class='z8'><span style='display:block;height:100%;width:" +
            Math.round((e[3] / 16) * 100) +
            '%;background:' +
            t +
            "'></span></span><span class='mu sm z3'>bei " +
            e[3] +
            ' von 16 Fragen</span></div>'
          );
        })
        .join(''),
      l = 'margin-top:16px;padding-top:14px;border-top:1px solid var(--bd)',
      p =
        "<div style='" +
        l +
        "'" +
        t(2) +
        '>' +
        te('Meistverlinkte Quellen (letzte 30 Tage)', 'margin:0 0 8px') +
        r +
        "<p class='hint'>KI-Antworten verlinken meist mehrere Quellen. Ziel ist, neben diesen Quellen mitverlinkt zu werden.</p></div><div style='" +
        l +
        "'>" +
        te('Stärkster Wettbewerber', 'margin:0 0 6px') +
        "<p class='z44'><b style='color:var(--tx)'>" +
        o +
        "</b>: wird bei 41 % der Vergleichs- und Entscheidungsfragen verlinkt, meist mit der Produktseite „Lösungen“.</p></div><div style='" +
        l +
        "'" +
        t(3) +
        '>' +
        te('Je Phase', 'margin:0 0 6px') +
        '<div>' +
        i +
        "</div></div><p class='z45'>Zusammenfassung erstellt mit Claude (Anthropic)</p>",
      d =
        le(!e) +
        se() +
        "<div class='card'><h3 class='h3'>" +
        n +
        "</h3><p class='mu sm g'>" +
        w +
        "</p><span class='hint'>Zusammenfassung vom " +
        q(6) +
        ' (' +
        _(6) +
        ', wird monatlich aktualisiert)</span>' +
        X('Nächster Durchlauf', 24) +
        "<p style='color:var(--mu);font-size:14.5px;line-height:1.6;margin:10px 0 0'" +
        t(1) +
        ">Belegwerk wird in frühen Recherche-Phasen regelmäßig als Quelle verlinkt, in Vergleich und Entscheidung aber kaum. In den letzten 30 Tagen wurde die Domain in 19 von 128 ausgewerteten KI-Antworten verlinkt (15 %), in den 30 Tagen davor in 13 von 128.</p><button type='button' class='dtg' data-sd='1'>" +
        (M.sd ? '▾' : '▸') +
        ' Details zur Zusammenfassung</button>' +
        (M.sd ? p : '') +
        '</div>',
      u = j
        .map(function (e, t) {
          var n = B(t),
            a = 0,
            s = 0,
            i = T.map(function (t) {
              if (Z(t[0]) < Z(e.entry)) return "<td><div class='lt'>steigt später ein</div></td>";
              var i = n[t[0]];
              return ((a += i[0]), (s += i[1]), ue(i[0], i[1]));
            }).join('');
          return '<tr><td>' + e.n + (e.champ ? " <span style='color:var(--t)'>★</span>" : '') + '</td>' + i + ue(a, s, 1) + '</tr>';
        })
        .join('');
    d +=
      "<div class='z46'><p class='lbl' style='margin:0'>Sichtbarkeit je Rolle</p><span class='btn o z47'>Rollen bearbeiten</span></div><div class='card rv'" +
      t(4) +
      " style='margin-top:8px'><table><thead><tr><th>Rolle</th>" +
      T.map(function (e) {
        return "<th style='--c:" + e[2] + "'><span class='pd'></span>" + e[1] + '</th>';
      }).join('') +
      '<th>Gesamt</th></tr></thead><tbody>' +
      u +
      "</tbody></table></div><p class='hint' style='margin-bottom:6px'>Anteil der Fragen, bei denen eure Domain in mindestens einer ChatGPT- oder Gemini-Antwort verlinkt wurde. Rot: bisher bei keiner Frage verlinkt. „Steigt später ein“: Die Rolle recherchiert erst ab ihrer Einstiegsphase mit.</p>";
    d += opg(t(5));
    var h = { bekannt: 1, teilweise: 0.5, unbekannt: 0, widerspruechlich: 0 },
      g = [
        ['ChatGPT', 1],
        ['Gemini', 2],
      ]
        .map(function (e, t) {
          var n = 0;
          x.dims.forEach(function (t) {
            n += h[t[e[1]]];
          });
          var a,
            s = Math.round((n / x.dims.length) * 100);
          return (
            "<div class='cr'><span class='cl z48'>" +
            e[0] +
            ge(s, '#A9C9C4') +
            ((0 === (a = s - x.prev[t])
              ? "<span class='dl fl'>→ 0 Pp</span>"
              : a > 0
                ? "<span class='dl up'>▲ " + a + ' Pp</span>'
                : "<span class='dl dn'>▼ " + Math.abs(a) + ' Pp</span>') +
              '</div>')
          );
        })
        .join(''),
      m = x.dims
        .map(function (e) {
          return (
            "<div class='si'><div class='sh'><p class='st'>" +
            e[0] +
            "</p><div class='sb'><span>ChatGPT " +
            he(e[1]) +
            '</span><span>Gemini ' +
            he(e[2]) +
            "</span></div></div><p class='sx'>" +
            e[3] +
            '</p>' +
            (e[4] && e[4].length ? "<div class='ks'>" + e[4].map(ee).join('') + '</div>' : '') +
            '</div>'
          );
        })
        .join(''),
      f = [],
      v = {};
    (x.dims.forEach(function (e) {
      (e[4] || []).forEach(function (e) {
        e[2] && !v[e[0] + e[1]] && ((v[e[0] + e[1]] = 1), f.push(e));
      });
    }),
      (d +=
        "<h3 class='h3 z49' id='jt-know'>Was ChatGPT und Gemini über euer Angebot wissen</h3><p class='sub'>Einmal im Monat fragen wir ChatGPT und Gemini, was sie über euer Unternehmen wissen und wie sie euch mit Wettbewerbern vergleichen würden. Ob die Angaben stimmen, prüfen wir nicht. Wir zeigen Lücken und Widersprüche.</p><div class='card'" +
        a(1) +
        "><p class='mu sm g'>Geprüft am " +
        q(6) +
        '. Abdeckung: Wie vollständig kennen die Modelle die 13 Wissensbereiche.</p>' +
        g +
        "<p class='z50'>ChatGPT und Gemini kennen Belegwerk als Anbieter für automatische Belegerfassung und beschreiben Angebot und Zielgruppe ähnlich. Bei Preisen, Kundenstimmen und der Abgrenzung zu Wettbewerbern liegen kaum belastbare Informationen vor, deshalb bleibt der Vergleich in beiden Modellen lückenhaft. Beim Datenschutz widersprechen sich die Modelle.</p><div" +
        a(2) +
        " style='margin-top:14px'>" +
        m +
        "</div></div><p class='sub' style='margin-top:12px'" +
        a(3) +
        '>3 Informationen fehlen noch, damit ChatGPT und Gemini euch vollständig mit Wettbewerbern vergleichen können. Was wo veröffentlicht werden sollte, steht im Tab Maßnahmen. ' +
        ae('Zu den Maßnahmen', 'massnahmen') +
        '</p>' +
        te('Widersprüchliche Angaben, bitte prüfen') +
        "<div style='margin:0 0 12px'><p class='z51'>Beide Modelle: Der Hosting-Standort wird widersprüchlich angegeben. (Prüft, was auf eurer Datenschutzseite steht.)</p><div class='ks z52'><span>Das Modell stützt diese Aussage auf:</span>" +
        ee(['ChatGPT', w + '/datenschutz', 1]) +
        ee(['Gemini', c, 0, 1]) +
        "</div></div><p class='z53'>Seit der letzten Prüfung kennt ChatGPT das Angebot besser. Das passt zum überarbeiteten Ratgeber vom " +
        q(42) +
        ".</p><p class='hint' style='margin-top:14px'>Eure Seiten, die die Modelle bei dieser Prüfung verlinken:</p><div class='ks'>" +
        f.map(ee).join('') +
        '</div>'));
    var y = E.filter(function (e) {
      return !M.done[e.id] && 'verworfen' !== M.st[e.id];
    })
      .sort(function (e, t) {
        return e.pr - t.pr;
      })
      .slice(0, 3);
    return (d +=
      te('Die wichtigsten Maßnahmen', 'margin-top:30px') +
      "<div class='card' style='padding:4px 36px 12px 16px'" +
      t(6) +
      '>' +
      (y
        .map(function (e, t) {
          return (
            "<div style='display:flex;gap:10px;align-items:baseline;padding:10px 0;" +
            (t ? 'border-top:1px solid var(--bd)' : '') +
            "'><span style='font-size:12px;font-weight:700;color:" +
            b[e.imp] +
            "'>" +
            (t + 1) +
            ".</span><div style='flex:1;min-width:0'><p class='z54'>" +
            e.t +
            "</p><p class='mu z55'>" +
            S[e.ph] +
            ', Impact ' +
            e.imp +
            '</p></div></div>'
          );
        })
        .join('') ||
        "<p class='sub' style='margin:12px 0 4px'>Alle Maßnahmen sind erledigt oder verworfen. Neue Maßnahmen kommen mit dem nächsten Analyse-Lauf.</p>") +
      ae(E.length > y.length ? 'Alle ' + E.length + ' Maßnahmen ansehen' : 'Zu den Maßnahmen', 'massnahmen') +
      '</div>' +
      re());
  }
  function fe(e) {
    for (var t = M.done[e.id], n = '', a = 0; a < e.src.length; a += 2)
      n += "<span class='z56'>" + e.src[a] + ': ' + e.src[a + 1] + '</span>';
    var i = '';
    'gap' === e.k
      ? (i =
          '<div>' +
          de('Beispiel-Frage') +
          "<div class='z57'>„" +
          e.q +
          '“</div></div>' +
          ce(
            ['Prompt ohne eigene Verlinkung', 'Läufe'],
            D.comparison.map(function (e) {
              return [e[0], 8];
            }),
          ))
      : 'ki' === e.k
        ? (i =
            '<div>' +
            de('Verlinkungsrate') +
            "<div class='ev'>" +
            oe('Eure Rate', '5%', '#A9C9C4') +
            oe(d, '31%', '#de5b50') +
            "</div><div class='z58'>„" +
            e.q +
            '“</div></div>' +
            ce(
              ['Prompt', 'Verlinkt', 'Läufe', 'Rate'],
              D.decision
                .slice()
                .sort(function (e, t) {
                  return t[1] - e[1];
                })
                .map(function (e) {
                  return [e[0], e[1], 8, Math.round((e[1] / 8) * 100) + '%'];
                }),
            ))
        : 'google' === e.k
          ? (i =
              '<div>' +
              de('Ranking-Daten') +
              "<div class='ev'>" +
              oe('Position', '17,4', '#5aacd2') +
              oe('Impressionen', '1.240', '#e6edf3') +
              "</div><p class='z59'><span class='mu'>Rankende Seite:</span> <span class='z9'>" +
              w +
              "/rechnungen-auslesen</span></p><p class='mu sm' style='margin:0 0 5px'>Top-Ergebnisse auf der SERP:</p><div class='ch'><span>" +
              o +
              '</span><span>' +
              d +
              '</span><span>' +
              z +
              '</span></div></div>' +
              ce(['Keyword', 'Position', 'Impressionen'], [[v[0][0], v[0][5], v[0][3]]]))
          : 'pr' === e.k &&
            (i =
              '<div>' +
              de('Meistverlinkte Portale ohne eure Domain') +
              "<div class='ev'>" +
              oe(z, '52%', '#B7CAC6') +
              oe(A, '22%', '#B7CAC6') +
              '</div></div>' +
              ce(
                ['Portal', 'Typ', 'Phase', 'Anteil der Antworten'],
                [
                  [z, 'Erklärseite', 'Erforschung', '52 %'],
                  [A, 'Bewertungsportal', 'Entscheidung', '22 %'],
                ],
              ));
    var r = t ? 'text-decoration:line-through' : '';
    return (
      "<div class='card' style='padding:0;margin-bottom:12px;" +
      (t ? 'opacity:.45' : '') +
      "'><div class='z60'><span class='mu sm' style='font-weight:700'>#" +
      e.pr +
      "</span><span style='font-size:11px;font-weight:600;padding:2px 8px;color:#fff;background:" +
      b[e.imp] +
      "'>" +
      s[e.imp] +
      "</span><span class='mu z61'>" +
      e.cat +
      "</span><span style='flex:1'></span><span" +
      (1 === e.pr ? " data-a='3'" : '') +
      " style='display:inline-flex;gap:4px;flex-wrap:wrap;padding-right:28px'>" +
      stc(e.id) +
      "</span></div><div class='z62'><p style='margin:0;font-size:15px;font-weight:700;line-height:1.4;color:var(--mu);" +
      r +
      "'>" +
      e.t +
      "</p><div class='z63'><span class='mu z64'>Grundlage</span>" +
      n +
      '</div><div>' +
      de('Situation') +
      "<p class='z65'>" +
      e.s +
      '</p></div>' +
      i +
      "<div class='z66'><p class='z67'>" +
      (t ? 'Empfehlung (erledigt)' : 'Empfehlung') +
      "</p><p style='margin:0;font-size:13px;line-height:1.55;color:var(--t);" +
      r +
      "'>" +
      e.r +
      '</p></div></div></div>'
    );
  }
  function ve(e) {
    return T.map(function (t) {
      var n = e.filter(function (e) {
        return e[0] === t[0];
      });
      return n.length
        ? "<div class='gp' style='--c:" +
            t[2] +
            "'>" +
            t[1] +
            "</div><div class='tw'><table style='min-width:900px'><thead><tr><th>Keyword</th><th class='r'>Suchvolumen/Monat</th><th class='r'>Eure Position</th><th>Einschätzung</th><th>AI Overview</th><th>Quelle</th></tr></thead><tbody>" +
            n
              .map(function (e) {
                return (
                  '<tr><td>' +
                  e[1] +
                  "</td><td class='r'>" +
                  e[2] +
                  "</td><td class='r'>" +
                  e[3] +
                  '</td><td>' +
                  (e[4] ? $(e[4][0], e[4][1]) : '') +
                  '</td><td' +
                  ('Ja' === e[5] ? " style='color:var(--tx);font-weight:600'" : '') +
                  '>' +
                  e[5] +
                  '</td><td>' +
                  e[6] +
                  '</td></tr>'
                );
              })
              .join('') +
            '</tbody></table></div>'
        : '';
    }).join('');
  }
  function be() {
    var e = T.map(function (e) {
        var t = D[e[0]],
          n = t.filter(function (e) {
            return e[1] > 0;
          }).length,
          a = Math.round((n / t.length) * 100);
        return (
          "<div class='z68'><p class='mu z69'>" +
          e[1] +
          "</p><div class='bw' style='display:flex'><span style='display:block;height:100%;width:" +
          a +
          "%;background:var(--gr)'></span><span style='display:block;height:100%;width:" +
          (100 - a) +
          "%;background:var(--rd)'></span></div><p class='mu z70'>" +
          (n ? n + ' von ' + t.length + ' verlinkt' : 'Eigene Domain nicht sichtbar') +
          '</p></div>'
        );
      }).join(''),
      t = T.map(function (e) {
        var t = D[e[0]]
          .map(function (t, n) {
            var s = e[0] + n,
              i = M.ge === s,
              r =
                "<tr class='k' data-ge='" +
                s +
                "'><td class='z71'>" +
                (i ? '▾' : '▸') +
                "</td><td><span style='display:inline-block;width:8px;height:8px;margin-right:6px;background:" +
                (t[1] > 0 ? 'var(--gr)' : 'var(--rd)') +
                "'></span>" +
                t[0] +
                '</td><td>' +
                (function (e) {
                  for (var t = ['#A99CE0', '#c98e2a', '#5aacd2', '#de5b50', '#4ec68a', '#B7CAC6'], n = '', a = 0; a < e; a++)
                    n += pe(t[a % 6]);
                  return n;
                })(Math.min(5, 2 + (n % 4))) +
                "</td><td class='z3'>" +
                (t[1] > 0 ? t[1] + '/8 verlinkt' : 'nicht sichtbar') +
                "</td><td class='z3'>" +
                $(t[3], '#c98e2a') +
                (t[2] >= 0 ? "<br><span class='mu' style='font-size:11px'>" + j[t[2]].n + '</span>' : '') +
                "</td><td class='r'>×</td></tr>";
            return (
              r +
              (i
                ? "<tr><td colspan='6'><div class='ex'>" +
                  te('Rolle (ändert den Prompt nicht, der Verlauf bleibt)', 'margin:0 0 4px') +
                  "<div class='ch' style='margin:0 0 10px'><span class='me'>" +
                  j[0].n +
                  '</span><span>' +
                  j[1].n +
                  "</span><span>Keine Rolle</span></div><div class='z72'><span class='mu sm'>ZEITRAUM BIS</span><span class='chp on'>" +
                  H(0) +
                  "</span><span class='chp'>" +
                  H(7) +
                  "</span><span class='chp'>" +
                  H(14) +
                  "</span></div><div class='z73'><span class='chp on'>ChatGPT (8)</span><span class='chp'>Gemini (8)</span></div><div class='rs'><p class='z74'>ChatGPT: 8 Läufe · eure Domain in 5 von 8 verlinkt</p><div class='ks' style='align-items:center'><span class='mu sm'>IN JEDEM LAUF VERLINKT</span><span class='kc'>" +
                  z +
                  " <b>8/8</b></span></div><div class='ks' style='align-items:center'><span class='mu sm'>NUR IN EINZELNEN LÄUFEN</span><span class='kc own'>" +
                  w +
                  " <b>5/8</b></span><span class='kc z75'>" +
                  o +
                  " <b>3/8</b></span></div><p class='hint' style='margin-top:8px'>Jeder Lauf ist eine unabhängige Abfrage derselben Frage. Unterschiede zwischen den Läufen sind normal. Belastbar sind Quellen, die immer wieder auftauchen.</p></div><div class='z76'><span class='mu sm'>EINZELNE ANTWORTEN</span><span class='chp on'>Lauf 1 · " +
                  H(0) +
                  " ✓</span><span class='chp'>Lauf 2 · " +
                  H(0) +
                  "</span><span class='chp'>Lauf 3 · " +
                  H(1) +
                  " ✓</span></div><p class='mu sm z2'>✓ verlinkt (Position 2) · aktiv empfohlen</p>" +
                  te('Fan-out-Queries dieses Laufs', 'margin:8px 0 4px') +
                  "<div class='fc'><span>intelligente dokumentenverarbeitung definition</span><span>idp software deutschland</span><span>dokumentenverarbeitung ki unterschied ocr</span></div>" +
                  te('Antwort (Auszug)', 'margin:8px 0 4px') +
                  "<p class='z77'>Intelligente " +
                  a +
                  ' liest Dokumente wie Rechnungen oder Formulare automatisch aus, ordnet Inhalte zu und übergibt sie an Folgesysteme. Typische Einsatzfelder sind Buchhaltung und Posteingang …</p>' +
                  te('Verlinkte Quellen (3)', 'margin:8px 0 4px') +
                  "<div class='z78'><span>" +
                  pe('#A99CE0') +
                  z +
                  "</span><span class='z79'>" +
                  pe('#A9C9C4') +
                  w +
                  ' (eure Domain)</span><span>' +
                  pe('#de5b50') +
                  o +
                  " <span class='z80'>Wettbewerber</span></span></div></div></td></tr>"
                : '')
            );
          })
          .join('');
        return (
          "<div class='gp' style='--c:" +
          e[2] +
          "'>" +
          e[1] +
          "</div><div class='tw'><table style='min-width:640px'><thead><tr><th></th><th>Prompt</th><th>Verlinkte Quellen</th><th>Verlinkt</th><th>Typ / Rolle</th><th></th></tr></thead><tbody>" +
          t +
          '</tbody></table></div>'
        );
      }).join(''),
      n = [
        ['Welche Software zur Belegerfassung bindet DATEV an?', 'Angelehnt an eine People-Also-Ask-Frage'],
        ['Wie sicher ist die automatische Verarbeitung von Rechnungen?', 'Aus dem Themenkontext abgeleitet, nicht aus Suchdaten'],
      ]
        .map(function (e) {
          return (
            "<div class='rr'><div>" +
            e[0] +
            "<div class='ch'><span class='z81'>KI-Vorschlag · nicht gemessen</span><span>" +
            e[1] +
            "</span></div></div><span class='sel'>Phase wählen … ▾</span><span class='btn'>Zum Set hinzufügen</span><span class='mu'>×</span></div>"
          );
        })
        .join('');
    return (
      te('Prompts nach Phase', 'margin-top:4px') +
      "<div class='ch' style='margin-bottom:10px'><span class='me'>Alle</span>" +
      j
        .map(function (e) {
          return '<span>' + e.n + '</span>';
        })
        .join('') +
      '</div>' +
      te('Sichtbarkeit über die Journey-Phasen', 'margin:6px 0 8px') +
      "<div class='z82'>" +
      e +
      "</div><div class='z83'><span class='lbl z84'>Eigenen Prompt hinzufügen</span><span class='mu sm'>" +
      k +
      ' von 24 Prompts aktiv, noch ' +
      (24 - k) +
      " frei</span></div><div class='row'><span class='inp'>z.B. Welches CRO-Tool lohnt sich für B2B-SaaS?</span><span class='sel'>Erforschung ▾</span><span class='sel'>Ohne Rolle ▾</span><span class='btn'>Hinzufügen</span></div>" +
      t +
      te('Vorschläge für weitere Prompts', 'margin-top:28px') +
      "<p class='sub'>Das sind KI-Vorschläge, noch keine gemessenen Prompts. Sie fließen in keine Auswertung ein, bis ihr sie zum festen Set hinzufügt. Wählt dazu die passende Phase.</p><p class='sub z85'>Noch " +
      (24 - k) +
      ' freie Plätze.</p>' +
      n
    );
  }
  function xe(e) {
    var t = L[M.step],
      n = F.scrollTop;
    if (((F.innerHTML = O[t.v || t.k]()), (F.scrollTop = e ? n : 0), t.sc && !e)) {
      var a = F.querySelector('#jt-know');
      a && (F.scrollTop = a.getBoundingClientRect().top - F.getBoundingClientRect().top + F.scrollTop - 10);
    }
    Array.prototype.forEach.call(Q.children, function (e, t) {
      ((e.className = 'jt-step' + (t === M.step ? ' on' : '')), e.setAttribute('aria-current', t === M.step ? 'step' : 'false'));
    });
    var s = Q.children[M.step];
    s && Q.scrollWidth > Q.clientWidth && (Q.scrollLeft = s.offsetLeft - 16);
    var i = M.step === L.length - 1;
    N.innerHTML =
      "<span class='cvmk-eyebrow'>Schritt " +
      (M.step + 1) +
      ' von ' +
      L.length +
      '</span><h3>' +
      t.h +
      "</h3><div class='jt-val'><b>Mehrwert</b>" +
      t.m +
      '</div><p>' +
      t.p +
      "</p><ul class='jt-ann'>" +
      t.a
        .map(function (e, t) {
          var n = 'string' == typeof e ? '' : " data-go='" + e[1] + "'";
          return "<li data-hl='" + (t + 1) + "'" + n + '><i>' + (t + 1) + '</i><span>' + (n ? e[0] : e) + '</span></li>';
        })
        .join('') +
      '</ul>' +
      (t.x || '') +
      "<div class='jt-nav'><button type='button' class='cvmk-btn cvmk-btn-ghost' data-nav='-1'" +
      (0 === M.step ? " disabled style='opacity:.35;cursor:default'" : '') +
      '>← Zurück</button><span>Du kannst auch direkt in der App klicken</span>' +
      (i
        ? "<a class='cvmk-btn cvmk-btn-primary' href='/register'>7 Tage kostenlos testen</a>"
        : "<button type='button' class='cvmk-btn cvmk-btn-primary' data-nav='1'>Weiter →</button>") +
      '</div>';
  }
  function ye(e) {
    ((M.step = Math.max(0, Math.min(L.length - 1, e))), (M.to = ''), xe(!1));
  }
  function we(e, t) {
    var n = e.target.closest ? e.target.closest('[data-hl]') : null;
    if (n) {
      var a = F.querySelector("[data-a='" + n.getAttribute('data-hl') + "']");
      a && a.classList[t ? 'add' : 'remove']('hl');
    }
  }
})();

// Die Seiten verlinken mit data-jt-go auf einen Schritt. Seit "Wettbewerb" ein eigener Schritt ist,
// stehen die Maßnahmen einen Platz weiter hinten.
document.querySelectorAll('[data-jt-go="5"]').forEach(function (el) {
  el.setAttribute('data-jt-go', '6');
});
