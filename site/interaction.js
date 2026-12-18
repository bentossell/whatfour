// Only committed addresses are copied, announced or encoded in a QR.
const panel = $('card'),
  phrase = $('words');
let confirmTimer;
const linkButton = $('copyLink');
function clearConfirm() {
  clearTimeout(confirmTimer);
  for (const button of metaButtons) button.classList.remove('done');
  panel.classList.remove('confirmed');
  if (linkButton.hasAttribute('data-copied')) {
    linkButton.removeAttribute('data-copied');
    linkButton.innerHTML = icon('link') + 'Copy link';
  }
}
function copyAddress(asLink, anchor) {
  if (!selected || panel.classList.contains('dragging')) return;
  const spot = selected;
  copy(asLink ? fullLink(spot) : spot.words, () => {
    if (selected !== spot || panel.classList.contains('dragging')) return;
    clearConfirm();
    if (asLink) {
      linkButton.setAttribute('data-copied', '');
      linkButton.innerHTML = icon('check') + 'Copied';
    } else {
      panel.classList.add('confirmed');
    }
    notify({
      kind: 'success',
      title: asLink ? 'Link copied' : 'Four words copied',
      anchor: anchor || (asLink ? linkButton : phrase),
    });
    confirmTimer = setTimeout(clearConfirm, 1100);
  });
}
// Preview type may shrink if a longer address needs it, but never grows mid-drag.
function fit() {
  if (panel.hidden || !phrase.firstElementChild) return;
  if (!panel.classList.contains('dragging')) phrase.style.fontSize = '';
  const available = phrase.clientWidth - 1;
  const needed = Math.max(...Array.from(phrase.children, (line) => line.offsetWidth));
  if (needed > available && available > 0) {
    const size = parseFloat(getComputedStyle(phrase).fontSize);
    // Only the text scales; the copy icon needs a fixed amount of space.
    const gap = parseFloat(getComputedStyle(phrase.firstElementChild).paddingRight);
    if (available > gap)
      phrase.style.fontSize = Math.floor((size * (available - gap)) / (needed - gap)) + 'px';
  }
}
function displayWords(button, words) {
  if (!button.firstElementChild)
    button.innerHTML =
      '<span><em></em><b>.</b><em></em><b>.</b></span><span><em></em><b>.</b><em></em></span>';
  const parts = words.split('.');
  button.querySelectorAll('em').forEach((word, i) => {
    if (word.textContent !== parts[i]) word.textContent = parts[i];
  });
}
function writeAddress(s, preview = false) {
  clearConfirm();
  displayWords(phrase, s.words);
  if (preview) return fit();
  phrase.ariaLabel = 'Copy four words: ' + s.words;
  $('addressStatus').textContent = s.words;
}
function activePin() {
  return mapProvider === 'apple' ? applePinEl : marker?.getElement();
}
function play(el, frames, duration, delay = 0) {
  if (!el) return;
  el.getAnimations()
    .filter((a) => a.id === 'settle')
    .forEach((a) => a.cancel());
  if (motion.matches) return;
  el.animate(frames, {
    id: 'settle',
    duration,
    delay,
    fill: 'backwards',
    easing: 'linear',
  });
}
function land() {
  const node = activePin();
  if (!node?.isConnected || document.documentElement.hasAttribute('data-kbd')) return;
  const settle = 'cubic-bezier(.22,.72,.15,1)';
  play(
    node.querySelector('svg'),
    [
      { transform: 'translateY(-10px)', easing: 'cubic-bezier(.3,.08,.6,1)' },
      { transform: 'scale(1.045,.955)', offset: 0.4, easing: settle },
      {
        transform: 'translateY(-1.5px) scale(.99,1.01)',
        offset: 0.72,
        easing: settle,
      },
      { transform: 'none' },
    ],
    240,
  );
  phrase.querySelectorAll('em').forEach((word, i) =>
    play(
      word,
      [
        { opacity: 0.45, transform: 'translateY(4px)', easing: settle },
        { opacity: 1, transform: 'none' },
      ],
      180,
      16 * i,
    ),
  );
  phrase
    .querySelectorAll('b')
    .forEach((dot) =>
      play(
        dot,
        [
          { transform: 'scale(1)', easing: settle },
          { transform: 'scale(1.42)', offset: 0.32, easing: settle },
          { transform: 'scale(1)' },
        ],
        155,
        48,
      ),
    );
}
// Keep one interaction model for the custom MapKit annotation and MapLibre marker.
// Only the pin preview moves during a drag. Release commits the snapped cell once.
function pinPoint(s) {
  if (mapProvider === 'apple') {
    return appleMap.convertCoordinateToPointOnPage(new mapkit.Coordinate(s.lat, s.lng));
  }
  const p = map.project([s.lng, s.lat]);
  const world = 512 * 2 ** map.getZoom();
  p.x += Math.round((innerWidth / 2 - p.x) / world) * world;
  return p;
}
function pinObscured(s) {
  const p = pinPoint(s),
    box = panel.getBoundingClientRect();
  return (
    p.x < 18 ||
    p.x > innerWidth - 18 ||
    p.y < 55 ||
    p.y > innerHeight - 12 ||
    (p.x > box.left - 14 && p.x < box.right + 14 && p.y > box.top - 5 && p.y < box.bottom + 50)
  );
}
function bindPin(node) {
  node.setAttribute('role', 'button');
  node.ariaLabel = 'Map pin. Arrow keys move one cell. Enter zooms in.';
  node.setAttribute('aria-keyshortcuts', 'ArrowRight ArrowLeft ArrowUp ArrowDown Enter');
  node.dataset.tip = 'Drag to move · Click to zoom';
  node.tabIndex = 0;
  const steps = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  let press = null,
    dragged = false;
  function zoom() {
    if (!selected) return;
    const target = satellite ? 18 : receiving ? 19.6 : 19;
    if (map.getZoom() < target - 0.01) focusSpot(target);
  }
  node.addEventListener('keydown', (e) => {
    if (!selected || press || e.metaKey || e.ctrlKey || e.altKey) return;
    if (Object.hasOwn(steps, e.key)) {
      e.preventDefault();
      e.stopPropagation();
      document.documentElement.dataset.kbd = '';
      for (const el of [node, phrase])
        for (const a of el.getAnimations({ subtree: true })) if (a.id === 'settle') a.cancel();
      const [dx, dy] = steps[e.key];
      const lat = selected.lat + dy * (selected.north - selected.south);
      const lng = selected.lng + dx * (selected.east - selected.west);
      if (Math.abs(lat) >= 85.0511) return;
      const s = four.encode(lat, ((lng + 540) % 360) - 180);
      if (!s) return;
      map.stop?.();
      pick(s, '', false);
      if (pinObscured(s)) focusSpot(map.getZoom(), false);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      zoom();
    }
  });
  // Neither provider should interpret a pin gesture as a map pan or a new map click.
  for (const type of ['mousedown', 'dblclick'])
    node.addEventListener(type, (e) => e.stopPropagation());
  node.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) e.stopPropagation();
  });
  // A pinch may start with either finger over the marker. Never turn it into
  // a drag, a map tap or a synthetic pin click when the fingers lift.
  function secondFinger(e) {
    if (e.pointerType !== 'touch' || e.isPrimary) return;
    dragged = true;
    cancel();
  }
  node.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!dragged || !e.detail) zoom();
  });
  node.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary) return secondFinger(e);
    if (e.button !== 0 || !selected || press) return;
    e.stopPropagation();
    map.stop?.();
    dragged = false;
    node.setPointerCapture(e.pointerId);
    press = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      origin: pinPoint(selected),
      spot: selected,
      dragging: false,
      lastWords: selected.words,
    };
    window.addEventListener('blur', cancel);
    window.addEventListener('pointerdown', secondFinger, true);
  });
  function lift() {
    dragged = press.dragging = true;
    clearResults();
    q.blur();
    clearConfirm();
    closeShareMenu();
    closeTip();
    const size = parseFloat(getComputedStyle(phrase).fontSize);
    panel.classList.add('dragging');
    phrase.style.fontSize = Math.min(size, Math.floor(phrase.clientWidth / 10.6)) + 'px';
    fit();
    panel.inert = true;
    node.classList.add('held');
    node
      .querySelector('svg')
      .getAnimations()
      .forEach((a) => a.cancel());
    if (mapProvider === 'apple') {
      if (appleSpot) appleMap.removeOverlay(appleSpot);
      appleSpot = null;
    } else map.getSource('spot')?.setData(empty());
  }
  function moveToPointer(e) {
    const dx = e.clientX - press.x,
      dy = e.clientY - press.y;
    if (!press.dragging) {
      if (Math.hypot(dx, dy) < 4) return;
      lift();
    }
    const x = press.origin.x + dx,
      y = press.origin.y + dy;
    if (mapProvider === 'apple') {
      const pos = appleMap.convertPointOnPageToCoordinate(new DOMPoint(x, y));
      if (!pos || !Number.isFinite(pos.latitude) || !Number.isFinite(pos.longitude)) return;
      applePin.coordinate = pos;
      press.lat = pos.latitude;
      press.lng = pos.longitude;
    } else {
      const pos = map.unproject([x, y]).wrap();
      marker.setLngLat(pos);
      press.lat = pos.lat;
      press.lng = pos.lng;
    }
  }
  function currentCell() {
    if (!Number.isFinite(press.lat) || Math.abs(press.lat) >= 85.0511) return null;
    return four.encode(press.lat, press.lng);
  }
  function preview() {
    if (!press) return;
    press.frame = 0;
    const s = currentCell();
    if (s && s.words !== press.lastWords) {
      press.lastWords = s.words;
      writeAddress(s, true);
    }
  }
  node.addEventListener('pointermove', (e) => {
    if (e.pointerId !== press?.id) return;
    if (press.spot !== selected) return cancel();
    moveToPointer(e);
    if (press.dragging && !press.frame) press.frame = requestAnimationFrame(preview);
  });
  function finish(commit) {
    if (!press) return;
    const changed = press.spot !== selected;
    const dragging = press.dragging;
    const spot = commit && dragging && !changed ? currentCell() : null;
    cancelAnimationFrame(press.frame);
    if (node.hasPointerCapture(press.id)) node.releasePointerCapture(press.id);
    window.removeEventListener('blur', cancel);
    window.removeEventListener('pointerdown', secondFinger, true);
    press = null;
    if (!dragging) return;
    panel.classList.remove('dragging');
    panel.inert = false;
    node.classList.remove('held');
    if (changed) return;
    if (!spot || spot.plus === selected.plus) {
      writeAddress(selected);
      fit();
      renderPin();
      land();
      return;
    }
    pick(spot, '', false);
    if (pinObscured(spot)) focusSpot(map.getZoom());
  }
  function cancel() {
    finish(false);
  }
  node.addEventListener('pointerup', (e) => {
    if (e.pointerId !== press?.id) return;
    e.stopPropagation();
    if (press.spot === selected) moveToPointer(e);
    finish(true);
  });
  for (const type of ['pointercancel', 'lostpointercapture'])
    node.addEventListener(type, (e) => {
      if (e.pointerId === press?.id) cancel();
    });
}

// Share menu: the caret beside Copy link. Opens to the right of the card on
// desktop and upward on phones; the chevron points the way it opens.
const shareMenu = $('shareMenu'),
  shareButton = $('shareMore');
function closeShareMenu(focusButton = false) {
  if (shareMenu.hidden) return;
  shareMenu.hidden = true;
  shareButton.setAttribute('aria-expanded', 'false');
  if (focusButton) shareButton.focus();
}
function openShareMenu() {
  if (!selected || panel.classList.contains('dragging')) return;
  closeTip();
  dropBubble('copy');
  shareMenu.hidden = false;
  shareButton.setAttribute('aria-expanded', 'true');
  if (document.documentElement.hasAttribute('data-kbd'))
    shareMenu.querySelector('[role=menuitem]').focus();
}
shareButton.onclick = () => (shareMenu.hidden ? openShareMenu() : closeShareMenu());
shareButton.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' && !shareMenu.hidden) {
    e.preventDefault();
    shareMenu.querySelector('[role=menuitem]').focus();
  }
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !shareMenu.hidden) {
    e.preventDefault();
    closeShareMenu(true);
  }
});
shareMenu.addEventListener('keydown', (e) => {
  const items = [...shareMenu.querySelectorAll('[role=menuitem]')],
    i = items.indexOf(document.activeElement);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
  } else if (e.key === 'Home' || e.key === 'End') {
    e.preventDefault();
    items[e.key === 'Home' ? 0 : items.length - 1].focus();
  } else if (e.key === 'Escape' || e.key === 'Tab') {
    if (e.key === 'Escape') e.preventDefault();
    closeShareMenu(e.key === 'Escape');
  }
});
// Every item acts once, then the menu closes.
shareMenu.addEventListener('click', (e) => {
  if (e.target.closest('[role=menuitem]')) closeShareMenu();
});
addEventListener(
  'pointerdown',
  (e) => {
    if (!e.target.closest?.('#shareMenu, #shareMore')) closeShareMenu();
  },
  true,
);
$('wordsCopy').onclick = () => copyAddress(false, shareButton);
$('cardBtn').onclick = () => $('saveBtn').onclick();
$('embedBtn').onclick = () => $('toWeb').onclick();

// Shuffle lives beside search on desktop and in the tool rail on phones.
function placeShuffle() {
  const button = $('shuffle'),
    slot = document.querySelector('.shuffleSlot');
  if (phone.matches) {
    slot.append(button);
    button.dataset.side = 'left';
  } else {
    document.querySelector('.searchbar').before(button);
    button.dataset.side = 'bottom';
  }
  slot.hidden = !phone.matches;
}
placeShuffle();
phone.addEventListener('change', placeShuffle);
