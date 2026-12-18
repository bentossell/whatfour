// Feedback: tooltips, copy confirmations and notices.
//   · Tooltips: a short delay for the first, instant for the next while "warm".
//     Mouse and keyboard only; touch never sees hover hints.
//   · Successful copies: a small bubble beside the control that was used.
//   · Notices and errors: a card that stacks, can carry one action and swipes away.
// Both layers use the top layer so they stay visible above open dialogs.

const fine = matchMedia('(hover: hover) and (pointer: fine)');
const announcer = document.createElement('div');
announcer.className = 'announce';
announcer.setAttribute('role', 'status');
document.body.append(announcer);
function announce(text) {
  announcer.textContent = '';
  requestAnimationFrame(() => (announcer.textContent = text));
}
const escapeHTML = (t) =>
  String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Place a floating element beside a target (element or rect), flipping when it would
// leave the viewport. --a is the target's centre along the edge, for the arrow.
function placeFloating(el, target, side, gap) {
  const r = target.getBoundingClientRect ? target.getBoundingClientRect() : target,
    w = el.offsetWidth,
    h = el.offsetHeight;
  let s = side;
  if (s === 'top' && r.top - h - gap < 6) s = 'bottom';
  else if (s === 'bottom' && r.bottom + h + gap > innerHeight - 6) s = 'top';
  else if (s === 'left' && r.left - w - gap < 6) s = 'right';
  else if (s === 'right' && r.right + w + gap > innerWidth - 6) s = 'top';
  let x, y;
  if (s === 'top' || s === 'bottom') {
    x = r.left + r.width / 2 - w / 2;
    y = s === 'top' ? r.top - h - gap : r.bottom + gap;
  } else {
    x = s === 'left' ? r.left - w - gap : r.right + gap;
    y = r.top + r.height / 2 - h / 2;
  }
  const cx = Math.round(Math.min(Math.max(x, 8), innerWidth - w - 8)),
    cy = Math.round(Math.min(Math.max(y, 8), innerHeight - h - 8));
  el.style.left = cx + 'px';
  el.style.top = cy + 'px';
  el.dataset.side = s;
  const a = s === 'top' || s === 'bottom' ? r.left + r.width / 2 - cx : r.top + r.height / 2 - cy;
  el.style.setProperty('--a', Math.round(a) + 'px');
}
function topLayer(className) {
  const el = document.createElement('div');
  el.className = 'layer ' + className;
  el.setAttribute('popover', 'manual');
  document.body.append(el);
  return el;
}
// Re-showing a popover moves it above anything opened since, such as a dialog.
function raise(el) {
  try {
    if (el.matches(':popover-open')) el.hidePopover();
    el.showPopover();
  } catch {
    el.classList.add('static');
  }
}

// ---------- Tooltips ----------
let tipLayer = null;
const tipEl = document.createElement('div');
tipEl.id = 'tip';
tipEl.className = 'tip';
tipEl.setAttribute('role', 'tooltip');
tipEl.dataset.state = 'closed';
let tipTarget = null,
  tipTimer,
  warmUntil = 0,
  pressed = null;
function openTip(t, instant) {
  if (!tipLayer) {
    tipLayer = topLayer('tips');
    tipLayer.append(tipEl);
  }
  raise(tipLayer);
  tipTarget = t;
  const key = fine.matches && t.dataset.key;
  tipEl.innerHTML = `<span>${escapeHTML(t.dataset.tip)}</span>${key ? `<kbd>${key}</kbd>` : ''}`;
  tipEl.removeAttribute('data-instant');
  tipEl.dataset.state = 'closed';
  placeFloating(tipEl, t, t.dataset.side || 'top', 10);
  tipEl.toggleAttribute('data-instant', instant);
  void tipEl.offsetWidth;
  tipEl.dataset.state = 'open';
  t.setAttribute('aria-describedby', 'tip');
}
function closeTip() {
  clearTimeout(tipTimer);
  if (!tipTarget) return;
  tipTarget.removeAttribute('aria-describedby');
  tipTarget = null;
  tipEl.removeAttribute('data-instant');
  tipEl.dataset.state = 'closed';
  warmUntil = performance.now() + 300;
}
function wantTip(t) {
  if (t === tipTarget || t === pressed || t.getAttribute('aria-expanded') === 'true') return;
  clearTimeout(tipTimer);
  const warm = tipTarget || performance.now() < warmUntil;
  if (tipTarget) {
    tipTarget.removeAttribute('aria-describedby');
    tipTarget = null;
  }
  if (warm) openTip(t, true);
  else tipTimer = setTimeout(() => t.isConnected && openTip(t, false), 450);
}
document.addEventListener('pointerover', (e) => {
  if (e.pointerType !== 'mouse') return;
  const t = e.target.closest?.('[data-tip]');
  if (t && !t.closest('[inert]')) wantTip(t);
});
document.addEventListener('pointerout', (e) => {
  if (e.pointerType !== 'mouse') return;
  const t = e.target.closest?.('[data-tip]');
  if (!t || (e.relatedTarget && t.contains(e.relatedTarget))) return;
  if (pressed === t) pressed = null;
  if (t === tipTarget) closeTip();
  else clearTimeout(tipTimer);
});
// Pressing a control hides its hint until the pointer leaves it.
document.addEventListener(
  'pointerdown',
  (e) => {
    pressed = e.target.closest?.('[data-tip]') || null;
    closeTip();
  },
  true,
);
document.addEventListener('focusin', (e) => {
  if (!document.documentElement.hasAttribute('data-kbd')) return;
  const t = e.target.closest?.('[data-tip]');
  if (t && t.getAttribute('aria-expanded') !== 'true') openTip(t, true);
});
document.addEventListener('focusout', closeTip);
addEventListener('keydown', (e) => e.key === 'Escape' && closeTip());
addEventListener('wheel', closeTip, { passive: true });
addEventListener('resize', closeTip);

// ---------- Icons for bubbles and cards ----------
const marks = {
  success: icon('check'),
  error: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 5.5v8M12 18.5h.01"/></svg>',
  info: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 11v7M12 6.5h.01"/></svg>',
  loading: '<span class="spin" aria-hidden="true"></span>',
};

// ---------- Copy bubbles ----------
const bubbles = new Map();
let bubbleLayer = null;
// A control inside a closed menu confirms on the button that opened the menu.
function visibleAnchor(a) {
  if (!a) return null;
  if (!a.isConnected || !a.offsetParent || a.closest('[hidden]')) {
    const menu = a.closest?.('#shareMenu');
    return menu ? $('shareMore') : null;
  }
  return a;
}
function dropBubble(key) {
  const b = bubbles.get(key);
  if (!b) return;
  bubbles.delete(key);
  b.dataset.state = 'out';
  setTimeout(() => b.remove(), 140);
}
function bubble(evt, anchor) {
  bubbleLayer ||= topLayer('bubbles');
  bubbleLayer.setAttribute('aria-hidden', 'true');
  raise(bubbleLayer);
  // One copy confirmation at a time; progress keeps its own slot.
  const key = evt.id || 'copy';
  bubbles.get(key)?.remove();
  bubbles.delete(key);
  const b = document.createElement('div');
  b.className = 'bubble k-' + evt.kind;
  b.innerHTML = `<span class="mark">${marks[evt.kind]}</span><span>${escapeHTML(evt.title)}</span>`;
  b.anchor = anchor;
  bubbleLayer.append(b);
  // Phones: the card fills the bottom of the screen, so card feedback sits just
  // above it while still pointing at the control.
  const card = anchor.closest('#card');
  if (card && phone.matches) {
    const r = anchor.getBoundingClientRect(),
      c = card.getBoundingClientRect();
    placeFloating(b, { left: r.left, width: r.width, top: c.top, bottom: c.top }, 'top', 10);
  } else placeFloating(b, anchor, anchor.dataset.side || 'top', 10);
  closeTip();
  if (anchor.matches?.(':hover')) pressed = anchor;
  bubbles.set(key, b);
  if (evt.kind !== 'loading') setTimeout(() => bubbles.get(key) === b && dropBubble(key), 1800);
}
addEventListener('resize', () => [...bubbles.keys()].forEach(dropBubble));
for (const d of document.querySelectorAll('dialog'))
  d.addEventListener('close', () => {
    for (const [k, b] of bubbles) if (d.contains(b.anchor)) dropBubble(k);
  });

// ---------- Notice cards ----------
let stackEl = null,
  stack = [],
  expanded = false,
  stackTimer = 0;
function card(evt) {
  if (!stackEl) {
    stackEl = topLayer('toasts');
    stackEl.id = 'toasts';
    stackEl.onpointerenter = (e) => e.pointerType === 'mouse' && expand(true);
    stackEl.onpointerleave = () => expand(false);
  }
  raise(stackEl);
  let item = evt.id && stack.find((i) => i.id === evt.id);
  if (!item) {
    item = { id: evt.id, el: document.createElement('div'), drag: 0 };
    item.el.className = 'toast';
    item.el.dataset.state = 'enter';
    stack.unshift(item);
    stackEl.append(item.el);
    swipe(item);
  }
  item.el.setAttribute('role', evt.kind === 'error' ? 'alert' : 'status');
  item.el.innerHTML =
    `<span class="mark k-${evt.kind}">${marks[evt.kind] || marks.info}</span>` +
    `<span class="text"><b>${escapeHTML(evt.title)}</b>${evt.value ? `<small>${escapeHTML(evt.value)}</small>` : ''}</span>` +
    (evt.action ? `<button class="act">${escapeHTML(evt.action.label)}</button>` : '') +
    `<button class="close" aria-label="Dismiss">${icon('x')}</button>`;
  item.el.querySelector('.act')?.addEventListener('click', () => {
    removeCard(item);
    evt.action.run();
  });
  item.el.querySelector('.close').onclick = () => removeCard(item);
  item.life = evt.kind === 'error' ? 7000 : evt.kind === 'loading' ? 0 : 3600;
  item.born = performance.now();
  layout();
  requestAnimationFrame(() => {
    item.el.dataset.state = 'in';
    layout();
  });
  if (!stackTimer) stackTimer = setInterval(tick, 250);
}
function tick() {
  if (expanded || document.hidden) return;
  const now = performance.now();
  for (const i of [...stack]) if (i.life && now - i.born > i.life) removeCard(i);
  if (!stack.length) stackTimer = clearInterval(stackTimer) || 0;
}
function expand(on) {
  expanded = on;
  // Leaving the stack gives every card a little more time to be read.
  if (!on) for (const i of stack) i.born = Math.max(i.born, performance.now() - i.life / 2);
  layout();
}
function layout() {
  if (!stackEl) return;
  const down = phone.matches ? 1 : -1; // phones stack down from the header
  let offset = 0;
  stack.forEach((i, n) => {
    const el = i.el,
      h = el.offsetHeight;
    let y = n * 11 * down,
      s = 1 - n * 0.05,
      o = n > 2 ? 0 : 1;
    if (expanded) {
      y = offset * down;
      s = 1;
      o = 1;
      offset += h + 8;
    }
    if (el.dataset.state === 'enter') {
      y = -18 * down;
      o = 0;
    } else if (el.dataset.state === 'out') {
      y += -14 * down;
      o = 0;
    }
    el.style.zIndex = 100 - n;
    el.style.setProperty('--y', y + i.drag + 'px');
    el.style.setProperty('--s', s);
    el.style.opacity = o;
    el.inert = !expanded && n > 0;
    el.toggleAttribute('data-behind', !expanded && n > 0);
  });
  stackEl.style.height = (expanded ? offset : stack.length ? stack[0].el.offsetHeight + 22 : 0) + 'px';
}
function removeCard(item) {
  if (!stack.includes(item)) return;
  item.el.dataset.state = 'out';
  stack = stack.filter((i) => i !== item);
  layout();
  setTimeout(() => {
    item.el.remove();
    if (!stack.length) expanded = false;
    layout();
  }, 200);
}
function swipe(item) {
  let start = null;
  const el = item.el;
  el.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    start = { y: e.clientY, t: performance.now() };
    el.setPointerCapture(e.pointerId);
    el.classList.add('drag');
  });
  el.addEventListener('pointermove', (e) => {
    if (!start) return;
    const toward = phone.matches ? -1 : 1; // toward the nearest screen edge
    const dy = e.clientY - start.y;
    item.drag = dy * toward > 0 ? dy : dy / 4;
    layout();
  });
  const end = (e) => {
    if (!start) return;
    const toward = phone.matches ? -1 : 1,
      dy = (e.clientY - start.y) * toward,
      v = dy / Math.max(1, performance.now() - start.t);
    start = null;
    el.classList.remove('drag');
    if (dy > 40 || (dy > 10 && v > 0.4)) {
      item.drag += 24 * toward;
      removeCard(item);
    } else {
      item.drag = 0;
      layout();
    }
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}
addEventListener('resize', layout);

// ---------- Entry points ----------
// notify({ kind: 'success' | 'loading' | 'info' | 'error', title, value?, anchor?, id?, action? })
function notify(evt) {
  announce(evt.value ? `${evt.title}. ${evt.value}` : evt.title);
  if (evt.kind === 'error' || evt.kind === 'info') {
    // An error takes over from its own progress bubble.
    if (evt.id) dropBubble(evt.id);
    return card(evt);
  }
  // Progress or success clears an earlier error with the same id.
  if (evt.id) {
    const old = stack.find((i) => i.id === evt.id);
    if (old) removeCard(old);
  }
  const anchor = visibleAnchor(evt.anchor);
  if (anchor) bubble(evt, anchor);
  else if (evt.kind === 'success') card({ ...evt, kind: 'success' });
}
function dismiss(id) {
  dropBubble(id);
  const item = stack.find((i) => i.id === id);
  if (item) removeCard(item);
}
