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
  const serverGroup = document.getElementById('server-filters');
  const selectedServerLabel = document.getElementById('server-label');
  if (serverGroup && selectedServerLabel) {
    function describeServer() {
      const active = serverGroup.querySelector('[aria-pressed="true"]');
      selectedServerLabel.textContent = active && active.dataset.server !== 'all'
        ? active.textContent.trim() : 'All locations';
    }
    describeServer();
    new MutationObserver(describeServer).observe(serverGroup, {
      subtree: true, attributes: true, attributeFilter: ['aria-pressed']
    });
  }
  var selected = findPlan(params.get('plan'));
  var requestedRegion = params.get('region') === 'india' ? 'india' : 'singapore';
  var variants = D.vpnConfigs.map(function (c) { return {config:c, region:'singapore'}; })
    .concat(D.vpnConfigs.filter(isDirect).map(function (c) { return {config:c, region:'india'}; }));
  var requested = D.vpnConfigs.find(function (c) {
    return c.id === params.get('config') && c.network === params.get('carrier') &&
      (requestedRegion !== 'india' || isDirect(c));
  });
  var activeConfig = null, activeRegion = null, lastFocus = null;
  if (modal) document.body.appendChild(modal);

  // Query parameters identify existing catalogue entries only. Prices always come from data.js.
  function findPlan(id) { return D.vpnPlans.find(function (p) { return p.id === id; }); }
  function isDirect(config) { return config && config.ipType === 'Singapore Direct' && !config.hasSLIP; }
  function serverLabel(value) { return value === 'india' ? 'Indian Server' : 'Singapore Server'; }
  function serverChip(value) { return value === 'india' ? 'INDIA SERVER' : 'SG SERVER'; }
  function ipLabel(config, value) { return value === 'india' ? 'India Direct' : config.ipType; }
  function planPrice(plan, config, value) {
    return Number(plan.price) + (value === 'india' ? 0 : V.vpnSurcharge(config));
  }

  function renderCards() {
    var q = search ? search.value.toLowerCase().trim() : '';
    var carrier = V.$('.carrier-tab[aria-pressed="true"]').dataset.carrier;
    var server = V.$('.server-tab[aria-pressed="true"]').dataset.server;
    var list = variants.filter(function (variant) {
      var c = variant.config, region = variant.region;
      var type = region === 'india' ? 'india' : (isDirect(c) ? 'singapore' : 'sri');
      var okCarrier = carrier === 'all' || c.network === carrier;
      var okQuery = !q || [c.name, c.network, c.speed, ipLabel(c, region), serverLabel(region)].join(' ').toLowerCase().indexOf(q) !== -1;
      return (!requested || (requested.id === c.id && requestedRegion === region)) &&
        okCarrier && okQuery && (server === 'all' || server === type);
    });
    var count = V.$('#vpn-count');
    if (count) count.textContent = list.length + (list.length === 1 ? ' config' : ' configs');
    if (empty) empty.classList.toggle('hidden', !!list.length);
    var plan = selected || lowest;
    if (!grid) return;
    grid.innerHTML = list.map(function (variant) {
      var c = variant.config, region = variant.region;
      var logo = '/assets/images/' + (logos[c.network] || 'vex.jpg');
      return '<article class="config-card" data-region="' + region + '">' +
        '<span class="config-status" title="Available configuration (catalogue listing, not live server status)">Active</span>' +
        '<div class="config-network"><img src="' + logo + '" alt="" width="40" height="40" loading="lazy" decoding="async">' +
          '<strong>' + V.esc(c.network) + '</strong></div>' +
        '<h3>' + V.esc(c.name) + '</h3>' +
        '<dl class="config-details">' +
          '<div class="config-detail"><dt class="config-detail-label">Server</dt><dd class="config-detail-value config-region">' + V.esc(serverChip(region)) + '</dd></div>' +
          '<div class="config-detail"><dt class="config-detail-label">IP type</dt><dd class="config-detail-value">' + V.esc(ipLabel(c, region)) + '</dd></div>' +
          '<div class="config-detail"><dt class="config-detail-label">Validity</dt><dd class="config-detail-value">30 days</dd></div>' +
        '</dl>' +
        '<p class="config-feature"><i class="fa-solid fa-gauge-high" aria-hidden="true"></i> No VPN speed limit</p>' +
        '<p class="config-speed">' + V.esc(c.speed ? 'Network estimate: ' + c.speed + '; actual speed varies by network and server.' : 'Actual speed varies by network and server.') + '</p>' +
        '<div class="config-card-bottom"><p class="config-rate"><span>' + (selected ? '' : 'From ') + '<strong>LKR ' + V.money(planPrice(plan, c, region)) + '</strong></span>' +
          '<span>' + V.esc(plan.label) + '</span></p>' +
        '<button type="button" data-config="' + V.esc(c.id) + '" data-region="' + region + '" class="open-modal" aria-haspopup="dialog" aria-label="Configure plan for ' + V.esc(c.name + ' · ' + serverLabel(region)) + '">Configure plan <span aria-hidden="true">→</span></button>' +
        '</div></article>';
    }).join('');
  }

  function renderPlans(config) {
    V.$('#modal-plans').innerHTML = D.vpnPlans.map(function (p) {
      var price = 'LKR ' + V.money(planPrice(p, config, activeRegion));
      return '<label class="plan-option">' +
        '<input type="radio" name="vpn-plan" data-plan="' + V.esc(p.id) + '" value="' + V.esc(p.label + ' - ' + price) + '"' +
          (p === (selected || lowest) ? ' checked' : '') + '>' +
        '<span>' + V.esc(p.label) + '<small>' + V.esc(p.note) + '</small></span>' +
        '<strong>' + price + '</strong></label>';
    }).join('');
  }

  function updateSummary() {
    var picked = V.$('input[name="vpn-plan"]:checked');
    V.$('#modal-summary').textContent = picked ? picked.value + ' · 30 days · ' + serverLabel(activeRegion) + ' · ' + ipLabel(activeConfig, activeRegion) : 'Select a plan';
  }

  window.openVpnModal = function (id, trigger, cardRegion) {
    if (!modal) { V.toast('Order dialog is unavailable. Please refresh the page.', 'error'); return; }
    var cfg = D.vpnConfigs.find(function (c) { return c.id === id; });
    var region = cardRegion || (trigger && trigger.dataset.region) || (V.$('.server-tab[aria-pressed="true"]').dataset.server === 'india' ? 'india' : 'singapore');
    if (!cfg || (region !== 'india' && region !== 'singapore') || (region === 'india' && !isDirect(cfg))) { V.toast('This configuration is unavailable for the selected server.', 'error'); return; }
    activeConfig = cfg;
    activeRegion = region;
    lastFocus = trigger || document.activeElement;
    renderPlans(cfg);
    updateSummary();
    V.$('#modal-config-name').textContent = cfg.name;
    V.$('#modal-config-network').textContent = cfg.network + ' • ' + serverLabel(activeRegion) + ' • ' + ipLabel(cfg, activeRegion);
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
    activeRegion = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  };

  window.vpnCheckout = function () {
    var picked = V.$('input[name="vpn-plan"]:checked');
    var plan = picked && findPlan(picked.dataset.plan);
    if (!activeConfig || !plan) { V.toast('Please select a plan first.', 'error'); return; }
    V.openWhatsApp(
      "Hi Vexora Labs! 🔒\n\nI'd like to order a VPN configuration:\n\n" +
      '📋 Config: ' + activeConfig.name + '\n' +
      '🌐 Server: ' + serverLabel(activeRegion) + '\n' +
      'IP type: ' + ipLabel(activeConfig, activeRegion) + '\n' +
      '📦 Plan: ' + plan.label + ' - LKR ' + V.money(planPrice(plan, activeConfig, activeRegion)) + '\n\n' +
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
    if (btn) window.openVpnModal(btn.dataset.config, btn, btn.dataset.region);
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
    var type = V.$('.server-tab[aria-pressed="true"]').dataset.server;
    if (type === 'india') url.searchParams.set('region', 'india');
    else url.searchParams.delete('region');
    if (type === 'singapore' || type === 'sri') url.searchParams.set('type', type);
    else url.searchParams.delete('type');
    if (selected) url.searchParams.set('plan', selected.id);
    else url.searchParams.delete('plan');
    if (!requested) url.searchParams.delete('config');
    history.replaceState(history.state, '', url);
  }
  var carriers = V.$$('.carrier-tab'), servers = V.$$('.server-tab');
  var initialType = params.get('region') === 'india' ? 'india' : params.get('type');
  if (initialType === 'singapore' || initialType === 'sri' || initialType === 'india') {
    setFilter(servers, servers.find(function (b) { return b.dataset.server === initialType; }));
  }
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
    var requestedIp = requestedRegion === 'india' ? 'india' : (isDirect(requested) ? 'singapore' : 'sri');
    setFilter(servers, servers.find(function (b) { return b.dataset.server === requestedIp; }));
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
  syncSelection();
  renderCards();
})();
