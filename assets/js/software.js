/* Software store: category filter, search, card rendering */
(function () {
  'use strict';
  var V = window.Vexora;
  // Retain the prerendered listings if a script fails to load.
  if (!V || !window.VEXORA_DATA || !Array.isArray(V.data.softwares)) return;
  var D = V.data;
  var state = { category: 'all', query: '' };
  var grid = V.$('#softwareGrid'), empty = V.$('#noResults');

  var LABELS = { design: 'Design & Video', ai: 'AI & Cloud', office: 'MS Office', windows: 'Windows Keys' };

  function badgeClass(b) {
    var l = b.toLowerCase();
    if (l.indexOf('new') !== -1) return 'badge-new';
    if (l.indexOf('sale') !== -1 || l.indexOf('deal') !== -1) return 'badge-sale';
    return 'badge-hot';
  }

  function render() {
    var q = state.query.toLowerCase();
    var items = D.softwares.filter(function (s) {
      return (state.category === 'all' || s.category === state.category) &&
        (!q || [s.name, s.description, LABELS[s.category]].join(' ').toLowerCase().indexOf(q) !== -1);
    });
    items.sort(function (a, b) { return Number(a.inStock === false) - Number(b.inStock === false); });
    var count = V.$('#softwareCount');
    if (count) count.textContent = items.length + (items.length === 1 ? ' product' : ' products');

    if (!items.length) { grid.innerHTML = ''; empty.classList.remove('hidden'); return; }
    empty.classList.add('hidden');

    grid.innerHTML = items.map(function (s) {
      var off = s.originalPrice ? Math.round((1 - s.price / s.originalPrice) * 100) : 0;
      return '<article id="' + V.esc(s.id) + '" class="vx-card flex flex-col">' +
        '<div class="product-info p-5 sm:p-6 flex flex-col flex-1">' +
          '<div class="product-top"><div class="offer-logo">' + V.productLogo(s) + '</div>' +
          (s.badge ? '<span class="' + badgeClass(s.badge) + ' text-xs font-bold px-2.5 py-1 rounded-full">' + V.esc(s.badge) + '</span>' : '') + '</div>' +
          '<div class="mb-4"><span class="text-gray-500 text-xs">' + V.esc(LABELS[s.category] || s.category) + '</span>' +
          '<h3 class="text-white font-bold text-base leading-snug">' + V.esc(s.name) + '</h3></div>' +
          '<p class="text-gray-400 text-sm leading-relaxed mb-4">' + V.esc(s.description) + '</p>' +
          '<ul class="space-y-2 mb-5 flex-1">' + (s.features || []).slice(0, 4).map(function (f) {
            return '<li class="flex items-center gap-2 text-gray-400 text-xs"><i class="fa-solid fa-check text-brand-400 text-[10px] flex-shrink-0" aria-hidden="true"></i><span>' + V.esc(f) + '</span></li>';
          }).join('') + '</ul>' +
          '<div class="price-tag p-3.5 mb-4 flex items-center justify-between">' +
            '<div><div class="text-white font-bold text-lg">LKR ' + V.money(s.price) + '</div>' +
            (s.originalPrice ? '<span class="text-gray-500 line-through text-sm">LKR ' + V.money(s.originalPrice) + '</span>' : '') + '</div>' +
            (off ? '<span class="bg-brand-500/15 text-brand-400 text-xs font-bold px-2 py-1 rounded-lg">' + off + '% OFF</span>' : '') +
          '</div>' +
          (s.inStock === false
            ? '<button disabled type="button" class="w-full py-3 rounded-xl font-semibold text-sm" style="background:#35181d;color:#fecaca;cursor:not-allowed">Out of Stock</button>'
            : '<button type="button" data-order="' + V.esc(s.id) + '" class="order-btn w-full py-3 rounded-xl text-white font-semibold text-sm flex items-center justify-center gap-2"><i class="fa-brands fa-whatsapp text-base" aria-hidden="true"></i>Order on WhatsApp</button>') +
        '</div></article>';
    }).join('');

  }

  window.resetFilters = function () {
    clearTimeout(timer);
    state.category = 'all'; state.query = '';
    if (/^https?:$/.test(location.protocol)) history.replaceState(history.state, '', location.pathname);
    V.$('#softwareSearch').value = '';
    V.$$('.filter-tab').forEach(function (t) { var on = t.getAttribute('data-category') === 'all'; t.classList.toggle('active', on); t.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    render();
  };

  grid.addEventListener('click', function (e) {
    var b = e.target.closest('[data-order]');
    if (b) window.orderSoftwareViaWhatsApp(b.getAttribute('data-order'));
  });
  V.$$('.filter-tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      V.$$('.filter-tab').forEach(function (t) { t.classList.remove('active'); t.setAttribute('aria-pressed', 'false'); });
      tab.classList.add('active'); tab.setAttribute('aria-pressed', 'true');
      if (selected) {
        state.query = '';
        V.$('#softwareSearch').value = '';
        selected = null;
      }
      state.category = tab.getAttribute('data-category');
      render();
    });
  });
  var timer;
  V.$('#softwareSearch').addEventListener('input', function (e) { clearTimeout(timer); timer = setTimeout(function () { state.query = e.target.value.trim(); render(); }, 200); });

  /* Resolve links against the catalog before populating the search field. */
  var params = new URLSearchParams(location.search);
  var selected = D.softwares.find(function (s) { return s.id === params.get('product'); });
  var tab = V.$$('.filter-tab').find(function (t) {
    return !selected && t.dataset.category === params.get('category');
  });
  if (selected) {
    state.query = selected.name;
    V.$('#softwareSearch').value = state.query;
  }
  if (tab) tab.click(); else render();
})();
