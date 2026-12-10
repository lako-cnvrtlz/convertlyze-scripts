/**
 * Convertlyze - Antworttexte nach Bedarf laden (KI-Sichtbarkeits-Tracker)
 * https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/answer-loader.js
 *
 * Zweck (SPEC-035, AK-34): Die Antwortliste einer Kernfrage zeigt alle Antworten der letzten Wochen. Mit zwei
 * Formulierungen je Kernfrage sind das doppelt so viele wie früher. Damit das Aufklappen schnell bleibt, kommt die
 * Liste zuerst ohne Antworttexte (citations?light=1). Die angesehene Antwort und ihre Nachbarn lädt dieses Skript
 * sofort nach, danach die übrigen Texte im Hintergrund in Paketen zu 20. Erst dann stimmen auch Zählungen über alle
 * Antworttexte (zum Beispiel "Marken je Antwort"). Der Tracker zeichnet nach jedem fertigen Schritt neu.
 *
 * Einbinden (Webflow, vor </body>, VOR dem Tracker-Skript journeyagentapp.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/answer-loader.js"></script>
 *
 * Benötigte Webflow-Elemente: keine. Fehlt dieses Skript, lädt der Tracker die Antworten wie bisher (mit Text).
 *
 * Schnittstelle (window.CvzAnswerLoader):
 *   citationsUrl(topicId, promptId)                       Adresse der leichten Antwortliste
 *   isPending(run)                                        true, solange der Text dieser Antwort fehlt
 *   ensure(apiFetch, topicId, promptId, data, run, onDone) lädt den Text der Antwort, ihrer Nachbarn und danach den Rest
 */
(function () {
  'use strict';
  if (window._cvzAnswerLoaderInit) return;
  window._cvzAnswerLoaderInit = true;

  var BATCH = 20;
  var FIELDS = ['answer_markdown', 'fan_out_queries', 'retrieved_not_cited'];
  var inFlight = {};     // run_id -> true, solange angefragt
  var background = {};   // Thema|Kernfrage -> true, solange der Hintergrund lädt

  function citationsUrl(topicId, promptId) {
    return '/topics/' + encodeURIComponent(topicId) + '/prompts/' + encodeURIComponent(promptId) + '/citations?light=1';
  }

  function isPending(run) {
    return !!(run && run.lazy);
  }

  function byDate(runs) {
    return runs.slice().sort(function (a, b) { return new Date(a.collected_at) - new Date(b.collected_at); });
  }

  function allRuns(data) {
    return ((data && data.chat_gpt) || []).concat((data && data.gemini) || []);
  }

  function fetchBatch(apiFetch, topicId, promptId, runs) {
    var todo = runs.filter(function (r) { return isPending(r) && !inFlight[r.run_id]; });
    if (!todo.length) return Promise.resolve(false);
    todo.forEach(function (r) { inFlight[r.run_id] = true; });
    var url = '/topics/' + encodeURIComponent(topicId) + '/prompts/' + encodeURIComponent(promptId) + '/answers?ids=' +
      encodeURIComponent(todo.map(function (r) { return r.run_id; }).join(','));
    return Promise.resolve()
      .then(function () { return apiFetch(url); })
      .then(function (resp) {
        var answers = (resp && resp.answers) || {};
        todo.forEach(function (r) {
          var a = answers[r.run_id];
          if (!a) return;
          FIELDS.forEach(function (f) { r[f] = a[f]; });
          r.lazy = false;
        });
        return true;
      })
      .catch(function (e) {
        if (window.console) console.warn('[CVZ Visibility] Antworttexte nicht ladbar:', e);
        return false;
      })
      .then(function (ok) {
        todo.forEach(function (r) { delete inFlight[r.run_id]; });
        return ok;
      });
  }

  function loadRest(apiFetch, topicId, promptId, data, onDone) {
    var k = topicId + '|' + promptId;
    if (background[k]) return;
    background[k] = true;
    function next() {
      var rest = allRuns(data).filter(function (r) { return isPending(r) && !inFlight[r.run_id]; });
      if (!rest.length) {
        delete background[k];
        if (typeof onDone === 'function') onDone();
        return;
      }
      fetchBatch(apiFetch, topicId, promptId, rest.slice(0, BATCH)).then(function (ok) {
        if (!ok) { delete background[k]; return; }   // bei einem Fehler nicht endlos weiter versuchen
        next();
      });
    }
    next();
  }

  function ensure(apiFetch, topicId, promptId, data, run, onDone) {
    if (typeof apiFetch !== 'function' || !isPending(run) || inFlight[run.run_id]) return;
    var engineRuns = byDate(((data && data.chat_gpt) || []).indexOf(run) !== -1 ? data.chat_gpt : ((data && data.gemini) || []));
    var i = engineRuns.indexOf(run);
    var first = [run, engineRuns[i - 1], engineRuns[i + 1]].filter(Boolean);
    fetchBatch(apiFetch, topicId, promptId, first).then(function (ok) {
      if (typeof onDone === 'function') onDone();
      if (ok) loadRest(apiFetch, topicId, promptId, data, onDone);
    });
  }

  window.CvzAnswerLoader = { citationsUrl: citationsUrl, isPending: isPending, ensure: ensure };
})();
