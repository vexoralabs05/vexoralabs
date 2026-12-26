/* Compare the published catalogue locally. Pass only published catalogue identifiers to /vpn. */
(function () {
  'use strict';
  const root = document.getElementById('plan-finder');
  if (!root) return;

  const data = window.VEXORA_DATA || {};
  const configs = Array.isArray(data.vpnConfigs) ? data.vpnConfigs.filter(c =>
    c && c.id && c.network && c.name && c.ipType) : [];
  const plans = Array.isArray(data.vpnPlans) ? data.vpnPlans.filter(p =>
    p && p.id && p.label && Number.isFinite(p.price) && p.price >= 0) : [];

  if (!configs.length || !plans.length || !window.Vexora) {
    root.innerHTML = '<p>Plan details are unavailable. <a href="/vpn">Browse VPN configurations</a></p>';
    return;
  }

  root.setAttribute('aria-labelledby', 'finder-title');
  root.innerHTML = `
    <div class="finder-setup">
      <p class="finder-eyebrow">Vexora VPN · 30 days</p>
      <h2 id="finder-title">VPN plan finder</h2>
      <p>Choose your network, server region, IP and package. Match a plan to your usage or compare all prices.</p>
      <p lang="si">ඔබේ ජාලය, IP වර්ගය සහ පැකේජය තෝරන්න. ඔබේ භාවිතයට ගැළපෙන සැලසුමක් සොයා මිල ගණන් සසඳන්න.</p>
      <div class="finder-fields">
        <label>Network<select id="finder-carrier"></select></label>
        <label>Server region<select id="finder-region"><option value="singapore">Singapore Servers</option><option value="india">Indian Servers</option></select></label>
        <label>IP type<select id="finder-ip"></select></label>
        <label>Configuration<select id="finder-config"></select></label>
        <label>How do you use your data?<select id="finder-usage"></select></label>
      </div>
    </div>
    <div class="finder-results">
      <fieldset>
        <legend>Compare data plans</legend>
        <div class="finder-options"></div>
      </fieldset>
      <div class="finder-selection" role="status" aria-atomic="true">
        <div class="finder-total"><strong id="finder-plan"></strong><strong id="finder-price"></strong></div>
        <p id="finder-rate"></p>
        <p id="finder-package"></p>
      </div>
      <p class="finder-next">Review your configuration on the next page. You can still change your plan.<br>
        <span lang="si">ඊළඟ පිටුවේ තෝරාගත් පැකේජය පරීක්ෂා කරන්න. ඔබට සැලසුම වෙනස් කළ හැකිය.</span>
      </p>
      <a id="finder-link">Continue to VPN <span aria-hidden="true">→</span></a>
    </div>`;

  const el = selector => root.querySelector(selector);
  const carrier = el('#finder-carrier');
  const region = el('#finder-region');
  const ip = el('#finder-ip');
  const config = el('#finder-config');
  const usage = el('#finder-usage');
  const link = el('#finder-link');
  const money = amount => 'LKR ' + amount.toLocaleString('en-US');
  const unique = values => Array.from(new Set(values));
  const optionFor = text => new Option(text, text);
  const isIndia = () => region.value === 'india';
  const compatible = c => !isIndia() || (c.ipType === 'Singapore Direct' && !c.hasSLIP);
  const serverLabel = () => isIndia() ? 'Indian Server' : 'Singapore Server';
  const ipLabel = c => isIndia() ? 'India Direct' : c.ipType;
  region.value = new URLSearchParams(location.search).get('region') === 'india' ? 'india' : 'singapore';

  carrier.replaceChildren(...unique(configs.map(c => c.network)).map(optionFor));
  usage.replaceChildren(...plans.map(p => new Option(p.note || p.label, p.id)));

  // Build the radios once, keeping keyboard focus when a different allowance is chosen.
  const choices = plans.map(p => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'finder-plan';
    input.value = p.id;
    const price = document.createElement('small');
    const quota = document.createElement('span');
    quota.textContent = p.label;
    label.append(input, quota, price);
    el('.finder-options').append(label);
    return { input, price, plan: p };
  });

  function showPrices() {
    const c = configs.find(item => item.id === config.value);
    const choice = choices.find(item => item.input.checked);
    if (!c || !choice) return;
    // Same Sri Lankan IP rate as the configuration dialog in vpn.js.
    if (!compatible(c)) return;
    const extra = isIndia() ? 0 : window.Vexora.vpnSurcharge(c);
    for (const item of choices) item.price.textContent = money(item.plan.price + extra);
    const plan = choice.plan;
    el('#finder-plan').textContent = plan.label;
    el('#finder-price').textContent = money(plan.price + extra);
    const hint = plan.id === usage.value ? 'Suggested plan' : 'Your choice';
    el('#finder-rate').textContent = hint + ' · ' + serverLabel() + ' · ' + ipLabel(c) + (extra ? ' (includes ' + money(extra) + ' extra)' : '');
    el('#finder-package').textContent = c.name;
    link.href = '/vpn?' + new URLSearchParams({ carrier: c.network, region: isIndia() ? 'india' : 'singapore', plan: plan.id, config: c.id }) + '#vpn-config-section';
  }

  function refreshPackages() {
    const matches = configs.filter(c => compatible(c) && c.network === carrier.value && c.ipType === ip.value);
    // Retain the package on an IP switch when exactly one catalogue entry shares its base name.
    const previous = configs.find(c => c.id === config.value);
    const samePackage = previous ? matches.filter(c => c.name.split(' (')[0] === previous.name.split(' (')[0]) : [];
    config.replaceChildren(...matches.map(c => new Option(c.name, c.id)));
    if (samePackage.length === 1) config.value = samePackage[0].id;
    showPrices();
  }

  function refreshServers() {
    const previous = ip.value;
    const types = unique(configs.filter(c => compatible(c) && c.network === carrier.value).map(c => c.ipType));
    ip.replaceChildren(...types.map(type => new Option(isIndia() ? 'India Direct' : type, type)));
    if (types.includes(previous)) ip.value = previous;
    refreshPackages();
  }

  function matchUsage() {
    for (const item of choices) item.input.checked = item.plan.id === usage.value;
    showPrices();
  }

  carrier.addEventListener('change', refreshServers);
  region.addEventListener('change', refreshServers);
  ip.addEventListener('change', refreshPackages);
  config.addEventListener('change', showPrices);
  usage.addEventListener('change', matchUsage);
  el('.finder-options').addEventListener('change', showPrices);
  refreshServers();
  matchUsage();
})();
