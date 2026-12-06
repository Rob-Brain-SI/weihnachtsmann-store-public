/* Geschenk-Finder: filtert /catalog.json im Browser. Keine Cookies, kein Tracking.
   Jedes Produkt braucht recipients (Pflicht, siehe scripts/validate.mjs), sonst liefert der Finder unpassende Treffer. */
(function () {
  var form = document.querySelector('[data-gf-form]'); var cfgEl = document.getElementById('gf-config');
  if (!form || !cfgEl) return;
  var cfg = JSON.parse(cfgEl.textContent);
  var results = document.querySelector('[data-gf-results]'), grid = document.querySelector('[data-gf-grid]');
  var title = document.querySelector('[data-gf-title]'), note = document.querySelector('[data-gf-note]');
  var errEl = document.querySelector('[data-gf-error]'), shuffleBtn = document.querySelector('[data-gf-shuffle]');
  var catalog = null, loading = null, seed = 0;

  function load() {
    if (catalog) return Promise.resolve(catalog);
    if (!loading) loading = fetch('/catalog.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) { catalog = d; return d; });
    return loading;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function path(u) { try { return new URL(u, location.origin).pathname; } catch (e) { return '/'; } }
  function eur(n) { return n.toLocaleString('de-DE', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function fmtDate(iso) { return new Date(iso + 'T12:00:00Z').toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function icon(name) { var t = document.querySelector('template[data-gf-icon="' + name + '"]') || document.querySelector('template[data-gf-icon="gift"]'); return t ? t.innerHTML : ''; }
  function by(key, arr) { for (var i = 0; i < arr.length; i++) if (arr[i].key === key) return arr[i]; return null; }
  function rand(n) { var x = Math.sin(n) * 10000; return x - Math.floor(x); }
  function has(list, v) { return (list || []).indexOf(v) !== -1; }
  function any(list, set) { return (list || []).some(function (x) { return set.indexOf(x) !== -1; }); }

  function state() { var fd = new FormData(form); return { r: fd.get('r') || 'any', b: fd.get('b') || 'any', i: fd.getAll('i') }; }
  function setState(s) {
    form.querySelectorAll('input').forEach(function (el) {
      if (el.name === 'r') el.checked = el.value === s.r;
      if (el.name === 'b') el.checked = el.value === s.b;
      if (el.name === 'i') el.checked = s.i.indexOf(el.value) !== -1;
    });
  }

  function pick(s) {
    var rec = by(s.r, cfg.recipients), bud = by(s.b, cfg.budgets);
    function rOK(p) { return !rec || has(p.recipients, rec.key); }
    function iOK(p) { return !s.i.length || any(p.interests, s.i); }
    function bOK(p) {
      if (!bud) return true;
      var v = p.sortPrice; if (v == null) return false;
      return bud.max != null ? v <= bud.max : v >= bud.min;
    }
    function score(p) { var n = 0; s.i.forEach(function (k) { if (has(p.interests, k)) n++; }); return n; }
    function order(list) {
      return list.map(function (p, n) { return { p: p, k: -score(p) * 10 + (p.sortPrice == null ? 1 : 0) + (seed ? rand(seed * 1000 + n) * 4 : n / 10000) }; })
        .sort(function (a, b) { var af = (b.p.affiliate ? 1 : 0) - (a.p.affiliate ? 1 : 0); return af || a.k - b.k; }).map(function (x) { return x.p; });
    }
    var all = catalog.products, out = [], seen = {}, brandCount = {}, relaxed = false, noBudget = false;
    /* Stufen: alles passt → ohne Interessen → ohne Budget (nur wenn kein Budget-Treffer). Der Empfänger wird nie aufgeweicht. */
    var tiers = [
      function (p) { return rOK(p) && iOK(p) && bOK(p); },
      function (p) { return rOK(p) && bOK(p) && s.i.length; },
      function (p) { return rOK(p) && iOK(p) && bud; }
    ];
    for (var t = 0; t < tiers.length && out.length < 12; t++) {
      if (t > 0 && out.length >= 4) break;
      var list = order(all.filter(function (p) { return !seen[p.id] && tiers[t](p); }));
      for (var pass = 0; pass < 2 && out.length < 12; pass++) {
        list.forEach(function (p) {
          if (out.length >= 12 || seen[p.id]) return;
          if (pass === 0 && (brandCount[p.brand] || 0) >= 2) return;
          seen[p.id] = 1; brandCount[p.brand] = (brandCount[p.brand] || 0) + 1; out.push(p); if (t > 0) relaxed = true; if (t === 2) noBudget = true;
        });
      }
    }
    return { items: out, relaxed: relaxed, noBudget: noBudget, rec: rec, bud: bud };
  }

  function card(p) {
    var known = typeof p.priceEUR === 'number' || typeof p.priceFromEUR === 'number';
    var txt = typeof p.priceEUR === 'number' ? eur(p.priceEUR) : (typeof p.priceFromEUR === 'number' ? 'ab ' + eur(p.priceFromEUR) : 'Preis ansehen');
    var detail = path(p.url), buy = path(p.buyUrl);
    var mood = p.image && String(p.image).indexOf('/images/mood/') === 0;
    var art = p.image ? '<img src="' + esc(path(p.image)) + '" alt="" loading="lazy" decoding="async">' + (mood ? '<span class="pick-art-symbol">Symbolbild</span>' : '') : icon(p.art || 'gift');
    return '<li class="pick"><a class="pick-art art-' + esc(p.art || 'gift') + '" href="' + esc(detail) + '" tabindex="-1" aria-hidden="true">' + art +
      '<span class="pick-art-brand">' + esc(p.brand) + '</span><span class="pick-flag">' +
      (p.instantDelivery ? '<span class="tag tag-instant">Sofort per E-Mail</span>' : '') + (p.minimumAge ? '<span class="tag tag-age">ab ' + esc(p.minimumAge) + '</span>' : '') +
      (p.draft ? '<span class="tag tag-draft">Entwurf</span>' : '') + '</span></a>' +
      '<div class="pick-body"><p class="pick-brand">' + esc(p.brand) + '</p>' +
      '<h3 class="pick-name"><a href="' + esc(detail) + '">' + esc(p.name) + '</a></h3>' +
      '<p class="pick-why">' + esc(p.whyGift) + '</p>' +
      '<p class="pick-price"><span class="price' + (known ? '' : ' price-see') + '">' + esc(txt) + '</span>' +
      (known && p.priceCheckedAt ? '<span class="price-note">inkl. MwSt., zzgl. Versand · geprüft am ' + esc(fmtDate(p.priceCheckedAt)) + '</span>' : '') + '</p>' +
      '<div class="pick-actions"><a class="btn btn-red btn-small" href="' + esc(buy) + '" rel="sponsored nofollow noopener" target="_blank">Weiter zu ' + esc(p.brand) + ' <span aria-hidden="true">↗</span></a>' +
      '<p class="buy-note">Kauf direkt bei ' + esc(p.brand) + '. Wir verkaufen nichts.</p>' +
      '<button type="button" class="btn btn-outline btn-small add-to-list" data-pid="' + esc(p.id) + '" data-name="' + esc(p.name) + '" data-brand="' + esc(p.brand) + '"' +
      ' data-price="' + (typeof p.priceEUR === 'number' ? p.priceEUR : '') + '" data-from="' + (typeof p.priceFromEUR === 'number' ? p.priceFromEUR : '') + '" data-href="' + esc(buy) + '">♥ Merken</button>' +
      '</div></div></li>';
  }

  function run(scroll) {
    var s = state(), q = new URLSearchParams();
    if (s.r !== 'any') q.set('r', s.r); if (s.b !== 'any') q.set('b', s.b); if (s.i.length) q.set('i', s.i.join(','));
    history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : ''));
    load().then(function () {
      var res = pick(s), n = res.items.length;
      title.textContent = n ? n + (n === 1 ? ' Geschenkidee' : ' Geschenkideen') + (res.rec ? ' für: ' + res.rec.label : '') + (res.bud && !res.noBudget ? ' · ' + res.bud.label : '') : 'Dazu haben wir noch nichts Passendes';
      note.textContent = !n ? (res.bud ? 'Für dieses Budget gibt es noch keine Geschenke mit geprüftem Preis. Wähle bei Budget „Egal“, dann siehst du alle Ideen.' : 'Probier es mit weniger Interessen.')
        : res.noBudget ? 'Für dieses Budget gibt es noch zu wenige Geschenke mit geprüftem Preis. Wir zeigen deshalb auch Ideen, deren Preis du im Shop der Marke siehst.'
        : res.relaxed ? 'Nicht genug genaue Treffer. Wir haben die nächstbesten Ideen ergänzt.'
        : 'Alle Geschenke kaufst du direkt bei der Marke. Preise stehen nur dabei, wenn wir sie geprüft haben.';
      grid.innerHTML = res.items.map(card).join('');
      results.hidden = false; errEl.hidden = true; shuffleBtn.hidden = n < 4;
      if (scroll) results.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }).catch(function () { errEl.hidden = false; });
  }

  document.querySelector('[data-gf-go]').addEventListener('click', function () { seed = 0; run(true); });
  shuffleBtn.addEventListener('click', function () { seed++; run(false); });
  document.querySelector('[data-gf-reset]').addEventListener('click', function () {
    setState({ r: 'any', b: 'any', i: [] }); results.hidden = true; shuffleBtn.hidden = true; seed = 0;
    history.replaceState(null, '', location.pathname); form.scrollIntoView({ behavior: 'smooth' });
  });
  form.addEventListener('change', function () { if (!results.hidden) { seed = 0; run(false); } });
  var u = new URLSearchParams(location.search);
  if (u.has('r') || u.has('b') || u.has('i')) { setState({ r: u.get('r') || 'any', b: u.get('b') || 'any', i: (u.get('i') || '').split(',').filter(Boolean) }); run(false); }
})();
