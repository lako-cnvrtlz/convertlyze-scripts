/*
 * Seitenplaner: lokales Speichern
 *
 * Zweck: Speichert und lädt den Stand des Planers im Browser-Speicher, getrennt
 * je Konto. Der Schlüssel enthält die Formatversion und die Kennung des
 * Kontos. Es werden keine Daten an einen Server gesendet. Geladene Daten werden
 * wie eine hochgeladene Datei geprüft. Ein Fehler beim Speichern verändert
 * weder den Stand im Fenster noch den zuletzt gespeicherten Stand.
 * Einbindung: nach planerCore.js.
 * Benötigte Webflow-Elemente: keine.
 * Ergebnis: window.CVZ_PLANNER_STORE
 */
(function () {
  'use strict';
  if (window._cvlyPlannerStoreInit) return;
  var C = window.CVZ_PLANNER_CORE;
  if (!C) return;
  window._cvlyPlannerStoreInit = true;

  var KEY_PREFIX = 'cvz_planner_v2_';
  /* Eintrag im alten Format. Er wird nur noch gelesen und bleibt als Sicherung liegen. */
  var OLD_PREFIX = 'cvz_planner_v1_';

  function keyFor(memberId) {
    if (typeof memberId !== 'string' || memberId.trim() === '') return null;
    return KEY_PREFIX + memberId.trim();
  }

  /* Der Zugriff auf localStorage selbst kann einen Fehler werfen (zum Beispiel bei gesperrten Cookies). */
  function browserStorage() {
    try {
      return window.localStorage || null;
    } catch (e) {
      return null;
    }
  }

  function isQuotaError(e) {
    if (!e) return false;
    return e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22 || e.code === 1014;
  }

  function save(storage, memberId, stand) {
    var key = keyFor(memberId);
    if (!key) return { ok: false, grund: 'keine_kennung' };
    var text = JSON.stringify(stand);
    if (C.byteLength(text) > C.LIMITS.standBytes) return { ok: false, grund: 'limit_groesse' };
    if (!storage) return { ok: false, grund: 'gesperrt' };
    try {
      storage.setItem(key, text);
    } catch (e) {
      return { ok: false, grund: isQuotaError(e) ? 'speicher_voll' : 'gesperrt' };
    }
    return { ok: true };
  }

  function load(storage, memberId) {
    var key = keyFor(memberId);
    if (!key) return { ok: false, grund: 'keine_kennung' };
    if (!storage) return { ok: false, grund: 'gesperrt' };
    var raw;
    try {
      raw = storage.getItem(key);
      if (raw === null || raw === undefined) raw = storage.getItem(OLD_PREFIX + memberId.trim());
    } catch (e) {
      return { ok: false, grund: 'gesperrt' };
    }
    if (raw === null || raw === undefined) return { ok: true, stand: null };
    var r = C.importJson(raw);
    if (r.ok) return { ok: true, stand: r.stand };
    return { ok: false, grund: r.grund === 'version' ? 'version' : 'beschaedigt' };
  }

  function clearBackup(storage, memberId) {
    if (!keyFor(memberId) || !storage) return { ok: false };
    try {
      storage.removeItem(OLD_PREFIX + memberId.trim());
    } catch (e) {
      return { ok: false };
    }
    return { ok: true };
  }

  function clear(storage, memberId) {
    var key = keyFor(memberId);
    if (!key || !storage) return { ok: false };
    clearBackup(storage, memberId);
    try {
      storage.removeItem(key);
    } catch (e) {
      return { ok: false };
    }
    return { ok: true };
  }

  window.CVZ_PLANNER_STORE = {
    keyFor: keyFor,
    browserStorage: browserStorage,
    save: save,
    load: load,
    clear: clear,
    clearBackup: clearBackup
  };
})();
