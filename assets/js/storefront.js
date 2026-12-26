/* Reused by scripts/prerender.cjs. Leave the static links intact if data fails to load. */
(function () {
  'use strict';
  var V = window.Vexora;
  if (!V || !window.VEXORA_DATA) return;

  var offers = V.$('#home-offers');
  var plans = V.$('#home-plans');
  var featured = ['soft-canva', 'soft-capcut', 'soft-win11'];
  var quotas = ['vpn-100', 'vpn-250', 'vpn-400', 'vpn-unl'];

  if (offers && Array.isArray(V.data.softwares)) {
    var available = V.data.softwares.filter(function (s) { return s.inStock !== false; });
    var picks = featured.map(function (id) {
      return available.find(function (s) { return s.id === id; });
    }).filter(Boolean);
    var products = picks.concat(available.filter(function (s) {
      return featured.indexOf(s.id) === -1;
    })).slice(0, 3);

    offers.innerHTML = products.map(function (s) {
      var product = encodeURIComponent(s.id);
      return '<article class="offer">' +
        '<div class="offer-logo">' + V.productLogo(s) + '</div>' +
        '<div class="offer-copy"><h3>' + V.esc(s.name) + '</h3>' +
        '<p>' + V.esc(s.features[0] || s.description) + '</p></div>' +
        '<div class="offer-foot"><strong>LKR ' + V.money(s.price) + '</strong>' +
        '<a href="/software?product=' + product + '#' + product + '" aria-label="View ' + V.esc(s.name) + '">' +
        'View details <span aria-hidden="true">→</span></a></div></article>';
    }).join('') || '<p>Check the <a href="/software">software store</a> for current availability.</p>';
  }

  if (plans && Array.isArray(V.data.vpnPlans)) {
    plans.innerHTML = V.data.vpnPlans.filter(function (p) {
      return quotas.indexOf(p.id) !== -1;
    }).map(function (p) {
      var best = p.id === 'vpn-250';
      return '<article class="plan' + (best ? ' featured' : '') + '">' +
        '<span>' + V.esc(best && p.badge ? p.badge : p.tier) + '</span>' +
        '<h3>' + V.esc(p.label) + '</h3><p>From <strong>LKR ' + V.money(p.price) + '</strong></p>' +
        '<a class="store-button" href="/vpn?plan=' + encodeURIComponent(p.id) +
        '" aria-label="Choose ' + V.esc(p.label) + ' plan">Choose plan <span aria-hidden="true">→</span></a></article>';
    }).join('') || '<a href="/vpn">See VPN configurations</a>';
  }
})();
