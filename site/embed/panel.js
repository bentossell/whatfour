function initWebsite() {
  const form = $('website');
  let mode = 'card',
    s,
    code = '',
    timer;
  const reset = () => {
    $('webCopy').querySelector('span').textContent = 'Copy HTML';
  };
  function refresh() {
    if (!s) return;
    const isCard = mode === 'card';
    $('webCardFields').hidden = !isCard;
    $('webAppRow').hidden = isCard;
    $('themeRow').hidden = mode === 'link';
    for (const b of form.querySelectorAll('[data-mode]'))
      b.setAttribute('aria-pressed', mode === b.dataset.mode);
    const opts = {
      mode,
      title: $('webName').value,
      hint: $('webHint').value,
      qr: $('webQR').checked,
      words: !!$('webWords')?.checked,
      dark: $('webDark').checked,
      apple: $('webMapApp').selectedIndex === 1,
    };
    const html = makeSpotHTML(s, opts, qrcode);
    const box = $('webExample');
    box.dataset.surface = mode === 'link' ? '' : opts.dark ? 'night' : 'day';
    if (code !== html) {
      code = html;
      box.innerHTML = html;
      $('webSource').value = code;
      const bytes = new Blob([code]).size;
      $('webSize').textContent =
        (bytes < 1024 ? bytes + ' bytes' : (bytes / 1024).toFixed(1) + ' KB') + ' · 1 line';
      reset();
    }
    $('webHelp').textContent = isCard
      ? 'Paste into a custom HTML block. No scripts or remote assets. Only following a link opens another site.'
      : 'Paste into a custom HTML block. Opens ' +
        (opts.apple ? 'Apple' : 'Google') +
        ' Maps directly, without WhatFour.';
  }
  function setLocation(cell, name, hint = '') {
    s = { ...cell };
    $('webName').value = name || 'Find us';
    $('webHint').value = hint;
    $('webCode').open = false;
    refresh();
  }
  form.querySelectorAll('button[data-mode]').forEach(
    (b) =>
      (b.onclick = () => {
        mode = b.dataset.mode;
        refresh();
      }),
  );
  form.querySelector('.webFields').addEventListener('input', refresh);
  $('webSource').onclick = () => $('webSource').select();
  $('webCopy').onclick = async () => {
    const data = code;
    try {
      await navigator.clipboard.writeText(data);
    } catch {
      $('webCode').open = true;
      $('webSource').focus();
      $('webSource').select();
      if (!document.execCommand('copy')) {
        $('webCopy').querySelector('span').textContent = 'Select & copy';
        return;
      }
    }
    if (data !== code) return;
    clearTimeout(timer);
    $('webCopy').querySelector('span').textContent = 'Copied';
    timer = setTimeout(reset, 1900);
  };
  $('webSave').onclick = () => {
    const html =
      '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Directions</title><body>' +
      code +
      '</body></html>';
    saveText(html, 'directions.html', 'text/html');
  };
  return { refresh, setLocation };
}
