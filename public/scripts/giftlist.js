/* Weihnachtsmann-Store: Geschenkliste (nur im Browser, localStorage). Kein Backend, keine Konten.
   Sicherheit: Links aus Teilen-Links und Sicherungen werden geprüft (nur /go/… oder https://), siehe safeHref/clean. */
(function () {
  'use strict';
  var KEY = 'weihnachtsmann.geschenkliste.v1';
  var PAGE = '/meine-geschenkliste/';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var uid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };
  var money = function (n) { return Number(n).toLocaleString('de-DE', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
  var num = function (v) { var n = parseFloat(String(v).replace(',', '.')); return isFinite(n) && n >= 0 ? n : null; };

  /* Nur eigene /go/-Links oder https-Adressen zulassen (blockt javascript: usw. aus manipulierten Links/Sicherungen). */
  var safeHref = function (h) { h = String(h || '').trim(); return /^\/go\/[a-z0-9-]+\/?$/i.test(h) || /^https:\/\//i.test(h) ? h : ''; };
  var clean = function (d) {
    d.items.forEach(function (it) { it.href = safeHref(it.href); it.price = num(it.price); it.priceFrom = num(it.priceFrom); it.personId = String(it.personId).replace(/[^a-z0-9_-]/gi, ''); });
    d.people.forEach(function (p) { p.id = String(p.id).replace(/[^a-z0-9_-]/gi, ''); p.budget = num(p.budget); });
    return d;
  };
  function empty() { return { version: 1, people: [], items: [] }; }
  function valid(d) { return d && Array.isArray(d.people) && Array.isArray(d.items); }
  var STATUSES = ['todo', 'ordered', 'wrapped'];
  var STATUS_LABEL = { todo: 'Noch besorgen', ordered: 'Bestellt', wrapped: 'Verpackt' };
  function migrate(d) { d.items.forEach(function (it) { if (STATUSES.indexOf(it.status) < 0) it.status = 'todo'; }); return d; }
  function load() { try { var d = JSON.parse(localStorage.getItem(KEY)); if (valid(d)) return clean(migrate(d)); } catch (e) {} return empty(); }
  var done = function (it) { return it.status === 'ordered' || it.status === 'wrapped'; };
  var storageOK = true;
  function save(d) {
    d.updated = new Date().toISOString();
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { storageOK = false; toast('Dein Browser lässt das Speichern der Liste gerade nicht zu (privater Modus?).'); }
    updateCount(d);
  }
  function updateCount(d) {
    var n = (d || load()).items.length;
    $$('[data-gl-count]').forEach(function (el) { el.textContent = n; el.classList.toggle('has-items', n > 0); });
  }
  var toastTimer;
  function toast(html) {
    var t = $('[data-gl-toast]'); if (!t) return;
    t.innerHTML = html; t.hidden = false; clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 5000);
  }
  function addPerson(d, name, rel, budget) {
    var p = { id: uid(), name: String(name).trim().slice(0, 60), relation: rel || 'Familie', budget: num(budget), notes: '' };
    d.people.push(p); return p;
  }

  /* ---------- Dialog „Auf die Geschenkliste“ (jede Seite) ---------- */
  var current = null;
  function openDialog(btn) {
    var dlg = $('#gl-dialog'); if (!dlg) return;
    current = { pid: btn.dataset.pid, name: btn.dataset.name, brand: btn.dataset.brand, price: num(btn.dataset.price), priceFrom: num(btn.dataset.from), href: btn.dataset.href };
    var d = load();
    $('[data-gl-product]', dlg).innerHTML = '<strong>' + esc(current.name) + '</strong><br><span>' + esc(current.brand) + ' · ' +
      (current.price != null ? money(current.price) : current.priceFrom != null ? 'ab ' + money(current.priceFrom) : 'Preis offen') + '</span>';
    var fs = $('[data-gl-people]', dlg);
    fs.innerHTML = '<legend>Für wen ist das Geschenk?</legend>' + (d.people.length ? d.people.map(function (p, i) {
      var has = d.items.some(function (it) { return it.personId === p.id && it.pid === current.pid; });
      return '<label class="gl-person-opt"><input type="radio" name="person" value="' + esc(p.id) + '"' + (i === d.people.length - 1 ? ' checked' : '') + '> <span><strong>' + esc(p.name) + '</strong> <small>' + esc(p.relation) + (has ? ' · steht schon drauf' : '') + '</small></span></label>';
    }).join('') : '<p class="small">Noch niemand auf deiner Liste. Lege unten die erste Person an.</p>');
    $('#gl-add-form').reset();
    $('[data-gl-newperson]', dlg).open = !d.people.length;
    $('[data-gl-error]', dlg).hidden = true;
    var radios = $$('input[name=person]', dlg); if (radios.length) radios[radios.length - 1].checked = true;
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  }
  function closeDialog() { var dlg = $('#gl-dialog'); if (dlg) { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); } }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('.add-to-list');
    if (btn) { e.preventDefault(); openDialog(btn); return; }
    if (e.target.closest && e.target.closest('[data-gl-cancel]')) { e.preventDefault(); closeDialog(); }
  });
  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'gl-add-form') return;
    e.preventDefault();
    var f = e.target, d = load(), personId = null;
    var newName = (f.newName.value || '').trim();
    if (newName) personId = addPerson(d, newName, f.newRel.value, f.newBudget.value).id;
    else { var r = f.querySelector('input[name=person]:checked'); if (r) personId = r.value; }
    if (!personId || !current) { $('[data-gl-error]').hidden = false; return; }
    var person = d.people.filter(function (p) { return p.id === personId; })[0];
    var dup = d.items.some(function (it) { return it.personId === personId && it.pid === current.pid; });
    if (!dup) d.items.push({ id: uid(), personId: personId, pid: current.pid, name: current.name, brand: current.brand, price: current.price, priceFrom: current.priceFrom, href: safeHref(current.href), status: 'todo', note: '' });
    save(d); closeDialog();
    if (storageOK) toast((dup ? 'Steht schon auf der Liste von ' : 'Gemerkt für ') + '<strong>' + esc(person.name) + '</strong> ✓ <a href="' + PAGE + '">Zur Geschenkliste</a>');
    if ($('[data-gl-list]')) render();
  });

  /* ---------- Seite „Meine Geschenkliste“ ---------- */
  var shared = null;
  function readShared() {
    var m = location.hash.match(/share=([^&]+)/); if (!m) return null;
    try {
      var json = decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))));
      var s = JSON.parse(json);
      return clean({ version: 1,
        people: (s.p || []).map(function (p) { return { id: p[0], name: String(p[1] || '').slice(0, 60), relation: String(p[2] || '').slice(0, 40), budget: p[3], notes: '' }; }),
        items: (s.i || []).map(function (it) { return { id: uid(), personId: it[0], pid: String(it[1] || ''), name: String(it[2] || '').slice(0, 120), brand: String(it[3] || '').slice(0, 80), price: it[4], priceFrom: it[5], href: it[6], status: STATUSES.indexOf(it[7]) > -1 ? it[7] : 'todo', note: String(it[8] || '').slice(0, 500) }; }) });
    } catch (e) { return null; }
  }
  function shareLink(d) {
    var s = { p: d.people.map(function (p) { return [p.id, p.name, p.relation, p.budget]; }),
      i: d.items.map(function (it) { return [it.personId, it.pid, it.name, it.brand, it.price, it.priceFrom, it.href, it.status, it.note]; }) };
    var b64 = btoa(unescape(encodeURIComponent(JSON.stringify(s)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return location.origin + PAGE + '#share=' + b64;
  }
  function totals(d, personId) {
    var its = d.items.filter(function (it) { return it.personId === personId; });
    var known = 0, tbd = 0, bought = 0;
    its.forEach(function (it) { if (it.price != null) known += it.price; else tbd++; if (done(it)) bought++; });
    return { items: its, known: known, tbd: tbd, bought: bought };
  }
  function stat(v, l) { return '<div class="gl-stat"><span class="v">' + esc(v) + '</span><span class="l">' + esc(l) + '</span></div>'; }
  function render() {
    var list = $('[data-gl-list]'); if (!list) return;
    var d = shared || load(), ro = !!shared;
    $('[data-gl-shared]').hidden = !ro;
    $('[data-gl-addperson]').hidden = ro;
    $$('[data-gl-share],[data-gl-clear],[data-gl-export],[data-gl-importbtn]').forEach(function (b) { b.hidden = ro; });
    $('[data-gl-empty]').hidden = d.people.length > 0;
    var all = d.items.reduce(function (a, it) { if (it.price != null) a.known += it.price; else a.tbd++; if (done(it)) a.bought++; if (it.status === 'wrapped') a.wrapped++; return a; }, { known: 0, tbd: 0, bought: 0, wrapped: 0 });
    var budgetSum = d.people.reduce(function (a, p) { return a + (p.budget || 0); }, 0);
    $('[data-gl-summary]').innerHTML = d.people.length ? '<div class="gl-stats">' +
      stat(d.people.length, d.people.length === 1 ? 'Person' : 'Personen') + stat(d.items.length, d.items.length === 1 ? 'Idee' : 'Ideen') +
      stat(all.bought + ' / ' + d.items.length, 'besorgt' + (all.wrapped ? ' (' + all.wrapped + ' verpackt)' : '')) +
      stat(money(all.known), 'bekannte Preise' + (all.tbd ? ' + ' + all.tbd + ' offen' : '')) + (budgetSum ? stat(money(budgetSum), 'Budget gesamt') : '') + '</div>' : '';
    list.innerHTML = d.people.map(function (p) {
      var t = totals(d, p.id);
      var over = p.budget != null && t.known > p.budget;
      var pct = p.budget ? Math.min(100, Math.round(t.known / p.budget * 100)) : 0;
      return '<section class="gl-person" data-person="' + esc(p.id) + '">' +
        '<header class="gl-person-head"><div><h2>' + esc(p.name) + ' <small>' + esc(p.relation) + '</small></h2>' +
        '<p class="gl-budget">' + (p.budget != null ? 'Budget: <strong>' + money(p.budget) + '</strong> · ' : 'Kein Budget · ') +
        (t.items.length ? '<strong>' + t.bought + ' von ' + t.items.length + '</strong> besorgt · ' : '') + 'Bekannte Preise: <strong>' + money(t.known) + '</strong>' + (t.tbd ? ' + ' + t.tbd + ' offen' : '') +
        (p.budget != null ? (over ? ' · <span class="over">' + money(t.known - p.budget) + ' über Budget</span>' : ' · noch ' + money(p.budget - t.known)) : '') + '</p>' +
        (p.budget ? '<div class="gl-bar' + (over ? ' is-over' : '') + '"><span style="width:' + pct + '%"></span></div>' : '') + '</div>' +
        (ro ? '' : '<div class="gl-person-actions no-print"><button class="btn btn-small btn-outline" data-act="budget">Budget ändern</button><button class="btn btn-small btn-ghost" data-act="delperson">Person entfernen</button></div>') +
        '</header>' +
        (t.items.length ? '<ul class="gl-items">' + t.items.map(function (it) {
          var priceTxt = it.price != null ? money(it.price) : (it.priceFrom != null ? 'ab ' + money(it.priceFrom) : 'Preis offen');
          var st = it.status || 'todo';
          return '<li class="gl-item status-' + st + '" data-item="' + esc(it.id) + '">' +
            '<div><p class="gl-item-name">' + esc(it.name) + '</p><p class="gl-item-meta">' + esc(it.brand || 'Eigene Idee') + ' · <strong>' + priceTxt + '</strong> · ' + STATUS_LABEL[st] + '</p>' +
            '<div class="gl-status no-print" role="group" aria-label="Stand dieses Geschenks">' + STATUSES.map(function (k) {
              return '<button type="button" class="gl-st-btn' + (k === st ? ' is-on' : '') + '" data-act="status" data-status="' + k + '" aria-pressed="' + (k === st) + '"' + (ro ? ' disabled' : '') + '>' + STATUS_LABEL[k] + '</button>';
            }).join('') + '</div>' +
            (ro ? (it.note ? '<p class="small">' + esc(it.note) + '</p>' : '') : '<label class="no-print"><span class="sr-only">Notiz</span><textarea rows="1" data-act="note" placeholder="Notiz (Größe, Farbe, wo kaufen …)">' + esc(it.note) + '</textarea></label>') +
            '<p class="print-only small">' + esc(it.note) + '</p></div>' +
            '<div class="gl-item-actions no-print">' + (it.href ? '<a class="btn btn-red btn-small" href="' + esc(it.href) + '" target="_blank" rel="sponsored nofollow noopener">Bei ' + esc(it.brand || 'der Marke') + ' ansehen ↗</a>' : '') +
            (ro ? '' : '<button class="btn btn-small btn-ghost" data-act="delitem">Entfernen</button>') + '</div></li>';
        }).join('') + '</ul>' : '<p class="gl-noitems">Noch keine Ideen. <a href="/welten/">Stöbere in den Geschenkwelten</a> und tippe auf „♥ Merken“.</p>') +
        (ro ? '' : '<form class="gl-ownidea no-print" data-act="ownidea"><label>Eigene Idee <input name="name" type="text" required maxlength="120" placeholder="z. B. Selbstgestrickter Schal"></label><label>Preis in € (optional) <input name="price" type="number" min="0" step="0.01" inputmode="decimal"></label><button class="btn btn-small btn-green" type="submit">+ Idee</button></form>') +
        '</section>';
    }).join('');
  }

  function initPage() {
    if (!$('[data-gl-list]')) return;
    shared = readShared();
    render();
    window.addEventListener('hashchange', function () { shared = readShared(); render(); });
    $('[data-gl-personform]').addEventListener('submit', function (e) {
      e.preventDefault(); var f = e.target; if (!f.name.value.trim()) return;
      var d = load(); addPerson(d, f.name.value, f.rel.value, f.budget.value); save(d); f.reset(); render();
    });
    $('[data-gl-print]').addEventListener('click', function () { window.print(); });
    $('[data-gl-share]').addEventListener('click', function () {
      var d = load(), msg = $('[data-gl-share-msg]');
      if (!d.people.length) { msg.hidden = false; msg.textContent = 'Lege zuerst eine Person an, dann kannst du die Liste teilen.'; return; }
      var url = shareLink(d);
      var ok = function () { msg.hidden = false; msg.textContent = '✓ Link kopiert. Wer den Link hat, kann diese Liste lesen. Teile ihn nur mit Menschen, denen du vertraust.'; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, function () { prompt('Diesen Link kopieren:', url); });
      else prompt('Diesen Link kopieren:', url);
    });
    $('[data-gl-export]').addEventListener('click', function () {
      var d = load(); if (!d.people.length) { toast('Deine Liste ist leer, es gibt noch nichts zu sichern.'); return; }
      var blob = new Blob([JSON.stringify({ app: 'weihnachtsmann.store Geschenkliste', exported: new Date().toISOString(), data: d }, null, 2)], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'geschenkliste-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      toast('Sicherung gespeichert ✓');
    });
    var fileIn = $('[data-gl-file]');
    $('[data-gl-importbtn]').addEventListener('click', function () { fileIn.value = ''; fileIn.click(); });
    fileIn.addEventListener('change', function () {
      var file = fileIn.files && fileIn.files[0]; if (!file) return;
      var r = new FileReader();
      r.onload = function () {
        try {
          var j = JSON.parse(r.result), d = j && j.data ? j.data : j;
          if (!valid(d)) throw new Error('bad');
          d = clean(migrate({ version: 1, people: d.people.filter(function (p) { return p && p.id && p.name; }), items: d.items.filter(function (it) { return it && it.personId && it.name; }) }));
          var cur = load();
          if (cur.people.length && !confirm('Deine jetzige Liste (' + cur.people.length + ' Personen, ' + cur.items.length + ' Ideen) durch die Sicherung (' + d.people.length + ' Personen, ' + d.items.length + ' Ideen) ersetzen?')) return;
          save(d); render(); toast('Sicherung geladen ✓');
        } catch (e) { toast('Diese Datei ist keine Sicherung einer Geschenkliste.'); }
      };
      r.readAsText(file);
    });
    $('[data-gl-clear]').addEventListener('click', function () {
      if (confirm('Die ganze Geschenkliste auf diesem Gerät löschen? Das lässt sich nicht rückgängig machen.')) { save(empty()); render(); }
    });
    $('[data-gl-import]').addEventListener('click', function () {
      if (!shared) return; var d = load();
      shared.people.forEach(function (p) {
        var np = addPerson(d, p.name + ' (geteilt)', p.relation, p.budget);
        shared.items.filter(function (it) { return it.personId === p.id; }).forEach(function (it) { d.items.push(Object.assign({}, it, { id: uid(), personId: np.id })); });
      });
      save(d); shared = null; history.replaceState(null, '', PAGE); render(); toast('In deine Geschenkliste übernommen ✓');
    });
    var list = $('[data-gl-list]');
    list.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]'); if (!b || shared || b.tagName === 'TEXTAREA' || b.tagName === 'FORM') return;
      var act = b.dataset.act, sec = b.closest('[data-person]'), d = load();
      var pid = sec && sec.dataset.person, li = b.closest('[data-item]'), iid = li && li.dataset.item;
      if (act === 'delperson') {
        var p = d.people.filter(function (x) { return x.id === pid; })[0];
        if (p && confirm(p.name + ' und alle Ideen für diese Person entfernen?')) { d.people = d.people.filter(function (x) { return x.id !== pid; }); d.items = d.items.filter(function (x) { return x.personId !== pid; }); save(d); render(); }
      } else if (act === 'budget') {
        var pp = d.people.filter(function (x) { return x.id === pid; })[0]; if (!pp) return;
        var v = prompt('Budget für ' + pp.name + ' in Euro (leer lassen = kein Budget):', pp.budget != null ? pp.budget : '');
        if (v !== null) { pp.budget = num(v); save(d); render(); }
      } else if (act === 'delitem') { d.items = d.items.filter(function (x) { return x.id !== iid; }); save(d); render(); }
      else if (act === 'status') { d.items.forEach(function (x) { if (x.id === iid) x.status = b.dataset.status; }); save(d); render(); }
    });
    var noteTimer;
    list.addEventListener('input', function (e) {
      if (shared || e.target.dataset.act !== 'note') return;
      var ta = e.target, iid = ta.closest('[data-item]').dataset.item;
      clearTimeout(noteTimer); noteTimer = setTimeout(function () { var d = load(); d.items.forEach(function (x) { if (x.id === iid) x.note = ta.value.slice(0, 500); }); save(d); }, 300);
    });
    list.addEventListener('submit', function (e) {
      if (e.target.dataset.act !== 'ownidea') return; e.preventDefault();
      var f = e.target, d = load(), pid = f.closest('[data-person]').dataset.person;
      if (!f.name.value.trim()) return;
      d.items.push({ id: uid(), personId: pid, pid: 'own-' + uid(), name: f.name.value.trim().slice(0, 120), brand: '', price: num(f.price.value), priceFrom: null, href: '', status: 'todo', note: '' });
      save(d); render();
    });
  }

  function start() { updateCount(); initPage(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
