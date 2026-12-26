/* Local plain-background remover. No file data leaves the browser. */
(() => {
  const root = document.getElementById('cutout');
  if (!root) return;
  root.setAttribute('aria-label', 'Background remover');
  root.innerHTML = `
    <div class="cut-stage">
      <div class="cut-preview" id="cut-preview">
        <div id="cut-empty">
          <svg viewBox="0 0 100 80" width="100" height="80" fill="none" aria-hidden="true">
            <rect x="6" y="19" width="67" height="47" rx="8" stroke="#777780" stroke-width="2" stroke-dasharray="5 4" transform="rotate(-12 40 43)"/>
            <g transform="rotate(9 55 40)">
              <rect x="23" y="12" width="68" height="52" rx="9" fill="#221e24" stroke="#ff7377" stroke-width="2"/>
              <circle cx="71" cy="27" r="6" fill="#ff7377"/>
              <path d="M30 56 47 33 60 49 69 41 83 56Z" fill="#e3343f"/>
            </g>
          </svg>
          <button type="button" class="cut-primary" id="cut-choose">Choose photo</button>
          <p>Drop a JPG, PNG or WebP here · Up to 12 MB</p>
          <p>Processed on this device. No upload.</p>
        </div>
        <input id="cut-file" type="file" accept="image/jpeg,image/png,image/webp" hidden>
        <canvas id="cut-canvas" role="img" aria-label="Photo preview. Tap to sample the original background color, or use the color picker." hidden></canvas>
      </div>
      <div class="cut-row" id="cut-toolbar" hidden>
        <button type="button" id="cut-change">Change photo</button>
        <label><input type="checkbox" id="cut-original"> Show original</label>
        <button type="button" id="cut-clear">Clear</button>
      </div>
      <p id="cut-status" role="status"></p>
    </div>
    <div class="cut-settings">
      <h2>Plain backgrounds only</h2>
      <p>Tap the background or pick a color. Adjust tolerance to remove similar colors connected to the edges. Checks show transparency.</p>
      <p lang="si">තනි පාට පසුබිමක් ඇති ඡායාරූපයක් තෝරන්න. පසුබිම මත තට්ටු කර පාට තෝරන්න. අවශ්‍ය නම් Tolerance වෙනස් කර PNG ගොනුව බාගන්න.</p>
      <fieldset disabled>
        <legend class="sr-only">Background settings</legend>
        <label class="cut-row" for="cut-color">Background color <input id="cut-color" type="color" value="#ffffff"></label>
        <label class="cut-row" for="cut-range">Tolerance <output id="cut-value" for="cut-range">32</output></label>
        <input id="cut-range" type="range" min="0" max="255" value="32">
        <div class="cut-row">
          <button type="button" id="cut-reset">Reset</button>
          <button type="button" class="cut-primary" id="cut-save" disabled>Download PNG</button>
        </div>
      </fieldset>
      <p class="cut-note">Large photos are resized to fit 6 megapixels and 4096 px per side.</p>
    </div>`;

  const get = id => root.querySelector('#cut-' + id);
  const canvas = get('canvas'), ctx = canvas.getContext('2d');
  const color = get('color'), range = get('range'), save = get('save');
  const file = get('file'), original = get('original'), status = get('status');
  const settings = root.querySelector('fieldset');
  let source, result, visited, queue, initialColor, timer, revision = 0;

  function hex(data, offset) {
    return '#' + Array.from(data.subarray(offset, offset + 3), c => c.toString(16).padStart(2, '0')).join('');
  }

  function border(width, height, visit) {
    for (let x = 0; x < width; x++) {
      visit(x);
      visit((height - 1) * width + x);
    }
    for (let i = width; i < (height - 1) * width; i += width) {
      visit(i);
      visit(i + width - 1);
    }
  }

  // Count nearby edge colors together so JPEG noise doesn't split the vote.
  function estimate({data, width, height}) {
    const counts = new Uint32Array(4096);
    let best = 0, sample = '#ffffff';
    border(width, height, i => {
      const k = 4 * i;
      if (data[k + 3] < 128) return;
      const bin = (data[k] >> 4) * 256 + (data[k + 1] >> 4) * 16 + (data[k + 2] >> 4);
      if (++counts[bin] > best) {
        best = counts[bin];
        sample = hex(data, k);
      }
    });
    return sample;
  }

  function preview() {
    ctx.putImageData(original.checked ? source : result, 0, 0);
  }

  // Four-way flood fill from all edges, always comparing against the original.
  function render() {
    const {width, height, data} = source;
    const [r, g, b] = color.value.slice(1).match(/../g).map(v => parseInt(v, 16));
    const limit = Number(range.value);
    let end = 0, removed = 0;
    result.data.set(data);
    visited.fill(0);
    function visit(i) {
      if (visited[i]) return;
      visited[i] = 1;
      const k = i * 4;
      if (data[k + 3]) {
        if (Math.abs(data[k] - r) > limit || Math.abs(data[k + 1] - g) > limit ||
            Math.abs(data[k + 2] - b) > limit) return;
        result.data[k + 3] = 0;
        removed++;
      }
      queue[end++] = i;
    }
    border(width, height, visit);
    for (let head = 0; head < end; head++) {
      const i = queue[head];
      if (i % width) visit(i - 1);
      if (i % width < width - 1) visit(i + 1);
      if (i >= width) visit(i - width);
      if (i + width < visited.length) visit(i + width);
    }
    preview();
    const empty = end === visited.length;
    save.disabled = !removed || empty;
    status.textContent = empty ? 'Nothing left. Reduce tolerance or pick a different color.' :
      !removed ? 'No edge match. Pick the background color or increase tolerance.' :
      width + ' × ' + height + ' px · Transparent PNG ready';
  }

  function update() {
    clearTimeout(timer);
    get('value').value = range.value;
    original.checked = false;
    save.disabled = true;
    status.textContent = 'Updating preview…';
    timer = setTimeout(render, 90);
  }

  function reset() {
    color.value = initialColor;
    range.value = range.defaultValue;
    update();
  }

  function clear() {
    revision++;
    clearTimeout(timer);
    source = result = visited = queue = null;
    canvas.width = canvas.height = 1;
    settings.disabled = canvas.hidden = get('toolbar').hidden = save.disabled = true;
    get('empty').hidden = false;
    color.value = color.defaultValue;
    get('value').value = range.value = range.defaultValue;
    status.textContent = '';
  }

  async function openPhoto(photo) {
    if (!photo) return;
    const request = ++revision;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(photo.type) || photo.size > 12000000) {
      status.textContent = 'Choose a JPG, PNG or WebP up to 12 MB.';
      return;
    }
    status.textContent = 'Reading photo…';
    const url = URL.createObjectURL(photo);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      if (request !== revision) return;
      clear();
      const w = image.naturalWidth, h = image.naturalHeight;
      const scale = Math.min(1, 4096 / Math.max(w, h), Math.sqrt(6000000 / (w * h)));
      canvas.width = Math.max(1, Math.floor(w * scale));
      canvas.height = Math.max(1, Math.floor(h * scale));
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      source = ctx.getImageData(0, 0, canvas.width, canvas.height);
      result = ctx.createImageData(canvas.width, canvas.height);
      visited = new Uint8Array(canvas.width * canvas.height);
      queue = new Uint32Array(visited.length);
      initialColor = estimate(source);
      settings.disabled = canvas.hidden = get('toolbar').hidden = false;
      get('empty').hidden = true;
      reset();
    } catch {
      status.textContent = 'Could not read that photo. Try a smaller JPG, PNG or WebP.';
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  get('choose').onclick = get('change').onclick = () => file.click();
  file.onchange = () => { openPhoto(file.files[0]); file.value = ''; };
  get('preview').ondragover = e => e.preventDefault();
  get('preview').ondrop = e => { e.preventDefault(); openPhoto(e.dataTransfer.files[0]); };
  get('clear').onclick = () => { clear(); get('choose').focus(); };
  color.oninput = range.oninput = update;
  get('reset').onclick = reset;
  original.onchange = preview;
  canvas.onclick = e => {
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) * canvas.width / rect.width);
    const y = Math.floor((e.clientY - rect.top) * canvas.height / rect.height);
    if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return;
    const offset = 4 * (y * canvas.width + x);
    if (!source.data[offset + 3]) return;
    color.value = hex(source.data, offset);
    update();
  };

  save.onclick = () => {
    original.checked = false;
    preview();
    canvas.toBlob(blob => {
      if (!blob) { status.textContent = 'Could not create PNG. Try a smaller photo.'; return; }
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'vexora-cutout.png';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    }, 'image/png');
  };
})();
