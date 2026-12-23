/*
 * Seitenplaner: Rechenlogik
 *
 * Zweck: Alles, was den Stand des Planers verändert oder auswertet: Topics und
 * Seiten anlegen, Briefing-Felder setzen, Status "bereit" berechnen, eigene
 * Seitentypen, Grenzen, Export als JSON, Markdown und CSV, Einlesen von JSON.
 * Reine Logik ohne Oberfläche und ohne Speicher. Jede Funktion, die etwas
 * ändern kann, liefert { ok: true, ... } oder { ok: false, grund: '...' }.
 * Einbindung: nach planerFields.js.
 * Benötigte Webflow-Elemente: keine.
 * Ergebnis: window.CVZ_PLANNER_CORE
 * Hinweis: summary(topic, stand) braucht den Stand nur, damit Seiten mit eigenem
 * Typ richtig als "bereit" gezählt werden.
 */
(function () {
  'use strict';
  if (window._cvlyPlannerCoreInit) return;
  var F = window.CVZ_PLANNER_FIELDS;
  if (!F) return;
  window._cvlyPlannerCoreInit = true;

  var LIMITS = { pagesPerTopic: 60, linksPerTopic: 150, standBytes: 1048576 };
  var STAND_VERSION = 2;
  /* Feste Kennung für das erste Unternehmen: So ergibt die Umwandlung eines alten Standes überall dasselbe. */
  var FIRST_COMPANY = 'u1';

  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function isStr(v) { return typeof v === 'string'; }
  function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
  function blank(v) { return !isStr(v) || v.trim() === ''; }
  function fail(grund) { return { ok: false, grund: grund }; }

  function uid(prefix) {
    return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function byteLength(str) {
    var n = 0;
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80) n += 1;
      else if (c < 0x800) n += 2;
      else if (c >= 0xd800 && c <= 0xdbff) { n += 4; i++; }
      else n += 3;
    }
    return n;
  }

  function phaseLabel(id) {
    for (var i = 0; i < F.phases.length; i++) if (F.phases[i].id === id) return F.phases[i].label;
    return '';
  }
  function validPhase(id) { return id === '' || phaseLabel(id) !== ''; }
  function validAssetKind(id) {
    if (id === '') return true;
    for (var i = 0; i < F.assetKinds.length; i++) if (F.assetKinds[i].id === id) return true;
    return false;
  }
  function assetKindLabel(id) {
    for (var i = 0; i < F.assetKinds.length; i++) if (F.assetKinds[i].id === id) return F.assetKinds[i].label;
    return '';
  }

  var THESE = { id: 'these', label: 'These', type: 'longtext', required: true };
  var ASSET = { id: 'asset', label: 'Asset', type: 'asset', required: true };

  /* Typ nachschlagen: fest oder eigen. Eigene Typen haben immer These und Asset als Pflicht. */
  function typeInfo(stand, id) {
    var fixed = F.typeById(id);
    if (fixed) return { id: fixed.id, label: fixed.label, fields: fixed.fields, custom: false };
    var list = stand && Array.isArray(stand.eigene_typen) ? stand.eigene_typen : [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) {
        return { id: id, label: list[i].name, fields: [THESE, ASSET].concat(list[i].fields), custom: true };
      }
    }
    return null;
  }

  function fieldsFor(stand, page) {
    var info = page ? typeInfo(stand, page.typ) : null;
    return info ? info.fields : [];
  }

  function findTopic(stand, topicId) {
    for (var i = 0; i < stand.topics.length; i++) if (stand.topics[i].id === topicId) return stand.topics[i];
    return null;
  }
  function findPage(topic, pageId) {
    for (var i = 0; i < topic.seiten.length; i++) if (topic.seiten[i].id === pageId) return topic.seiten[i];
    return null;
  }

  function newStand() {
    return { version: STAND_VERSION, unternehmen: [{ id: FIRST_COMPANY, name: '', domain: '' }], eigene_typen: [], topics: [] };
  }

  /* Format 1 hatte genau ein Unternehmen. Alle Topics kommen darunter, sonst bleibt alles wie es ist.
     Was nicht wie Format 1 aussieht, kommt unverändert zurück und fällt danach bei der Prüfung auf. */
  function upgrade(data) {
    if (!isObj(data) || data.version !== 1 || !isObj(data.unternehmen) || Array.isArray(data.unternehmen)) return data;
    var out = {}, k;
    for (k in data) if (has(data, k)) out[k] = data[k];
    out.version = STAND_VERSION;
    out.unternehmen = [{
      id: FIRST_COMPANY,
      name: isStr(data.unternehmen.name) ? data.unternehmen.name : '',
      domain: isStr(data.unternehmen.domain) ? data.unternehmen.domain : ''
    }];
    if (Array.isArray(data.topics)) {
      out.topics = data.topics.map(function (t) {
        if (!isObj(t)) return t;
        var copy = {}, j;
        for (j in t) if (has(t, j)) copy[j] = t[j];
        copy.unternehmen_id = FIRST_COMPANY;
        return copy;
      });
    }
    return out;
  }

  function companyFor(stand, id) {
    if (!id) return stand.unternehmen[0].id;
    for (var i = 0; i < stand.unternehmen.length; i++) if (stand.unternehmen[i].id === id) return id;
    return null;
  }

  function addTopic(stand, input) {
    var name = input && isStr(input.name) ? input.name.trim() : '';
    if (!name) return fail('name');
    var company = companyFor(stand, input.unternehmen_id);
    if (!company) return fail('unternehmen');
    var topic = {
      id: uid('t'),
      unternehmen_id: company,
      name: name,
      zielgruppe: input && isStr(input.zielgruppe) ? input.zielgruppe.trim() : '',
      eingeklappt: false,
      seiten: [],
      links: []
    };
    stand.topics.push(topic);
    return { ok: true, topic: topic };
  }

  function addPage(stand, topicId, input) {
    var topic = findTopic(stand, topicId);
    if (!topic) return fail('topic');
    var typ = input && input.typ;
    if (!isStr(typ) || !typeInfo(stand, typ)) return fail('typ');
    var titel = input && isStr(input.titel) ? input.titel.trim() : '';
    if (!titel) return fail('titel');
    var eltern = input && input.eltern_id ? input.eltern_id : null;
    if (eltern !== null) {
      var parent = findPage(topic, eltern);
      if (!parent) return fail('eltern');
    }
    if (topic.seiten.length >= LIMITS.pagesPerTopic) return fail('limit_seiten');
    var page = { id: uid('p'), typ: typ, titel: titel, phase: '', eltern_id: eltern, briefing: {} };
    topic.seiten.push(page);
    return { ok: true, page: page };
  }

  function standBytes(stand) { return byteLength(JSON.stringify(stand)); }

  function setField(stand, topicId, pageId, fieldId, value) {
    var topic = findTopic(stand, topicId);
    if (!topic) return fail('topic');
    var page = findPage(topic, pageId);
    if (!page) return fail('seite');
    if (!isStr(value)) return fail('wert');

    if (fieldId === 'phase') {
      if (!validPhase(value)) return fail('phase');
      page.phase = value;
      return { ok: true };
    }
    if (fieldId === 'asset_art' && !validAssetKind(value)) return fail('asset_art');

    var known = fieldId === 'asset_art';
    F.coreFields.forEach(function (c) { if (c.id === fieldId) known = true; });
    fieldsFor(stand, page).forEach(function (c) { if (c.id === fieldId) known = true; });
    if (!known) return fail('feld');

    var had = has(page.briefing, fieldId);
    var old = page.briefing[fieldId];
    page.briefing[fieldId] = value;
    if (standBytes(stand) > LIMITS.standBytes) {
      if (had) page.briefing[fieldId] = old; else delete page.briefing[fieldId];
      return fail('limit_groesse');
    }
    return { ok: true };
  }

  /* Nur http und https, ohne Leerzeichen. Leer heißt: keine Adresse. */
  function isWebAddress(v) { return isStr(v) && /^https?:\/\/[^\s\/?#]+[^\s]*$/i.test(v) && v.length <= 500; }

  /* Setzt "Live" und die Adresse einer Seite. Fehlende Angaben bleiben unverändert. */
  function setLive(stand, topicId, pageId, input) {
    var topic = findTopic(stand, topicId);
    if (!topic) return fail('topic');
    var page = findPage(topic, pageId);
    if (!page) return fail('seite');
    var before = { status_live: page.status_live, adresse: page.adresse };
    if (input.adresse !== undefined) {
      var adresse = isStr(input.adresse) ? input.adresse.trim() : '';
      if (adresse && !isWebAddress(adresse)) return fail('adresse');
      if (adresse) page.adresse = adresse; else delete page.adresse;
    }
    if (input.live !== undefined) {
      if (input.live) page.status_live = true; else delete page.status_live;
    }
    if (standBytes(stand) > LIMITS.standBytes) {
      ['status_live', 'adresse'].forEach(function (k) {
        if (before[k] === undefined) delete page[k]; else page[k] = before[k];
      });
      return fail('limit_groesse');
    }
    return { ok: true };
  }

  function pageStatus(stand, page) {
    var b = page.briefing || {};
    if (blank(b.zielrolle) || !page.phase) return 'entwurf';
    var list = fieldsFor(stand, page);
    for (var i = 0; i < list.length; i++) {
      var fld = list[i];
      if (!fld.required) continue;
      if (blank(b[fld.id])) return 'entwurf';
      if (fld.type === 'asset' && (!b.asset_art || !validAssetKind(b.asset_art))) return 'entwurf';
    }
    return 'bereit';
  }

  function summary(topic, stand) {
    var ready = 0;
    topic.seiten.forEach(function (p) { if (pageStatus(stand || null, p) === 'bereit') ready++; });
    return { seiten: topic.seiten.length, bereit: ready };
  }

  function setPageType(stand, topicId, pageId, typ) {
    var topic = findTopic(stand, topicId);
    if (!topic) return fail('topic');
    var page = findPage(topic, pageId);
    if (!page) return fail('seite');
    if (!isStr(typ) || !typeInfo(stand, typ)) return fail('typ');
    page.typ = typ;
    return { ok: true };
  }

  function addCustomType(stand, input) {
    var name = input && isStr(input.name) ? input.name.trim() : '';
    if (!name) return fail('name');
    var fields = [];
    var given = input && Array.isArray(input.fields) ? input.fields : [];
    for (var i = 0; i < given.length; i++) {
      var label = isStr(given[i].label) ? given[i].label.trim() : '';
      if (!label) return fail('feldname');
      fields.push({ id: uid('f'), label: label, type: 'longtext', required: given[i].required === true });
    }
    var type = { id: uid('e'), name: name, fields: fields };
    stand.eigene_typen.push(type);
    return { ok: true, type: type };
  }

  function removeCustomField(stand, typeId, fieldId) {
    if (fieldId === 'these' || fieldId === 'asset') return fail('fest');
    for (var i = 0; i < stand.eigene_typen.length; i++) {
      var t = stand.eigene_typen[i];
      if (t.id !== typeId) continue;
      for (var j = 0; j < t.fields.length; j++) {
        if (t.fields[j].id === fieldId) { t.fields.splice(j, 1); return { ok: true }; }
      }
      return fail('feld');
    }
    return fail('typ');
  }

  function topicImpact(stand, topicId) {
    var t = findTopic(stand, topicId);
    return t ? { seiten: t.seiten.length, links: t.links.length } : { seiten: 0, links: 0 };
  }
  /* Zahlen für die Frage vor dem Löschen einer Seite: Links, die mit verschwinden, und Unterseiten. */
  function pageImpact(stand, topicId, pageId) {
    var topic = findTopic(stand, topicId);
    var r = { links: 0, unterseiten: 0 };
    if (!topic || !findPage(topic, pageId)) return r;
    topic.links.forEach(function (l) { if (l.von === pageId || l.zu === pageId) r.links++; });
    topic.seiten.forEach(function (p) { if (p.eltern_id === pageId) r.unterseiten++; });
    return r;
  }

  /* Löscht die Seite samt ihren Links. Unterseiten bleiben und rücken direkt unter das Topic. */
  function deletePage(stand, topicId, pageId) {
    var topic = findTopic(stand, topicId);
    if (!topic) return fail('topic');
    var page = findPage(topic, pageId);
    if (!page) return fail('seite');
    var impact = pageImpact(stand, topicId, pageId);
    topic.seiten.forEach(function (p) { if (p.eltern_id === pageId) p.eltern_id = null; });
    topic.links = topic.links.filter(function (l) { return l.von !== pageId && l.zu !== pageId; });
    topic.seiten.splice(topic.seiten.indexOf(page), 1);
    return { ok: true, links: impact.links, unterseiten: impact.unterseiten };
  }

  function standImpact(stand) {
    var r = { topics: stand.topics.length, seiten: 0, links: 0 };
    stand.topics.forEach(function (t) { r.seiten += t.seiten.length; r.links += t.links.length; });
    return r;
  }
  function deleteTopic(stand, topicId) {
    for (var i = 0; i < stand.topics.length; i++) {
      if (stand.topics[i].id === topicId) { stand.topics.splice(i, 1); return { ok: true }; }
    }
    return fail('topic');
  }

  /* Beispiel oder fremdes Topic als zusätzliches Topic anhängen, mit neuen Kennungen. */
  function appendTopic(stand, source, companyId) {
    if (!isObj(source) || !Array.isArray(source.seiten) || !Array.isArray(source.links)) return fail('format');
    if (source.seiten.length > LIMITS.pagesPerTopic) return fail('limit_seiten');
    if (source.links.length > LIMITS.linksPerTopic) return fail('limit_links');
    var company = companyFor(stand, companyId);
    if (!company) return fail('unternehmen');
    var map = {};
    source.seiten.forEach(function (p) { map[p.id] = uid('p'); });
    var topic = {
      id: uid('t'),
      unternehmen_id: company,
      name: source.name,
      zielgruppe: source.zielgruppe || '',
      eingeklappt: false,
      seiten: source.seiten.map(function (p) {
        var kopie = {
          id: map[p.id], typ: p.typ, titel: p.titel, phase: p.phase || '',
          eltern_id: p.eltern_id && map[p.eltern_id] ? map[p.eltern_id] : null,
          briefing: JSON.parse(JSON.stringify(p.briefing || {}))
        };
        if (typeof p.x === 'number' && isFinite(p.x) && typeof p.y === 'number' && isFinite(p.y)) { kopie.x = p.x; kopie.y = p.y; }
        return kopie;
      }),
      links: source.links.map(function (l) {
        return { id: uid('l'), von: map[l.von], zu: map[l.zu], ankertext: l.ankertext, grund: l.grund };
      })
    };
    stand.topics.push(topic);
    if (standBytes(stand) > LIMITS.standBytes) { stand.topics.pop(); return fail('limit_groesse'); }
    return { ok: true, topic: topic };
  }

  function exportJson(stand) { return JSON.stringify(stand, null, 2); }

  function validCustomTypes(list) {
    if (!Array.isArray(list)) return false;
    for (var i = 0; i < list.length; i++) {
      var t = list[i];
      if (!isObj(t) || !isStr(t.id) || !isStr(t.name) || !Array.isArray(t.fields)) return false;
      for (var j = 0; j < t.fields.length; j++) {
        var fl = t.fields[j];
        if (!isObj(fl) || !isStr(fl.id) || !isStr(fl.label) || typeof fl.required !== 'boolean') return false;
      }
    }
    return true;
  }

  function validTopic(topic, stand, seen) {
    if (!isObj(topic) || !isStr(topic.id) || !isStr(topic.name)) return false;
    if (!Array.isArray(topic.seiten) || !Array.isArray(topic.links)) return false;
    var ids = {};
    var i;
    for (i = 0; i < topic.seiten.length; i++) {
      var p = topic.seiten[i];
      if (!isObj(p) || !isStr(p.id) || !isStr(p.titel) || !isStr(p.typ)) return false;
      if (ids[p.id] || seen[p.id]) return false;
      if (!typeInfo(stand, p.typ)) return false;
      if (!isStr(p.phase) || !validPhase(p.phase)) return false;
      if (has(p, 'x') !== has(p, 'y')) return false;
      if (has(p, 'x') && !(typeof p.x === 'number' && isFinite(p.x) && typeof p.y === 'number' && isFinite(p.y))) return false;
      if (!isObj(p.briefing)) return false;
      if (has(p, 'status_live') && typeof p.status_live !== 'boolean') return false;
      if (has(p, 'adresse') && !isWebAddress(p.adresse)) return false;
      for (var k in p.briefing) if (has(p.briefing, k) && !isStr(p.briefing[k])) return false;
      ids[p.id] = true; seen[p.id] = true;
    }
    for (i = 0; i < topic.seiten.length; i++) {
      var q = topic.seiten[i];
      if (q.eltern_id === null) continue;
      if (!isStr(q.eltern_id) || !ids[q.eltern_id] || q.eltern_id === q.id) return false;
      var steps = 0, cur = q;
      while (cur && cur.eltern_id !== null) {
        if (++steps > topic.seiten.length) return false;
        var next = null;
        for (var m = 0; m < topic.seiten.length; m++) if (topic.seiten[m].id === cur.eltern_id) next = topic.seiten[m];
        cur = next;
      }
    }
    var linkIds = {};
    for (i = 0; i < topic.links.length; i++) {
      var l = topic.links[i];
      if (!isObj(l) || !isStr(l.id) || linkIds[l.id]) return false;
      if (!ids[l.von] || !ids[l.zu] || !isStr(l.ankertext) || !isStr(l.grund)) return false;
      linkIds[l.id] = true;
    }
    return true;
  }

  function validCompanies(list) {
    if (!Array.isArray(list) || !list.length) return null;
    var ids = {};
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (!isObj(c) || !isStr(c.id) || !c.id || ids[c.id] || !isStr(c.name) || !isStr(c.domain)) return null;
      ids[c.id] = true;
    }
    return ids;
  }

  function importJson(text) {
    var data;
    try { data = JSON.parse(text); } catch (e) { return fail('kein_json'); }
    data = upgrade(data);
    if (!isObj(data) || data.version !== STAND_VERSION) return fail('version');
    var companies = validCompanies(data.unternehmen);
    if (!companies || !validCustomTypes(data.eigene_typen) || !Array.isArray(data.topics)) return fail('format');
    var seen = {}, topicIds = {};
    for (var i = 0; i < data.topics.length; i++) {
      if (!validTopic(data.topics[i], data, seen)) return fail('format');
      if (!has(companies, data.topics[i].unternehmen_id)) return fail('format');
      if (topicIds[data.topics[i].id]) return fail('format');
      topicIds[data.topics[i].id] = true;
    }
    for (var a = 0; a < data.topics.length; a++) {
      if (data.topics[a].seiten.length > LIMITS.pagesPerTopic) return fail('limit_seiten');
    }
    for (var b = 0; b < data.topics.length; b++) {
      if (data.topics[b].links.length > LIMITS.linksPerTopic) return fail('limit_links');
    }
    if (standBytes(data) > LIMITS.standBytes) return fail('limit_groesse');
    return { ok: true, stand: data };
  }

  /* Seiten in Baumreihenfolge: Pillar Page, dann ihre Unterseiten. */
  function walk(topic) {
    var out = [], byParent = {}, ids = {};
    topic.seiten.forEach(function (p) { ids[p.id] = true; });
    topic.seiten.forEach(function (p) {
      var k = p.eltern_id && ids[p.eltern_id] ? p.eltern_id : '';
      (byParent[k] = byParent[k] || []).push(p);
    });
    (function add(k, depth) {
      (byParent[k] || []).forEach(function (p) { out.push({ page: p, depth: depth }); add(p.id, depth + 1); });
    })('', 0);
    return out;
  }

  function oneLine(v) { return String(v).replace(/\r?\n/g, '\n  '); }

  function assetText(b) {
    if (blank(b.asset) || !b.asset_art) return 'offen';
    return 'Art: ' + assetKindLabel(b.asset_art) + '. ' + oneLine(b.asset.trim());
  }

  function exportMarkdown(stand, topicId) {
    var topic = findTopic(stand, topicId);
    if (!topic) return '';
    var lines = ['# ' + topic.name, ''];
    if (topic.zielgruppe) lines.push('Zielgruppe: ' + topic.zielgruppe, '');
    walk(topic).forEach(function (n) {
      var p = n.page, b = p.briefing || {};
      var info = typeInfo(stand, p.typ);
      var hashes = '######'.slice(0, Math.min(n.depth + 2, 6));
      lines.push(hashes + ' ' + p.titel);
      lines.push('- **Typ:** ' + (info ? info.label : 'unbekannt'));
      lines.push('- **Status:** ' + (p.status_live ? 'Live' : (pageStatus(stand, p) === 'bereit' ? 'bereit' : 'Entwurf')));
      if (p.adresse) lines.push('- **Adresse:** ' + p.adresse);
      lines.push('- **Journey-Phase:** ' + (phaseLabel(p.phase) || 'offen'));
      F.coreFields.forEach(function (c) {
        if (c.id === 'phase') return;
        lines.push('- **' + c.label + ':** ' + (blank(b[c.id]) ? 'offen' : oneLine(b[c.id].trim())));
      });
      fieldsFor(stand, p).forEach(function (fl) {
        var val = fl.type === 'asset' ? assetText(b) : (blank(b[fl.id]) ? 'offen' : oneLine(b[fl.id].trim()));
        lines.push('- **' + fl.label + (fl.required ? ' (Pflicht)' : '') + ':** ' + val);
      });
      lines.push('');
    });
    return lines.join('\n');
  }

  function csvCell(v) {
    var s = String(v);
    if (/^[=+\-@]/.test(s)) s = "'" + s;
    if (/[;"\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function exportCsv(stand, topicId) {
    var topic = findTopic(stand, topicId);
    if (!topic) return '';
    var titles = {};
    topic.seiten.forEach(function (p) { titles[p.id] = p.titel; });
    var rows = [['Titel', 'Typ', 'Phase', 'Übergeordnete Seite', 'Status', 'Eingehende Links', 'Ausgehende Links']];
    walk(topic).forEach(function (n) {
      var p = n.page, inc = 0, out = 0;
      topic.links.forEach(function (l) { if (l.zu === p.id) inc++; if (l.von === p.id) out++; });
      var info = typeInfo(stand, p.typ);
      rows.push([
        p.titel, info ? info.label : 'unbekannt', phaseLabel(p.phase),
        p.eltern_id ? (titles[p.eltern_id] || '') : '',
        p.status_live ? 'Live' : (pageStatus(stand, p) === 'bereit' ? 'Bereit' : 'Entwurf'), inc, out
      ]);
    });
    return '﻿' + rows.map(function (r) { return r.map(csvCell).join(';'); }).join('\n') + '\n';
  }

  window.CVZ_PLANNER_CORE = {
    LIMITS: LIMITS,
    newStand: newStand,
    upgrade: upgrade,
    uid: uid,
    addTopic: addTopic,
    addPage: addPage,
    setField: setField,
    setLive: setLive,
    pageStatus: pageStatus,
    summary: summary,
    setPageType: setPageType,
    fieldsFor: fieldsFor,
    addCustomType: addCustomType,
    removeCustomField: removeCustomField,
    topicImpact: topicImpact,
    deleteTopic: deleteTopic,
    pageImpact: pageImpact,
    deletePage: deletePage,
    standImpact: standImpact,
    appendTopic: appendTopic,
    exportJson: exportJson,
    importJson: importJson,
    exportMarkdown: exportMarkdown,
    exportCsv: exportCsv,
    byteLength: byteLength
  };
})();
