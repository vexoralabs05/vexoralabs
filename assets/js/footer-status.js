/* Reflect fresh public monitor data; never show normal for stale/unknown checks. */
(function () {
  'use strict';
  var link = document.querySelector('[data-vx-footer-status]');
  if (!link) return;
  var label = link.querySelector('[data-vx-status-label]');
  if (!label) return;
  fetch('/data/status.json', {cache:'default'}).then(function (r) {
    if (!r.ok) throw new Error('Status unavailable');
    return r.json();
  }).then(function (data) {
    var stamp = Date.parse(data.updatedAt), age = Date.now() - stamp;
    var services = Array.isArray(data.services) ? data.services : [];
    if (!Number.isFinite(stamp) || age < -300000 || age > 86400000 || !services.length) return;
    var statuses = services.map(function (s) {return s && s.status;});
    var kind = statuses.includes('down') ? 'outage' : statuses.some(function (s) {return s === 'degraded' || s === 'maintenance';}) ? 'degraded' : statuses.every(function (s) {return s === 'up';}) ? 'normal' : null;
    if (!kind) return;
    link.classList.remove('is-unknown');
    link.classList.add('is-' + kind);
    label.textContent = link.dataset[kind];
    link.title = new Date(stamp).toLocaleString();
  }).catch(function () {});
})();
