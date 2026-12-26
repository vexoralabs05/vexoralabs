
/* Local syntax inspection only. Never connect to, resolve or store a pasted endpoint. */
(() => {
  'use strict';
  const MAX = 8192;
  const id = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
  const clean = /^[^\s\u0000-\u001f\u007f]+$/u;
  const fail = message => ({ ok: false, message });

  function validHost(value) {
    if (typeof value !== 'string' || !clean.test(value) || value.length > 253 ||
        /[\/\\@?#%]/.test(value)) return false;
    if (value.startsWith('[') || value.endsWith(']')) {
      if (!/^\[[0-9a-f:.]+\]$/i.test(value)) return false;
      try { return new URL('http://' + value).hostname.startsWith('['); } catch { return false; }
    }
    if (/^\d+(?:\.\d+){3}$/.test(value)) {
      return value.split('.').every(v => /^\d{1,3}$/.test(v) && Number(v) <= 255);
    }
    const domain = value.endsWith('.') ? value.slice(0,-1) : value;
    // ASCII/Punycode hostnames; disallow ambiguous shorthand/local single-label names.
    return domain.includes('.') && domain.split('.').every(part =>
      /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(part)) &&
      /[a-z]/i.test(domain.split('.').at(-1));
  }

  function portNumber(value) {
    if (typeof value !== 'string' && typeof value !== 'number') return null;
    const s = String(value);
    if (!/^\d{1,5}$/.test(s) || Number(s) < 1 || Number(s) > 65535) return null;
    return Number(s);
  }

  function vmessData(source) {
    const data = source.replace(/-/g, '+').replace(/_/g, '/');
    if (!/^[a-z0-9+/]+={0,2}$/i.test(data) || data.length % 4 === 1) throw Error();
    const bytes = Uint8Array.from(atob(data), ch => ch.charCodeAt(0));
    const record = JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(bytes));
    if (!record || typeof record !== 'object' || Array.isArray(record)) throw Error();
    return record;
  }

  function recognized(value, map, fallback) {
    if (value == null || value === '') return fallback;
    if (typeof value !== 'string') return 'Other';
    return Object.hasOwn(map, value.toLowerCase()) ? map[value.toLowerCase()] : 'Other';
  }

  function summarize(protocol, port, transport, security, warning = '') {
    const types = {tcp:'TCP',raw:'TCP',ws:'WebSocket',grpc:'gRPC',http:'HTTP',h2:'HTTP/2',
      httpupgrade:'HTTP upgrade',xhttp:'XHTTP',splithttp:'SplitHTTP',kcp:'mKCP',quic:'QUIC'};
    const layers = {tls:'TLS',reality:'REALITY',none:'None'};
    const t = recognized(transport, types, 'Not specified');
    const s = recognized(security, layers, 'Not specified');
    if (t === 'Other' || s === 'Other') warning += ' Some transport/security settings are not recognized by this checker.';
    return {
      ok:true, protocol, port, transport:t, security:s, warning:warning.trim(),
      message:'Basic format passes. Server access and credentials have not been tested.'
    };
  }

  function inspect(input) {
    if (typeof input !== 'string') return fail('Enter one supported configuration link.');
    if (input.length > MAX) return fail('Configuration is too long. Paste one share link, not a subscription or file.');
    const source = input.trim();
    if (!source) return fail('Enter one VLESS, VMess or Trojan share link.');
    if (/\r|\n/.test(source) || !clean.test(source)) return fail('Use one configuration link without spaces or line breaks.');
    if (/^vmess:\/\//i.test(source)) {
      let record;
      try { record = vmessData(source.slice(8)); } catch {
        return fail('VMess share link is not valid base64 JSON.');
      }
      if (!validHost(record.add) || !portNumber(record.port)) return fail('VMess address or port is missing or invalid.');
      if (typeof record.id !== 'string' || !id.test(record.id)) return fail('VMess client ID should be a UUID.');
      return summarize('VMess',portNumber(record.port),record.net,record.tls);
    }
    const match = /^(vless|trojan):\/\/([^/?#]*)(?:\?([^#]*))?(?:#.*)?$/i.exec(source);
    if (!match) return fail('Unsupported format. Use one vless://, vmess:// or trojan:// share link, not a subscription URL.');
    const protocol = match[1].toLowerCase();
    const authority = /^(.*?)@(\[[0-9a-f:.]+\]|[^:@]+):(\d+)$/i.exec(match[2]);
    if (!authority || !validHost(authority[2]) || !portNumber(authority[3])) {
      return fail('The address or port is missing or invalid.');
    }
    let secret;
    try { secret = decodeURIComponent(authority[1]); } catch { return fail('The credential contains invalid URL encoding.'); }
    if (!secret || !clean.test(secret) || secret.length > 512 || authority[1].includes('@')) {
      return fail('A valid-looking credential is required.');
    }
    const params = new URLSearchParams(match[3] || '');
    let warning = '';
    if (protocol === 'vless' && !id.test(secret)) {
      warning = 'Non-UUID client ID: compatibility depends on your VLESS client/server.';
    }
    if (['type','security','encryption'].some(key => params.getAll(key).length > 1)) {
      return fail('Repeated transport or encryption settings make the configuration ambiguous.');
    }
    return summarize(protocol === 'vless' ? 'VLESS' : 'Trojan', portNumber(authority[3]),
      params.get('type'), params.get('security') || (protocol === 'trojan' ? 'tls' : null), warning);
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = inspect;
  if (typeof document === 'undefined') return;
  const secretInput = document.getElementById('config-value');
  const check = document.getElementById('config-check');
  const reset = document.getElementById('config-clear');
  const result = document.getElementById('config-result');
  const details = document.getElementById('config-details');
  const warning = document.getElementById('config-warning');
  if (!secretInput || !check || !reset || !result || !details || !warning) return;

  function show(output) {
    result.textContent = output.message;
    result.dataset.state = output.ok ? 'pass' : 'error';
    details.hidden = !output.ok;
    warning.hidden = !output.warning;
    warning.textContent = output.warning || '';
    for (const field of ['protocol','port','transport','security']) {
      document.getElementById('config-' + field).textContent = output.ok ? output[field] : '—';
    }
  }
  function clear() {
    secretInput.value = '';
    result.textContent = 'Not checked yet.';
    delete result.dataset.state;
    details.hidden = true;
    warning.hidden = true;
    warning.textContent = '';
    for (const field of ['protocol','port','transport','security']) {
      document.getElementById('config-' + field).textContent = '—';
    }
  }
  check.addEventListener('click', () => {
    const output = inspect(secretInput.value);
    secretInput.value = '';
    show(output);
  });
  reset.addEventListener('click', () => {
    clear();
    secretInput.focus();
  });
  secretInput.addEventListener('input', () => {
    // Do not reveal a former result while a new configuration is pending.
    result.textContent = 'Ready to check.';
    delete result.dataset.state;
    details.hidden = warning.hidden = true;
  });
  secretInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') { event.preventDefault(); check.click(); }
  });
  window.addEventListener('pagehide', clear);
  window.addEventListener('pageshow', clear);
})();
