/* A bounded same-origin download sample, initiated only by a button press. */
(() => {
  const start = document.getElementById('check-speed');
  const speed = document.getElementById('download-speed');
  const responseTime = document.getElementById('response-time');
  const status = document.getElementById('sample-status');
  let controller;

  start.addEventListener('click', async () => {
    if (controller) {
      controller.abort();
      return;
    }
    start.textContent = 'Cancel check';
    controller = new AbortController();
    const timeout = setTimeout(() => controller.abort('timeout'), 30000);
    speed.textContent = responseTime.textContent = '—';
    const timings = [];
    let bytes = 0;
    const begin = performance.now();
    try {
      for (let i = 0; i < 3; i++) {
        status.textContent = 'Downloading sample ' + (i + 1) + ' of 3…';
        const sent = performance.now();
        const result = await fetch('/assets/images/vex.jpg?sample=' + Date.now() + '-' + i, {
          cache: 'no-store', redirect: 'error', credentials: 'omit', signal: controller.signal
        });
        if (!result.ok || !result.headers.get('Content-Type')?.startsWith('image/')) throw Error();
        timings.push(performance.now() - sent);
        const buffer = await result.arrayBuffer();
        if (!buffer.byteLength) throw Error();
        bytes += buffer.byteLength;
      }
      const elapsed = performance.now() - begin;
      if (elapsed < 1) throw Error();
      speed.textContent = (bytes * 8 / elapsed / 1000).toFixed(2);
      responseTime.textContent = Math.round(timings.sort((a,b) => a-b)[1]);
      status.textContent = (bytes / 1000000).toFixed(2) + ' MB in ' + (elapsed / 1000).toFixed(2) +
        ' s, including three requests. Response is the median time to receive headers.';
    } catch {
      status.textContent = controller.signal.reason === 'timeout' ? 'Check timed out. Try again.' :
        controller.signal.aborted ? 'Check cancelled.' : 'Could not measure this connection. Try again.';
    } finally {
      clearTimeout(timeout);
      controller = null;
      start.textContent = 'Run again';
    }
  });
})();
