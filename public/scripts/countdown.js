/* Countdown bis Heiligabend. Daten aus src/data/site.json (window.__xmas). Test: ?now=2026-12-20T10:00 */
(function () {
  var el = document.querySelector('[data-countdown]'); var x = window.__xmas; if (!el || !x) return;
  var q = new URLSearchParams(location.search).get('now');
  var now = q ? new Date(q) : new Date(); if (isNaN(now)) now = new Date();
  var day = function (iso) { return new Date(iso + 'T00:00:00'); };
  var xmas = day(x.date), lm = day(x.lastMinuteFrom), bye = day(x.seeYouUntil);
  var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  var days = Math.round((xmas - today) / 864e5), html = '';
  if (days > 1 && today < lm) html = 'Noch <strong>' + days + ' Tage</strong> bis Heiligabend 🎄 <a href="/geschenk-finder/">Geschenk finden</a>';
  else if (days > 1) html = 'Noch <strong>' + days + ' Tage</strong> bis Heiligabend. Gutscheine kommen sofort per E-Mail: <a href="/welten/last-minute-gutscheine/">zum Postamt</a>';
  else if (days === 1) html = '<strong>Morgen ist Heiligabend.</strong> Gutscheine zum Ausdrucken: <a href="/welten/last-minute-gutscheine/">zum Postamt</a>';
  else if (days === 0) html = '<strong>Heute ist Heiligabend.</strong> Frohe Weihnachten! 🎄 Noch nichts? <a href="/welten/last-minute-gutscheine/">Gutscheine zum Ausdrucken</a>';
  else if (today <= bye) html = 'Frohe Weihnachten! 🎄 Der Weihnachtsmann ruht sich aus. Bis zum nächsten Jahr.';
  if (html) { el.innerHTML = html; el.hidden = false; }
})();
