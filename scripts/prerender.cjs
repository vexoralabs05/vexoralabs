/* Generate crawlable default listings with precisely the same renderers used by the site.
 * Run npm run build after editing assets/js/data.js, card templates or prices. */
const fs = require('node:fs');
const { JSDOM } = require('jsdom');
const pages = {
  'index.html': ['storefront', ['home-offers', 'home-plans']],
  'vpn.html': ['vpn', ['vpn-grid']],
  'software.html': ['software', ['softwareGrid']],
  'pricing.html': ['pricing', ['vpn-plan-grid', 'software-table-body']]
};
for (const [file, [script, ids]] of Object.entries(pages)) {
  let html = fs.readFileSync(file, 'utf8');
  const dom = new JSDOM(html, { url: 'https://vexoralabs.com.lk/' + script, runScripts: 'outside-only', pretendToBeVisual: true });
  const { window } = dom;
  window.matchMedia = () => ({ matches: true, addListener(){}, removeListener(){} });
  for (const name of ['data', 'main', script]) window.eval(fs.readFileSync('assets/js/' + name + '.js', 'utf8'));
  for (const id of ids) {
    const rendered = window.document.getElementById(id).innerHTML;
    if (!rendered.trim() || rendered.includes('Dynamically rendered by JS')) throw new Error('Empty render: ' + id);
    const start = '<!-- VEXORA_STATIC_START:' + id + ' -->';
    const end = '<!-- VEXORA_STATIC_END:' + id + ' -->';
    if (html.includes(start)) {
      html = html.slice(0, html.indexOf(start) + start.length) + '\n' + rendered + '\n' + html.slice(html.indexOf(end));
    } else {
      const pattern = new RegExp('(<(?:div|tbody)\\b[^>]*id="' + id + '"[^>]*>)[\\s]*(?:<!--[\\s\\S]*?-->[\\s]*)?(</(?:div|tbody)>)');
      if (!pattern.test(html)) throw new Error('Missing empty container: ' + id);
      html = html.replace(pattern, (_, open, close) => open + '\n' + start + '\n' + rendered + '\n' + end + '\n' + close);
    }
  }
  if (!html.includes('<noscript>')) html = html.replace('</main>', '<noscript><p class="p-4 text-center">For help and ordering, <a href="/contact" class="underline">contact Vexora Labs</a>. Enable JavaScript to use filters and interactive pricing.</p></noscript>\n</main>');
  fs.writeFileSync(file, html);
  window.close();
  console.log('Pre-rendered', file, ids.join(', '));
}
