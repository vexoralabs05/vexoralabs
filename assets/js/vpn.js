/* VPN page: config grid, carrier filter, search and order dialog. */
(function () {
  'use strict';
  var V = window.Vexora;
  if (!V) { console.error('Vexora shared script did not load. Check assets/js/main.js.'); return; }
  var D = V.data || {};
  // Never wipe the prerendered cards if the data script failed to load.
  if (!Array.isArray(D.vpnConfigs) || !D.vpnConfigs.length || !Array.isArray(D.vpnPlans) || !D.vpnPlans.length) {
    console.error('VPN configuration data unavailable; preserving the static listing.');
    return;
  }

  var logos = { Dialog: 'dialog-logo.png', SLT: 'slt-new-logo.webp', Airtel: 'airtel-logo.png',
    Mobitel: 'mobitel-logo.png', Hutch: 'hutch-logo.png' };
  var params = new URLSearchParams(location.search);
  var grid = V.$('#vpn-grid'), empty = V.$('#no-results'), modal = V.$('#vpn-order-modal');
  var quota = V.$('#vpn-quota'), search = V.$('#vpn-search'), clear = V.$('#vpn-clear-filters');
  var lowest = D.vpnPlans.reduce(function (best, plan) { return plan.price < best.price ? plan : best; });
  var selected = findPlan(params.get('plan'));
  var requested = D.vpnConfigs.find(function (c) {
    return c.id === params.get('config') && c.network === params.get('carrier');
  });
  var activeConfig = null, lastFocus = null;
  if (modal) document.body.appendChild(modal);

  // Query parameters identify existing catalogue entries only. Prices always come from data.js.
  function findPlan(id) { return D.vpnPlans.find(function (p) { return p.id === id; }); }
  function planPrice(plan, config) {
    return Number(plan.price) + V.vpnSurcharge(config);
  }

  function renderCards() {
    var q = search ? search.value.toLowerCase().trim() : '';
    var carrier = V.$('.carrier-tab[aria-pressed="true"]').dataset.carrier;
    var server = V.$('.server-tab[aria-pressed="true"]').dataset.server;
    var list = D.vpnConfigs.filter(function (c) {
      var okCarrier = carrier === 'all' || c.network === carrier;
      var okQuery = !q || [c.name, c.network, c.speed, c.ipType].join(' ').toLowerCase().indexOf(q) !== -1;
      var sg = /singapore/i.test(c.ipType);
      return (!requested || requested.id === c.id) && okCarrier && okQuery && (server === 'all' || (server === 'singapore' ? sg : !sg));
    });
    var count = V.$('#vpn-count');
    if (count) count.textContent = list.length + (list.length === 1 ? ' config' : ' configs');
    if (empty) empty.classList.toggle('hidden', !!list.length);
    var plan = selected || lowest;
    if (!grid) return;
    grid.innerHTML = list.map(function (c) {
      var logo = '/assets/images/' + (logos[c.network] || 'vex.jpg');
      return '<article class="config-card">' +
        '<div class="config-network"><img src="' + logo + '" alt="" width="40" height="40" loading="lazy" decoding="async">' +
          '<strong>' + V.esc(c.network) + '</strong><span>' + V.esc(c.ipType) + '</span></div>' +
        '<h3>' + V.esc(c.name) + '</h3>' +
        '<p class="config-speed"><i class="fa-solid fa-gauge-high" aria-hidden="true"></i> ' + V.esc(c.speed || 'Speed varies by network') + '</p>' +
        '<p class="config-rate"><span>' + (selected ? '' : 'From ') + '<strong>LKR ' + V.money(planPrice(plan, c)) + '</strong></span>' +
          '<span>' + V.esc(plan.label) + '</span></p>' +
        '<button type="button" data-config="' + V.esc(c.id) + '" class="open-modal" aria-haspopup="dialog" aria-label="Configure plan for ' + V.esc(c.name) + '">Configure plan <span aria-hidden="true">→</span></button>' +
        '</article>';
    }).join('');
  }

  function renderPlans(config) {
    V.$('#modal-plans').innerHTML = D.vpnPlans.map(function (p) {
      var price = 'LKR ' + V.money(planPrice(p, config));
      return '<label class="plan-option">' +
        '<input type="radio" name="vpn-plan" data-plan="' + V.esc(p.id) + '" value="' + V.esc(p.label + ' - ' + price) + '"' +
          (p === (selected || lowest) ? ' checked' : '') + '>' +
        '<span>' + V.esc(p.label) + '<small>' + V.esc(p.note) + '</small></span>' +
        '<strong>' + price + '</strong></label>';
    }).join('');
  }

  function updateSummary() {
    var picked = V.$('input[name="vpn-plan"]:checked');
    V.$('#modal-summary').textContent = picked ? picked.value + ' · 30 days' : 'Select a plan';
  }

  window.openVpnModal = function (id, trigger) {
    if (!modal) { V.toast('Order dialog is unavailable. Please refresh the page.', 'error'); return; }
    var cfg = D.vpnConfigs.find(function (c) { return c.id === id; });
    if (!cfg) { V.toast('This configuration could not be found. Please refresh the page.', 'error'); return; }
    activeConfig = cfg;
    lastFocus = trigger || document.activeElement;
    renderPlans(cfg);
    updateSummary();
    V.$('#modal-config-name').textContent = cfg.name;
    V.$('#modal-config-network').textContent = cfg.network + ' • ' + cfg.ipType;
    modal.classList.remove('hidden');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    V.$('#modal-close').focus();
    var checked = V.$('input[name="vpn-plan"]:checked');
    if (checked && checked.scrollIntoView) checked.closest('label').scrollIntoView({ block: 'nearest', behavior: 'instant' });
  };

  window.closeVpnModal = function () {
    if (!modal || modal.classList.contains('hidden')) return;
    modal.classList.add('hidden');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    activeConfig = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  };

  window.vpnCheckout = function () {
    var picked = V.$('input[name="vpn-plan"]:checked');
    var plan = picked && findPlan(picked.dataset.plan);
    if (!activeConfig || !plan) { V.toast('Please select a plan first.', 'error'); return; }
    V.openWhatsApp(
      "Hi Vexora Labs! 🔒\n\nI'd like to order a VPN configuration:\n\n" +
      '📋 Config: ' + activeConfig.name + '\n' +
      '📦 Plan: ' + plan.label + ' - LKR ' + V.money(planPrice(plan, activeConfig)) + '\n\n' +
      'Please share the payment details and setup instructions. Thank you!'
    );
    window.closeVpnModal();
  };

  if (modal) {
    V.$('#modal-backdrop').addEventListener('click', window.closeVpnModal);
    V.$('#modal-plans').addEventListener('change', updateSummary);
    document.addEventListener('keydown', function (e) {
      if (!activeConfig) return;
      if (e.key === 'Escape') { window.closeVpnModal(); return; }
      if (e.key !== 'Tab') return;
      var first = V.$('#modal-close'), last = V.$('#modal-checkout-btn');
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }
  if (grid) grid.addEventListener('click', function (e) {
    var btn = e.target.closest('.open-modal');
    if (btn) window.openVpnModal(btn.dataset.config, btn);
  });

  function setFilter(buttons, active) {
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === active)); });
  }
  function syncSelection() {
    if (!/^https?:$/.test(location.protocol)) return;
    var carrier = V.$('.carrier-tab[aria-pressed="true"]').dataset.carrier;
    var url = new URL(location.href);
    if (carrier !== 'all') url.searchParams.set('carrier', carrier);
    else url.searchParams.delete('carrier');
    if (selected) url.searchParams.set('plan', selected.id);
    else url.searchParams.delete('plan');
    if (!requested) url.searchParams.delete('config');
    history.replaceState(history.state, '', url);
  }
  var carriers = V.$$('.carrier-tab'), servers = V.$$('.server-tab');
  [carriers, servers].forEach(function (buttons) {
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (requested && search) search.value = '';
        requested = null;
        setFilter(buttons, btn);
        syncSelection();
        renderCards();
      });
    });
  });
  var carrier = carriers.find(function (btn) { return btn.dataset.carrier === params.get('carrier'); });
  if (carrier) setFilter(carriers, carrier);
  if (requested) {
    var region = /singapore/i.test(requested.ipType) ? 'singapore' : 'sri';
    setFilter(servers, servers.find(function (b) { return b.dataset.server === region; }));
    if (search) search.value = requested.name;
  }

  if (quota) {
    D.vpnPlans.forEach(function (p) { quota.add(new Option(p.label, p.id)); });
    quota.value = selected ? selected.id : '';
    quota.addEventListener('change', function () {
      selected = findPlan(quota.value);
      syncSelection();
      renderCards();
    });
  }
  if (search) search.addEventListener('input', function () {
    if (requested) { requested = null; syncSelection(); }
    renderCards();
  });
  if (clear) clear.addEventListener('click', function () {
    requested = null;
    if (search) search.value = '';
    setFilter(carriers, V.$('.carrier-tab[data-carrier="all"]'));
    setFilter(servers, V.$('.server-tab[data-server="all"]'));
    syncSelection();
    renderCards();
  });
  renderCards();
})();
