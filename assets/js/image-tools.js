/* Browser-only image tools. Files stay in memory, never in requests or web storage. */
(() => {
  'use strict';
  const root = document.getElementById('image-tool');
  if (!root) return;
  const pdf = root.dataset.tool === 'pdf';
  const maxPages = 30;
  const maxBytes = 30000000;
  const files = [];
  const instruction = pdf
    ? 'Choose photos, set the page order with the arrows, then create and download one PDF.'
    : 'JPEG quality adjusts first, then dimensions if needed.';
  const sinhala = pdf
    ? 'ඡායාරූප තෝරන්න. ඊතල භාවිතයෙන් පිටු අනුපිළිවෙළ සකසා PDF ගොනුව සාදා බාගන්න.'
    : 'ඡායාරූපයක් තෝරා උපරිම ප්‍රමාණය KB වලින් සකසන්න. අවශ්‍ය නම් රූපයේ මානයන් ද අඩු වේ. සම්පීඩනය කළ පසු JPG ගොනුව බාගන්න.';
  root.innerHTML = `
    <div class="im-body">
      <div class="im-help"><p>${instruction}</p><p lang="si">${sinhala}</p></div>
      <label class="im-picker">
        <svg width="36" height="36" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M19 5H6a3 3 0 0 0-3 3v16a3 3 0 0 0 3 3h19a3 3 0 0 0 3-3V14M22 7h8m-4-4v8"/>
          <circle cx="11" cy="13" r="2.2"/><path d="m4 24 7-5 4 3 6-7 7 7"/>
        </svg>
        <strong>${pdf ? 'Choose images' : 'Choose an image'}</strong>
        <span id="image-formats">JPG, PNG, WebP · ${pdf ? 'Up to 30 images, 30 MB each' : 'Up to 30 MB'}</span>
        <input type="file" id="image-files" accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif" ${pdf ? 'multiple' : ''} aria-label="${pdf ? 'Choose images' : 'Choose an image'}" aria-describedby="image-formats">
      </label>
      <p id="image-errors" role="alert"></p>
      <ol id="image-list" aria-label="${pdf ? 'PDF page order' : 'Selected image'}"></ol>
      ${pdf ? '' : `<div class="im-compression">
        <label for="image-limit">Maximum size <span>(KB)</span></label>
        <input id="image-limit" type="number" inputmode="numeric" min="1" max="30000" step="1" value="200" required aria-describedby="image-cap">
        <div class="im-presets" role="group" aria-label="Size presets">
          ${[100, 200, 500].map(n => `<button type="button" data-kb="${n}" aria-pressed="${n === 200}">${n} KB</button>`).join('')}
        </div>
      </div>`}
      <p id="image-cap">${pdf ? 'One photo per A4 page. Orientation follows the photo. No cropping.' : '1 KB = 1,000 bytes. Your result may be smaller than the limit.'} Transparent areas become white.</p>
      <div class="im-actions">
        <button type="button" id="image-run" disabled>${pdf ? 'Create PDF' : 'Compress image'}</button>
        <a id="image-download" hidden download="${pdf ? 'vexora-photos.pdf' : 'vexora-compressed.jpg'}">Download ${pdf ? 'PDF' : 'JPG'} ↓</a>
      </div>
      <p id="image-status" role="status" aria-atomic="true"></p>
    </div>
    <div class="im-privacy">
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="3"/><path d="M7 10V7a5 5 0 1 1 10 0v3M12 14v3"/></svg>
      <p>Processed on this device. No uploads.<br><span lang="si">ඔබේ ඡායාරූප මෙම උපාංගය තුළ පමණක් සැකසේ.</span></p>
    </div>`;

  const el = id => root.querySelector('#image-' + id);
  const picker = el('files'), list = el('list'), limit = el('limit');
  const run = el('run'), download = el('download'), status = el('status'), errors = el('errors');
  const zone = picker.parentNode;
  const bytes = n => n.toLocaleString('en-US') + ' bytes';
  const kb = n => (n / 1000).toLocaleString('en-US', { maximumFractionDigits: 3 }) + ' KB';
  let busy = false;

  function invalidate() {
    if (download.hasAttribute('href')) URL.revokeObjectURL(download.href);
    download.removeAttribute('href');
    download.hidden = true;
    status.textContent = '';
  }

  function lock(value) {
    busy = value;
    root.querySelectorAll('button, input').forEach(node => { node.disabled = value; });
    zone.classList.toggle('im-busy', value);
    if (!value) {
      run.disabled = !files.length;
      list.querySelector('li:first-child [data-action=up]')?.setAttribute('disabled', '');
      list.querySelector('li:last-child [data-action=down]')?.setAttribute('disabled', '');
    }
  }

  // Decode a single photo at a time. The browser applies EXIF orientation before drawing.
  async function withImage(file, draw) {
    const url = URL.createObjectURL(file);
    const img = new Image();
    try {
      img.src = url;
      await img.decode();
      if (!img.naturalWidth || !img.naturalHeight) throw new Error();
      return await draw(img);
    } finally {
      img.removeAttribute('src');
      URL.revokeObjectURL(url);
    }
  }

  function drawImage(img, longest) {
    const scale = Math.min(1, longest / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error();
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  function jpeg(canvas, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => {
        if (blob && blob.size && blob.type === 'image/jpeg') resolve(blob);
        else reject(new Error());
      }, 'image/jpeg', quality);
    });
  }

  async function prepare(file) {
    return withImage(file, async img => {
      const thumb = drawImage(img, 112);
      const item = {
        name: file.name, size: file.size, preview: thumb.toDataURL('image/jpeg', .85),
        width: img.naturalWidth, height: img.naturalHeight
      };
      thumb.width = 0;
      if (pdf) {
        // Keep compact, encoded page data instead of multiple full-resolution bitmaps.
        const page = drawImage(img, 2400);
        item.width = page.width;
        item.height = page.height;
        try { item.jpeg = await jpeg(page, .9); }
        finally { page.width = 0; }
      } else item.file = file;
      return item;
    });
  }

  async function compress(img, cap) {
    let length = Math.min(4096, Math.max(img.naturalWidth, img.naturalHeight));
    while (length >= 1) {
      const canvas = drawImage(img, length);
      const { width, height } = canvas;
      try {
        let low = .36, high = .94;
        const best = await jpeg(canvas, high);
        if (best.size <= cap) return { blob: best, width, height };
        let fit = await jpeg(canvas, low);
        if (fit.size <= cap) {
          for (let i = 0; i < 7; i++) {
            const middle = (low + high) / 2;
            const attempt = await jpeg(canvas, middle);
            if (attempt.size <= cap) { fit = attempt; low = middle; }
            else high = middle;
          }
          return { blob: fit, width, height };
        }
        if (length === 1) break;
        length = Math.max(1, Math.floor(length * Math.min(.82, .9 * Math.sqrt(cap / fit.size))));
      } finally { canvas.width = 0; }
    }
    return null;
  }

  // Small PDF 1.4 writer: one JPEG XObject per page. Only numeric layout data and
  // canvas-encoded bytes enter the PDF. Offsets are counted in bytes, not JS characters.
  function buildPdf() {
    const chunks = [], offsets = [0];
    let position = 0;
    function append(data) {
      const part = typeof data === 'string' ? new TextEncoder().encode(data) : data;
      position += part.size ?? part.byteLength;
      chunks.push(part);
    }
    function object(id, contents, stream) {
      offsets[id] = position;
      append(`${id} 0 obj\n<< ${contents}`);
      if (stream) {
        append(` /Length ${stream.size} >>\nstream\n`);
        append(stream);
        append('\nendstream');
      } else append(' >>');
      append('\nendobj\n');
    }
    append('%PDF-1.4\n');
    append(new Uint8Array([37, 226, 227, 207, 211, 10]));
    object(1, '/Type /Catalog /Pages 2 0 R');
    const kids = files.map((_, i) => (3 + i * 3) + ' 0 R').join(' ');
    object(2, `/Type /Pages /Count ${files.length} /Kids [${kids}]`);
    files.forEach(({ width, height, jpeg }, i) => {
      const id = i * 3 + 3;
      const [w, h] = width > height ? [841.89, 595.28] : [595.28, 841.89];
      const scale = Math.min((w - 36) / width, (h - 36) / height);
      const x = width * scale, y = height * scale;
      const matrix = [x, 0, 0, y, (w - x) / 2, (h - y) / 2].map(n => n.toFixed(3)).join(' ');
      object(id, `/Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Photo ${id + 1} 0 R >> >> /Contents ${id + 2} 0 R`);
      object(id + 1, `/Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`, jpeg);
      object(id + 2, '', new Blob([`q\n${matrix} cm\n/Photo Do\nQ`]));
    });
    const xref = position;
    append(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
    offsets.slice(1).forEach(n => append(String(n).padStart(10, '0') + ' 00000 n \n'));
    append(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    return new Blob(chunks, { type: 'application/pdf' });
  }

  function render() {
    list.replaceChildren();
    files.forEach((file, index) => {
      const row = document.createElement('li');
      row.innerHTML = '<img alt="" width="52" height="52"><div class="im-details"><strong></strong><span></span></div><div class="im-controls"></div>';
      row.querySelector('img').src = file.preview;
      row.querySelector('strong').textContent = (pdf ? (index + 1) + '. ' : '') + file.name;
      row.querySelector('span').textContent = kb(file.size);
      const controls = row.querySelector('.im-controls');
      const actions = pdf ? [['up','↑','Move up'], ['down','↓','Move down']] : [];
      actions.push(['remove','×','Remove']);
      for (const [action, glyph, label] of actions) {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.action = action;
        button.textContent = glyph;
        button.title = label;
        button.setAttribute('aria-label', label + ' ' + file.name);
        controls.append(button);
      }
      list.append(row);
    });
    lock(false);
  }

  async function select(selected) {
    if (busy || !selected.length) return;
    lock(true);
    invalidate();
    errors.textContent = '';
    const warnings = [];
    const batch = Array.from(selected).slice(0, pdf ? maxPages - files.length : 1);
    if (batch.length < selected.length) warnings.push(pdf ? 'Up to 30 pages per PDF.' : 'Only the first image was used.');
    for (const [i, file] of batch.entries()) {
      status.textContent = 'Preparing image ' + (i + 1) + ' of ' + batch.length + '…';
      if (file.size > maxBytes) {
        warnings.push(file.name + ' exceeds 30 MB.');
        continue;
      }
      if (!/^image\/(jpeg|png|webp|heic|heif|avif)$/i.test(file.type) &&
          (file.type || !/\.(jpe?g|png|webp|heic|heif|avif)$/i.test(file.name))) {
        warnings.push('Unsupported file. Choose JPG, PNG or WebP.');
        continue;
      }
      try {
        const item = await prepare(file);
        if (!pdf) files.length = 0;
        files.push(item);
      } catch {
        warnings.push('Cannot read ' + file.name + '. Try a smaller JPG, PNG or WebP.');
      }
    }
    errors.textContent = warnings.slice(0, 2).join(' ');
    status.textContent = files.length ? (pdf ? files.length + (files.length === 1 ? ' page' : ' pages') + ' ready' : 'Image ready') : '';
    render();
  }

  picker.addEventListener('change', () => {
    const selected = Array.from(picker.files);
    picker.value = '';
    select(selected);
  });
  zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('im-drag'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('im-drag'));
  zone.addEventListener('drop', e => {
    e.preventDefault();
    zone.classList.remove('im-drag');
    select(e.dataTransfer.files);
  });

  list.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (busy || !button) return;
    const action = button.dataset.action;
    const index = Array.from(list.children).indexOf(button.closest('li'));
    const target = action === 'up' ? index - 1 : action === 'down' ? index + 1 : index;
    if (target < 0 || target >= files.length) return;
    invalidate();
    errors.textContent = '';
    const [file] = files.splice(index, 1);
    if (action !== 'remove') files.splice(target, 0, file);
    render();
    const row = list.children[Math.min(target, files.length - 1)];
    const next = row?.querySelector('[data-action="' + action + '"]:enabled') || row?.querySelector('button:enabled') || picker;
    next.focus();
    status.textContent = action === 'remove' ? 'Removed ' + file.name : 'Moved ' + file.name + ' to page ' + (target + 1);
  });

  if (limit) {
    const presets = root.querySelectorAll('[data-kb]');
    function updateCap() {
      invalidate();
      errors.textContent = '';
      presets.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.kb === limit.value)));
    }
    limit.addEventListener('input', updateCap);
    presets.forEach(b => b.addEventListener('click', () => { limit.value = b.dataset.kb; updateCap(); }));
  }

  run.addEventListener('click', async () => {
    if (busy || !files.length || (limit && !limit.reportValidity())) return;
    invalidate();
    errors.textContent = '';
    lock(true);
    status.textContent = pdf ? 'Creating PDF…' : 'Compressing image…';
    try {
      const result = pdf ? { blob: buildPdf() } : await withImage(files[0].file, img => compress(img, limit.valueAsNumber * 1000));
      if (!result) {
        errors.textContent = 'Cannot fit this photo under that limit. Increase the KB limit and try again.';
        status.textContent = '';
        return;
      }
      const { blob, width, height } = result;
      download.href = URL.createObjectURL(blob);
      download.hidden = false;
      const details = pdf ? files.length + (files.length === 1 ? ' page' : ' pages') : width + ' × ' + height + ' px';
      status.textContent = details + ' · ' + kb(blob.size) + ' (' + bytes(blob.size) + ')';
      download.focus();
    } catch {
      errors.textContent = 'Could not process the image. Try a smaller file or fewer photos.';
      status.textContent = '';
    } finally { lock(false); }
  });
})();
