/*
 * Videoblock (.cz-video): eigener Startknopf und Messung von Start, Fortschritt und Ende.
 * Einbindung: Webflow-Embed mit dem HTML, dazu video.css und dieses Skript mit defer.
 */
(function () {
  if (window.__czVideo) return;
  window.__czVideo = true;
  function track(name, v, extra) {
    var p = Object.assign({ video_title: v.dataset.title || '', video_url: v.currentSrc || v.src }, extra || {});
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({ event: name }, p));
  }
  function init() {
    document.querySelectorAll('.cz-video').forEach(function (box) {
      var v = box.querySelector('video'),
        btn = box.querySelector('.cz-video__play');
      if (!v || !btn) return;
      v.controls = false;
      var sent = {};
      v.addEventListener('play', function () {
        if (!sent.s) {
          sent.s = 1;
          track('video_start', v);
        }
      });
      v.addEventListener('timeupdate', function () {
        if (!v.duration) return;
        var pct = (v.currentTime / v.duration) * 100;
        [25, 50, 75, 90].forEach(function (m) {
          if (pct >= m && !sent[m]) {
            sent[m] = 1;
            track('video_progress', v, { video_percent: m });
          }
        });
      });
      v.addEventListener('ended', function () {
        if (!sent.e) {
          sent.e = 1;
          track('video_complete', v);
        }
      });
      btn.addEventListener('click', function () {
        box.classList.add('is-playing');
        v.controls = true;
        v.play();
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
