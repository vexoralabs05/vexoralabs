/* VPN page: config grid, carrier filter, search, order modal, rate sheet */
(function () {
  'use strict';
  var V = window.Vexora;
  if (!V) { console.error('Vexora shared script did not load. Check assets/js/main.js.'); return; }
  var D = V.data || {};
  // Never wipe the prerendered cards if the data script failed to load.
  if (!Array.isArray(D.vpnConfigs) || !D.vpnConfigs.length) {
    console.error('VPN configuration data unavailable; preserving the static listing.');
    return;
  }
  D.vpnPlans = Array.isArray(D.vpnPlans) ? D.vpnPlans : [];
  var state = { carrier: 'all', query: '', selectedId: null };

  var CARRIER_STYLE = {
    Dialog:  'bg-red-500/10 text-red-400 border-red-500/20',
    Airtel:  'bg-rose-500/10 text-rose-400 border-rose-500/20',
    Hutch:   'bg-orange-500/10 text-orange-400 border-orange-500/20',
    Mobitel: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    SLT:     'bg-blue-500/10 text-blue-400 border-blue-500/20'
  };

  var grid = V.$('#vpn-grid'), empty = V.$('#no-results'), modal = V.$('#vpn-order-modal');
  if (modal) document.body.appendChild(modal);
  var lastFocus = null;
  var hasInitialRender = false;

  function filtered() {
    var q = state.query.toLowerCase().trim();
    return D.vpnConfigs.filter(function (c) {
      var okCarrier = state.carrier === 'all' || c.network === state.carrier;
      var okQuery = !q || [c.name, c.network, c.speed, c.ipType].join(' ').toLowerCase().indexOf(q) !== -1;
      var activeServer = document.querySelector('.server-tab[aria-pressed="true"]');
      var server = activeServer ? activeServer.getAttribute('data-server') : 'all';
      var sg = String(c.ipType || 'Sri Lankan IP').toLowerCase().indexOf('singapore') !== -1;
      return okCarrier && okQuery && (server === 'all' || (server === 'singapore' ? sg : !sg));
    });
  }

  function renderCards(animate) {
    var list = filtered();
    var count = V.$('#vpn-count');
    if (count) count.textContent = list.length + (list.length === 1 ? ' config' : ' configs');
    if (!grid) return;
    grid.classList.toggle('vpn-filter-animate', animate === true && hasInitialRender);
    if (!list.length) { grid.innerHTML = ''; if (empty) empty.classList.remove('hidden'); return; }
    if (empty) empty.classList.add('hidden');
    grid.innerHTML = list.map(function (c) {
      var ipType = String(c.ipType || 'Sri Lankan IP');
      var sg = ipType.toLowerCase().indexOf('singapore') !== -1;
      // Use the same router backdrop and exactly one carrier logo on every card.
      var logos = { Dialog:'dialog-logo.png', SLT:'slt-new-logo.webp', Airtel:'airtel-logo.png',
        Mobitel:'mobitel-logo.png', Hutch:'hutch-logo.png' };
      var logo = 'assets/images/' + (logos[c.network] || 'vex.jpg');
      var startingPlan = D.vpnPlans.reduce(function (best, plan) {
        return best === null || planPrice(plan, c) < planPrice(best, c) ? plan : best;
      }, null);
      return '<article class="vx-card group rounded-xl overflow-hidden">' +
        '<div class="p-5 flex flex-col h-full">' +
          '<div class="relative -mx-5 -mt-5 mb-4 h-44 overflow-hidden" style="background:url(/assets/images/slt-banner.webp) center/cover">' +
          '<div class="absolute inset-x-0 bottom-0 flex items-center gap-3 bg-gradient-to-t from-black/90 to-transparent p-3 pt-6">' +
          '<img src="' + logo + '" alt="" width="44" height="44" loading="lazy" decoding="async" class="h-11 w-11 rounded-lg bg-white p-1 object-contain flex-shrink-0">' +
          '<span class="block text-sm font-bold text-white">' + V.esc(c.network) + '</span></div></div>' +
          '<div class="flex items-center justify-between mb-3 gap-2">' +
            '<span class="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ' + (sg ? 'bg-brand-500/10 text-brand-400' : 'bg-emerald-500/10 text-emerald-400') + '">' + V.esc(sg ? 'Singapore Direct' : 'Sri Lankan IP') + '</span>' +
          '</div>' +
          '<h3 class="text-white font-semibold text-sm mb-2 group-hover:text-brand-400 transition-colors">' + V.esc(c.name) + '</h3>' +
          '<div class="flex items-center gap-2 mb-4 mt-auto pt-1"><i class="fa-solid fa-gauge-high text-gray-600 text-xs" aria-hidden="true"></i><span class="text-gray-400 text-xs">' + V.esc(c.speed || 'Speed varies by network') + '</span></div>' +
          (startingPlan ? '<p class="text-sm text-gray-300 mb-3">From <strong class="text-white text-base">LKR ' + V.money(planPrice(startingPlan, c)) + '</strong> · ' + V.esc(startingPlan.label) + '</p>' : '') +
          '<button type="button" data-config="' + V.esc(c.id) + '" class="open-modal w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-brand-500/10 hover:bg-brand-500 text-brand-400 hover:text-white text-sm font-semibold rounded-lg transition-all border border-brand-500/20 hover:border-brand-500"><i class="fa-solid fa-gear text-xs" aria-hidden="true"></i>Configure plan</button>' +
        '</div></article>';
    }).join('');
    // Catalog contents are visible independently of scroll observers.
  }

  /* ---- plan list: Sri Lankan IP carries a LKR 150 surcharge ---- */
  var SL_IP_SURCHARGE = 150;

  function planPrice(plan, config) {
    var isSriLankanIP = config && String(config.ipType || '').toLowerCase().indexOf('sri lankan') !== -1;
    return Number(plan.price || 0) + (isSriLankanIP ? SL_IP_SURCHARGE : 0);
  }

  function renderPlans(config) {
    var box = V.$('#modal-plans');
    if (box) {
      box.innerHTML = D.vpnPlans.map(function (p) {
        var price = planPrice(p, config);
        var val = p.label + ' - LKR ' + V.money(price);
        return '<div class="plan-option relative">' +
          (p.popular ? '<div class="absolute -top-2 left-4 px-2 py-0.5 bg-brand-500 text-white text-[10px] font-bold rounded z-10">POPULAR</div>' : '') +
          '<label class="flex items-center justify-between p-4 rounded-xl bg-[#0c0c0e] border ' + (p.popular ? 'border-brand-500/30' : 'border-[#1e1e2a]') + ' cursor-pointer hover:border-brand-500/40 has-[:checked]:border-brand-500 has-[:checked]:bg-brand-500/5">' +
            '<div class="flex items-center gap-3">' +
              '<input type="radio" name="vpn-plan" value="' + V.esc(val) + '" class="w-4 h-4"' + (p.popular ? ' checked' : '') + '>' +
              '<div><span class="text-white font-medium text-sm">' + V.esc(p.label) + '</span><p class="text-gray-500 text-xs">' + V.esc(p.note) + '</p></div>' +
            '</div><span class="text-brand-400 font-bold text-sm">LKR ' + V.money(price) + '</span>' +
          '</label></div>';
      }).join('');
    }
  }

  /* ---- modal (focus is moved in, trapped, and restored on close) ---- */
  function focusables() { var content = V.$('#modal-content'); return content ? V.$$('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', content).filter(function (el) { return !el.hidden && el.getClientRects().length; }) : []; }

  window.openVpnModal = function (id) {
    if (!modal) { V.toast('Order dialog is unavailable. Please refresh the page.', 'error'); return; }
    var cfg = D.vpnConfigs.filter(function (c) { return String(c.id) === String(id); })[0];
    if (!cfg) { V.toast('This configuration could not be found. Please refresh the page.', 'error'); return; }
    state.selectedId = cfg.id;
    renderPlans(cfg);
    lastFocus = document.activeElement;
    V.$('#modal-config-name').textContent = cfg ? cfg.name : 'Select a plan';
    V.$('#modal-config-network').textContent = cfg ? cfg.network + ' • ' + cfg.ipType : 'Choose your data package';
    modal.classList.remove('hidden');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    var checked = V.$('input[name="vpn-plan"]:checked') || V.$('input[name="vpn-plan"]');
    if (checked) checked.checked = true; var first = focusables()[0]; if (first) first.focus();
  };
  window.closeVpnModal = function () {
    if (!modal || modal.classList.contains('hidden')) return;
    modal.classList.add('hidden');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    state.selectedId = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  };
  window.vpnCheckout = function () {
    var picked = V.$('input[name="vpn-plan"]:checked');
    if (!picked) { V.toast('Please select a plan first.', 'error'); return; }
    var cfg = D.vpnConfigs.filter(function (c) { return String(c.id) === String(state.selectedId); })[0];
    V.openWhatsApp(
      "Hi Vexora Labs! 🔒\n\nI'd like to order a VPN configuration:\n\n" +
      '📋 Config: ' + (cfg ? cfg.name : 'Not specified') + '\n' +
      '📦 Plan: ' + (function () {
        var selectedPlan = D.vpnPlans.filter(function (p) { return picked.value.indexOf(p.label + ' - LKR ') === 0; })[0];
        return selectedPlan ? selectedPlan.label + ' - LKR ' + V.money(planPrice(selectedPlan, cfg)) : picked.value;
      })() + '\n\n' +
      'Please share the payment details and setup instructions. Thank you!'
    );
    window.closeVpnModal();
  };

  /* ---- events ---- */
  if (grid) grid.addEventListener('click', function (e) {
    var target = e.target;
    var b = target && target.closest ? target.closest('.open-modal') : null;
    if (b) window.openVpnModal(b.getAttribute('data-config'));
  });
  var ACTIVE = ['active', 'bg-brand-500', 'text-white', 'shadow-lg', 'shadow-brand-500/25'];
  var IDLE = ['bg-[#111116]', 'border', 'border-[#1e1e2a]', 'text-gray-400'];
  var tabs = V.$$('.carrier-tab');
  tabs.forEach(function (btn) {
    btn.addEventListener('click', function () {
      tabs.forEach(function (b) { b.classList.remove.apply(b.classList, ACTIVE); b.classList.add.apply(b.classList, IDLE); b.setAttribute('aria-pressed', 'false'); });
      btn.classList.remove.apply(btn.classList, IDLE); btn.classList.add.apply(btn.classList, ACTIVE); btn.setAttribute('aria-pressed', 'true');
      state.carrier = btn.getAttribute('data-carrier');
      renderCards(true);
    });
  });
  var serverTabs = V.$$('.server-tab'); serverTabs.forEach(function (btn) { btn.addEventListener('click', function () { serverTabs.forEach(function (b) { b.classList.remove.apply(b.classList, ACTIVE); b.classList.add.apply(b.classList, IDLE); b.setAttribute('aria-pressed', 'false'); }); btn.classList.remove.apply(btn.classList, IDLE); btn.classList.add.apply(btn.classList, ACTIVE); btn.setAttribute('aria-pressed', 'true'); renderCards(true); }); });
  var search = V.$('#vpn-search'), t;
  if (search) search.addEventListener('input', function (e) { clearTimeout(t); t = setTimeout(function () { state.query = e.target.value; renderCards(true); }, 200); });
  var clear = V.$('#vpn-clear-filters');
  if (clear) clear.addEventListener('click', function () {
    state.query = '';
    if (search) search.value = '';
    var allCarrier = V.$('.carrier-tab[data-carrier="all"]');
    var allServer = V.$('.server-tab[data-server="all"]');
    if (allCarrier) allCarrier.click();
    if (allServer) allServer.click();
  });
  var backdrop = V.$('#modal-backdrop');
  if (backdrop) backdrop.addEventListener('click', window.closeVpnModal);
  document.addEventListener('keydown', function (e) {
    if (!modal || modal.classList.contains('hidden')) return;
    if (e.key === 'Escape') { window.closeVpnModal(); return; }
    if (e.key === 'Tab') {
      var f = focusables(); if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* deep link: vpn.html?carrier=Dialog */
  var qp = new URLSearchParams(location.search).get('carrier');
  if (qp) { var tab = V.$('.carrier-tab[data-carrier="' + qp.replace(/[^A-Za-z]/g, '') + '"]'); if (tab) { state.carrier = tab.getAttribute('data-carrier'); } }

  renderPlans();
  if (modal) modal.setAttribute('aria-hidden', modal.classList.contains('hidden') ? 'true' : 'false');
  if (state.carrier !== 'all') { var t0 = V.$('.carrier-tab[data-carrier="' + state.carrier + '"]'); if (t0) t0.click(); } else { renderCards(); }
  hasInitialRender = true;
})();




