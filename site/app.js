'use strict';
const $ = (id) => document.getElementById(id),
  lex = ARCHIVE.files['data/english-global.txt'].trim().split(/\s+/),
  four = MapfoldV2(
    MapfoldGlobal(lex),
    JSON.parse(ARCHIVE.files['data/grammar-v2.json']),
    ARCHIVE.files['data/tiles-v2.gamma64'],
  );
const phone = matchMedia('(max-width:720px)'),
  motion = matchMedia('(prefers-reduced-motion:reduce)');
const icons = {
  shuffle:
    'M3 6h2.3c4.8 0 7.1 12 12.2 12H21m-3.5-3.5L21 18l-3.5 3.5M3 18h2.3c1.9 0 3.5-1.9 4.8-4m3.8-4.8C15.2 7.4 16.3 6 18 6h3m-3.5-3.5L21 6l-3.5 3.5',
  globe:
    '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.1" ry="9.5"/><path d="M2.5 12h19"/>',
  plusCode:
    '<path stroke-width="2.6" d="M4 12h16M12 4v16"/><path stroke-width="3.3" d="M5 5h.01M19 5h.01M5 19h.01M19 19h.01"/>',
  menu: 'M3 9h18M3 15h18',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 10h5M6 14h3M16 10h2v2h-2z"/>',
  check: 'M4 12l5 5L20 6',
  pencil: 'm15 5 4 4M4 20l4.5-1L20 7.5a2.8 2.8 0 0 0-4-4L4.9 15Z',
  html: 'M7 6l-6 6 6 6M17 6l6 6-6 6M14 3l-4 18',
  camera: '<path d="M3 6h5l2-3h4l2 3h5v14H3z"/><circle cx="12" cy="13" r="4"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  x: 'M6 6l12 12M18 6 6 18',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  transfer: 'M4 7h16l-4-4M20 17H4l4 4',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  gps: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 16v-4m0-4h.01"/>',
  file: 'M5 2h9l5 5v15H5zM14 2v6h5m-11 5h8m-8 4h6',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2"/>',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  layers: 'M12 2 2 7l10 5 10-5zM2 12l10 5 10-5M2 17l10 5 10-5',
  download: 'M12 2v13m-5-5 5 5 5-5M4 15v6h16v-6',
  dir: 'M12 2 2 12l10 10 10-10zM8.5 14v-3H16m-2.5-2.5L16 11l-2.5 2.5',
  link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7L12 5m2 6a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7L12 19',
  out: 'M6 18 18 6M6 6h12v12',
  down: 'm6 9 6 6 6-6',
  qr: '<rect width="6" height="6" x="3" y="3" rx="1"/><rect width="6" height="6" x="15" y="3" rx="1"/><rect width="6" height="6" x="3" y="15" rx="1"/><path d="M21 15h-3a2 2 0 0 0-2 2v4M21 21v.01M12 7v3a2 2 0 0 1-2 2H7M3 12h.01M12 3h.01M12 16v.01M16 12h1M21 12v.01M12 21v-1"/>',
};
function icon(i) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24">${icons[i][0] === '<' ? icons[i] : '<path d="' + icons[i] + '"/>'}</svg>`;
}
document.querySelectorAll('[data-i]').forEach((el) => (el.outerHTML = icon(el.dataset.i)));
addEventListener('keydown', (e) => {
  if (e.key === 'Tab') document.documentElement.dataset.kbd = '';
});
addEventListener('pointerdown', () => delete document.documentElement.dataset.kbd, true);
// Notices and errors appear as cards (feedback.js). Copies confirm beside the control.
function toast(msg, kind = 'info', extra = {}) {
  notify({ kind, title: msg, ...extra });
}
function hide() {
  closeShareMenu();
  document.querySelector('dialog[open]')?.close();
}
function modal(id) {
  clearResults();
  hide();
  const d = $(id);
  d.showModal();
  d.scrollTop = 0;
}
for (const d of document.querySelectorAll('dialog'))
  d.onclick = (e) => {
    if (e.target.closest('[data-x]')) d.close();
    else if (e.target === d) {
      const b = d.getBoundingClientRect();
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
        d.close();
    }
  };
async function copy(text, msg, anchor) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const el = document.createElement('textarea');
    el.value = text;
    (document.querySelector('dialog[open]') || document.body).append(el);
    el.select();
    const ok = document.execCommand('copy');
    el.remove();
    if (!ok) return prompt('Copy this address', text);
  }
  if (typeof msg === 'function') return msg();
  notify({ kind: 'success', title: msg, anchor });
}
function download(url, filename) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
}
function saveText(text, name, mime = 'text/plain') {
  const u = URL.createObjectURL(new Blob([text], { type: mime + ';charset=utf-8' }));
  download(u, name);
  setTimeout(() => URL.revokeObjectURL(u), 20000);
}
const coords = (s) => pinDecimal(s.lat).toFixed(7) + ', ' + pinDecimal(s.lng).toFixed(7),
  geo = (s) => 'geo:' + coords(s).replace(' ', '');
function metersBetween([lng1, lat1], [lng2, lat2]) {
  const rad = Math.PI / 180,
    dLat = (lat2 - lat1) * rad,
    dLng = (lng2 - lng1) * rad,
    a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) ** 2;
  return 6371008.8 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
function qr(c, text) {
  const q = qrcode(0, 'M');
  q.addData(text);
  q.make();
  const n = q.getModuleCount(),
    k = 12;
  c.width = c.height = (n + 8) * k;
  const z = c.getContext('2d');
  z.fillStyle = 'white';
  z.fillRect(0, 0, c.width, c.height);
  z.fillStyle = '#111';
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) if (q.isDark(j, i)) z.fillRect((i + 4) * k, (j + 4) * k, k, k);
}
const start = four.fromPlus('9C3XGW4F+5RX');
const version = (s) => s.version || 'v2g';
let selected = null,
  place = '',
  custom = '',
  map = null,
  mapProvider = null,
  appleMap = null,
  applePin = null,
  applePinEl = null,
  appleMe = null,
  appleSpot = null,
  appleGrid = [],
  appleGridKey = '',
  appleArrival = [],
  appleLoaded = false,
  appleTapAC = null,
  targetZoom = null,
  targetZoomAnchor = null,
  appliedZoom = null,
  appleZooming = false,
  appleZoomTimer = null,
  appleRegionRaf = 0,
  qrSpot = null,
  qrFrame = 0,
  maplibrePromise = null,
  marker = null,
  satellite = false,
  ready = false;
function ensureQR() {
  if (!selected || qrSpot === selected) return;
  cancelAnimationFrame(qrFrame);
  qrFrame = 0;
  qr($('code'), geo(selected));
  qrSpot = selected;
}
function scheduleQR(s) {
  cancelAnimationFrame(qrFrame);
  if (!qrSpot) {
    qr($('code'), geo(s));
    qrSpot = s;
    return;
  }
  qrFrame = requestAnimationFrame(() => {
    qrFrame = 0;
    if (selected === s && qrSpot !== s) {
      qr($('code'), geo(s));
      qrSpot = s;
    }
  });
}
function makePinNode() {
  const node = document.createElement('div');
  node.className = 'pin';
  node.innerHTML =
    '<div class="ripple" aria-hidden="true"></div><svg aria-hidden="true" viewBox="0 0 38 48" style="stroke:white;stroke-width:2.5;fill:#2456f5"><path d="M19 46C16 42 2 29 2 19a17 17 0 1 1 34 0c0 10-14 23-17 27Z"/><circle cx="19" cy="19" r="5.5" fill="white"/></svg>';
  return node;
}
new ResizeObserver(() => {
  document.documentElement.style.setProperty('--height', $('card').offsetHeight + 'px');
  fit();
}).observe($('card'));
document.fonts.ready.then(fit);
function setShared(shared) {
  if (receiving) clearArrival();
  receiving = shared;
  const label = shared ? 'Show my distance to the pin' : 'Find me';
  $('locate').dataset.tip = label;
  $('locate').setAttribute('aria-label', label);
}
function clearSelection() {
  setShared(false);
  visit++;
  selected = null;
  qrSpot = null;
  cancelAnimationFrame(qrFrame);
  qrFrame = 0;
  $('card').hidden = true;
  clearConfirm();
  $('addressStatus').textContent = '';
  document.title = 'WhatFour · Four words for any spot';
  if (mapProvider === 'apple' && appleMap) {
    if (applePin) {
      appleMap.removeAnnotation(applePin);
      applePin = applePinEl = null;
    }
    if (appleSpot) {
      appleMap.removeOverlay(appleSpot);
      appleSpot = null;
    }
  } else {
    marker?.remove();
    map?.getSource?.('spot')?.setData(empty());
  }
  resetPhoto();
  $('note').value = '';
  custom = '';
}
function pick(s, name = '', move = true, { keepCard = false, shared = false } = {}) {
  if (!s) return;
  const wasShared = receiving;
  setShared(shared);
  clearResults();
  hide();
  $('card').hidden = false;
  visit++;
  const keepDetails = keepCard && selected?.plus === s.plus;
  selected = s;
  if (!keepDetails) {
    custom = '';
    resetPhoto();
    $('note').value = '';
  }
  place =
    name ||
    landmarkByCode.get(s.plus)?.label ||
    (s.plus === start.plus ? 'Tower Bridge, London' : 'Selected spot');
  writeAddress(s);
  updateDetails(s, name);
  $('coords').querySelector('span').textContent = coords(s);
  scheduleQR(s);
  document.title = s.words + ' · WhatFour';
  try {
    // Only incoming links have a fragment. Refresh restores the last editable
    // selection, and Back returns to the original link after a deliberate move.
    if (!shared) {
      const method = wasShared && location.hash ? 'pushState' : 'replaceState';
      history[method]({ spot: s.words + '/' + s.plus }, '', location.pathname + location.search);
    }
  } catch {}
  fit();
  renderPin();
  land();
  if (wasShared !== shared && map) grid();
  if (move && map) focusSpot(shared ? initialZoom(s) : 18.8);
}
// Map viewport, layers and geolocation
function offset() {
  if ($('card').hidden) return [0, 0];
  if (phone.matches && (innerHeight > 520 || innerWidth < 550))
    return [0, -Math.round($('card').offsetHeight / 2)];
  return [
    Math.round(Math.max(innerWidth * 0.135, $('card').getBoundingClientRect().right * 0.45)),
    0,
  ];
}
function appleViewSize() {
  const el = $('map');
  return [
    Math.max(el.clientWidth || innerWidth, 200),
    Math.max(el.clientHeight || innerHeight, 200),
  ];
}
function appleRegionFor(lat, lng, z, off = [0, 0]) {
  const [w, h] = appleViewSize(),
    clampedLat = Math.max(-85, Math.min(85, lat)),
    lngDelta = Math.min(180, (360 / 2 ** z) * (w / 512)),
    cosLat = Math.max(0.05, Math.cos((clampedLat * Math.PI) / 180)),
    latDelta = Math.min(150, lngDelta * cosLat * (h / w)),
    centerLat = Math.max(-85, Math.min(85, clampedLat + (off[1] / h) * latDelta)),
    centerLng = ((((lng - (off[0] / w) * lngDelta + 180) % 360) + 360) % 360) - 180;
  return new mapkit.CoordinateRegion(
    new mapkit.Coordinate(centerLat, centerLng),
    new mapkit.CoordinateSpan(latDelta, lngDelta),
  );
}
function appleAnchor(off) {
  const [w, h] = appleViewSize(),
    reg = appleMap.region,
    lat = Math.max(-85, Math.min(85, reg.center.latitude - (off[1] / h) * reg.span.latitudeDelta)),
    lng =
      ((((reg.center.longitude + (off[0] / w) * reg.span.longitudeDelta + 180) % 360) + 360) %
        360) -
      180;
  return [lat, lng];
}
function resetAppleZoom() {
  clearTimeout(appleZoomTimer);
  appleZoomTimer = null;
  targetZoom = targetZoomAnchor = appliedZoom = null;
  appleZooming = false;
}
function appleZoom() {
  if (!appleMap) return 15;
  const [w] = appleViewSize();
  return Math.log2((360 * (w / 512)) / Math.max(appleMap.region.span.longitudeDelta, 1e-7));
}
function focusSpot(z, animate = !motion.matches) {
  if (!map || $('card').hidden || !selected) return;
  if (mapProvider === 'apple' && appleMap) {
    resetAppleZoom();
    // MapKit hybrid imagery stops at 18. Asking for a tighter region makes
    // MapKit adjust the viewport again after the animation.
    const region = appleRegionFor(
      selected.lat,
      selected.lng,
      satellite ? Math.min(z, 18) : z,
      offset(),
    );
    appleMap.setRegionAnimated(region, animate);
    return;
  }
  map.easeTo({
    center: [selected.lng, Math.max(-85.0511, Math.min(85.0511, selected.lat))],
    zoom: z,
    offset: offset(),
    duration: animate ? 450 : 0,
  });
}
function renderPin() {
  if (!map || !selected || $('card').hidden) return;
  const s = selected,
    visible = Math.abs(s.lat) < 85.0511;
  if (mapProvider === 'apple' && appleMap) {
    if (!visible) {
      if (applePin) {
        appleMap.removeAnnotation(applePin);
        applePin = applePinEl = null;
      }
      if (appleSpot) {
        appleMap.removeOverlay(appleSpot);
        appleSpot = null;
      }
      toast('Outside map coverage. Open the QR code for coordinates.');
      return;
    }
    const z = appleZoom(),
      coord = new mapkit.Coordinate(s.lat, s.lng);
    if (applePin) {
      applePin.coordinate = coord;
      applePinEl?.classList.toggle('tight', z >= 18);
    } else {
      applePinEl = makePinNode();
      bindPin(applePinEl);
      applePinEl.classList.toggle('tight', z >= 18);
      const opts = { anchorOffset: new DOMPoint(0, 0) };
      if (mapkit.Annotation.CollisionMode)
        opts.collisionMode = mapkit.Annotation.CollisionMode.None;
      if (mapkit.Annotation.DisplayPriority)
        opts.displayPriority = mapkit.Annotation.DisplayPriority.Required;
      applePin = new mapkit.Annotation(coord, () => applePinEl, opts);
      appleMap.addAnnotation(applePin);
    }
    const pale = satellite;
    if (z >= 17.8) {
      const pts = [
        new mapkit.Coordinate(s.south, s.west),
        new mapkit.Coordinate(s.south, s.east),
        new mapkit.Coordinate(s.north, s.east),
        new mapkit.Coordinate(s.north, s.west),
      ];
      if (appleSpot) {
        appleSpot.points = pts;
        appleSpot.style.strokeColor = pale ? '#fff' : '#2456f5';
      } else {
        appleSpot = new mapkit.PolygonOverlay(pts, {
          style: new mapkit.Style({
            fillColor: '#2456f5',
            fillOpacity: 0.32,
            strokeColor: pale ? '#fff' : '#2456f5',
            lineWidth: 2,
          }),
        });
        appleMap.addOverlay(appleSpot);
      }
    } else if (appleSpot) {
      appleMap.removeOverlay(appleSpot);
      appleSpot = null;
    }
    return;
  }
  if (!visible) {
    marker.remove();
    toast('Outside map coverage. Open the QR code for coordinates.');
  } else {
    marker.setLngLat([s.lng, s.lat]);
    if (!marker.getElement().isConnected) marker.addTo(map);
  }
  const src = map.getSource('spot');
  if (src)
    src.setData(
      visible
        ? {
            type: 'Polygon',
            coordinates: [
              [
                [s.west, s.south],
                [s.east, s.south],
                [s.east, s.north],
                [s.west, s.north],
                [s.west, s.south],
              ],
            ],
          }
        : empty(),
    );
}
function empty() {
  return { type: 'FeatureCollection', features: [] };
}
function clearAppleGrid() {
  if (appleGrid.length && appleMap) appleMap.removeOverlays(appleGrid);
  appleGrid = [];
  appleGridKey = '';
}
function grid() {
  if (mapProvider === 'apple' && appleMap) {
    const z = appleZoom();
    applePinEl?.classList.toggle('tight', z >= 18);
    // Refresh selected cell box visibility when crossing zoom 17.8
    if (selected && !$('card').hidden) {
      if (z >= 17.8 && !appleSpot && Math.abs(selected.lat) < 85.0511) renderPin();
      else if (z < 17.8 && appleSpot) {
        appleMap.removeOverlay(appleSpot);
        appleSpot = null;
      }
    }
    if (receiving || z < 17.8) return clearAppleGrid();
    const reg = appleMap.region,
      x = reg.center.longitude - reg.span.longitudeDelta / 2 - 0.00005,
      r = reg.center.longitude + reg.span.longitudeDelta / 2 + 0.00005,
      y = reg.center.latitude - reg.span.latitudeDelta / 2 - 0.00005,
      t = reg.center.latitude + reg.span.latitudeDelta / 2 + 0.00005,
      pale = satellite,
      opacity = Math.max(0.02, z >= 20 ? 0.18 : z >= 18.7 ? 0.12 : ((z - 17.8) / 0.9) * 0.12);
    const maxLines = 200;
    const cStart = Math.floor(x * 32000),
      cEnd = Math.floor(r * 32000),
      rStart = Math.floor(y * 40000),
      rEnd = Math.floor(t * 40000);
    if (cEnd - cStart + (rEnd - rStart) > maxLines) return clearAppleGrid();
    const key = [cStart, cEnd, rStart, rEnd, pale ? 1 : 0, Math.round(opacity * 100)].join(',');
    if (key === appleGridKey) return;
    clearAppleGrid();
    const style = new mapkit.Style({
      strokeColor: pale ? '#fff' : '#1c1c1a',
      strokeOpacity: opacity,
      lineWidth: 1,
    });
    for (let i = cStart; i <= cEnd; i++)
      appleGrid.push(
        new mapkit.PolylineOverlay(
          [new mapkit.Coordinate(y, i / 32000), new mapkit.Coordinate(t, i / 32000)],
          { style },
        ),
      );
    for (let i = rStart; i <= rEnd; i++)
      appleGrid.push(
        new mapkit.PolylineOverlay(
          [new mapkit.Coordinate(i / 40000, x), new mapkit.Coordinate(i / 40000, r)],
          { style },
        ),
      );
    appleGridKey = key;
    if (appleGrid.length) appleMap.addOverlays(appleGrid);
    return;
  }
  if (!map?.getSource?.('cells')) return;
  const z = map.getZoom();
  marker.getElement().classList.toggle('tight', z >= 18);
  if (receiving || z < 17.8) return map.getSource('cells').setData(empty());
  const b = map.getBounds(),
    x = b.getWest() - 0.0006,
    y = b.getSouth() - 0.0006,
    r = b.getEast() + 0.0006,
    t = b.getNorth() + 0.0006,
    ls = [];
  for (let i = Math.floor(x * 32000); i <= r * 32000; i++)
    ls.push([
      [i / 32000, y],
      [i / 32000, t],
    ]);
  for (let i = Math.floor(y * 40000); i <= t * 40000; i++)
    ls.push([
      [x, i / 40000],
      [r, i / 40000],
    ]);
  map.getSource('cells').setData({ type: 'MultiLineString', coordinates: ls });
}
function mapStyle() {
  return 'https://tiles.openfreemap.org/styles/liberty';
}
function mapFailed() {
  if (ready) return;
  $('map').hidden = true;
  $('fallbackTitle').textContent = 'Map unavailable';
  $('fallbackText').textContent =
    'Four words, GPS, Plus Codes and cards still work. Reconnect and reload for map tiles.';
  $('sat').hidden = true;
  $('sat').disabled = true;
  document.querySelector('.zoom').hidden = true;
}
function layers() {
  // Liberty replaces flat footprints with extrusions at z14. Keep the flat
  // layer at door-level zoom so roofs never obscure the selected entrance.
  const buildings = map.getLayer('building');
  if (buildings?.type === 'fill') {
    map.setLayerZoomRange('building', buildings.minzoom ?? 13, 24);
    map.setPaintProperty('building', 'fill-color', '#dedbd3');
    map.setPaintProperty('building', 'fill-outline-color', '#99958a');
  }
  for (const layer of map.getStyle().layers) {
    const id = layer.id;
    const fill = {
      water: '#a6d7ef',
      park: '#c8e6c0',
      landcover_grass: '#93cf90',
      landcover_wood: '#b1d9ab',
      landuse_residential: '#f3f1ec',
      landuse_school: '#f0eee4',
      landuse_hospital: '#f6eae7',
      landuse_pitch: '#b1dcb0',
    }[id];
    if (fill && layer.type === 'fill') map.setPaintProperty(id, 'fill-color', fill);
    if (
      id === 'building-3d' ||
      id.includes('shield') ||
      id === 'park_outline' ||
      id.includes('one_way')
    )
      map.setLayoutProperty(id, 'visibility', 'none');
    if (layer.type === 'line' && /^(bridge|tunnel|road)_/.test(id)) {
      if (/casing/.test(id)) map.setPaintProperty(id, 'line-color', '#dfdbd3');
      else if (/motorway|primary|secondary/.test(id))
        map.setPaintProperty(id, 'line-color', '#fffdf7');
      else if (id.includes('path')) map.setPaintProperty(id, 'line-color', '#d1cdc2');
    }
  }
  for (const id of ['cells', 'spot']) map.addSource(id, { type: 'geojson', data: empty() });
  map.addLayer({
    id: 'cells',
    type: 'line',
    source: 'cells',
    minzoom: 17.8,
    paint: {
      'line-opacity': ['interpolate', ['linear'], ['zoom'], 17.8, 0, 18.7, 0.12, 20, 0.18],
      'line-color': '#1c1c1a',
      'line-width': 1,
    },
  });
  map.addLayer({
    id: 'box',
    type: 'fill',
    source: 'spot',
    minzoom: 17.8,
    paint: { 'fill-color': '#2456f5', 'fill-opacity': 0.32 },
  });
  map.addLayer({
    id: 'edge',
    type: 'line',
    source: 'spot',
    minzoom: 17.8,
    paint: { 'line-color': '#2456f5', 'line-width': 2 },
  });
  arrivalLayers();
  renderPin();
  grid();
}
function initialZoom(center) {
  if (center.plus === start.plus) return phone.matches ? 15.25 : 15.75;
  return landmarkByCode.get(center.plus)?.zoom ?? (receiving ? 16.6 : 18.7);
}
// Keep an incoming destination safe from stray taps, without a second UI.
function ignoreMapTap() {
  if ($('results').children.length) {
    clearResults();
    q.blur();
    return true;
  }
  if (!receiving) return false;
  toast('Drag the pin to move it.');
  return true;
}
function dropPin(s) {
  if (!s || s.plus === selected?.plus) return;
  const zoom = map.getZoom();
  pick(s, '', false);
  // Step closer from a wide view. At street level keep the map still for fine adjustments.
  if (zoom < 16.75) focusSpot(Math.min(zoom + 2, 17.25));
}
function loadMapLibre() {
  if (typeof maplibregl !== 'undefined') return Promise.resolve();
  if (maplibrePromise) return maplibrePromise;
  if (typeof MAPLIBRE_ASSETS === 'undefined' || !MAPLIBRE_ASSETS?.js)
    return Promise.reject(Error('Missing MapLibre assets'));
  maplibrePromise = new Promise((resolve, reject) => {
    if (MAPLIBRE_ASSETS.css && !document.querySelector('link[data-maplibre]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = MAPLIBRE_ASSETS.css;
      link.dataset.maplibre = '';
      document.head.append(link);
    }
    const script = document.createElement('script');
    script.src = MAPLIBRE_ASSETS.js;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = (err) => {
      maplibrePromise = null;
      reject(err);
    };
    document.head.append(script);
  });
  return maplibrePromise;
}
function startMapLibre() {
  const center = selected || start;
  if (navigator.onLine === false) return mapFailed();
  if (typeof maplibregl === 'undefined') {
    loadMapLibre().then(
      () => {
        if (!map && !ready) startMapLibre();
      },
      () => mapFailed(),
    );
    return;
  }
  try {
    mapProvider = 'maplibre';
    $('map').removeAttribute('data-apple');
    satellite = false;
    document.documentElement.removeAttribute('data-sat');
    $('sat').hidden = true;
    $('sat').disabled = true;
    $('sat').setAttribute('aria-pressed', 'false');
    $('map').replaceChildren();
    marker = new maplibregl.Marker({ element: makePinNode(), anchor: 'bottom' });
    $('map').hidden = false;
    map = new maplibregl.Map({
      container: 'map',
      style: mapStyle(),
      center: [center.lng, Math.max(-85, Math.min(85, center.lat))],
      zoom: initialZoom(center),
      attributionControl: false,
      maxZoom: 21,
      minZoom: 1.5,
      dragRotate: false,
      touchPitch: false,
      pitchWithRotate: false,
    });
    map.touchZoomRotate.disableRotation();
    map.keyboard.disableRotation();
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
    map.jumpTo({ center: [center.lng, Math.max(-85.0511, Math.min(85.0511, center.lat))] });
    map.easeTo({ offset: offset(), center: map.getCenter(), duration: 0 });
    bindPin(marker.getElement());
    renderPin();
    map.on('style.load', layers);
    map.on('moveend', grid);
    map.on('idle', labelFromTiles);
    map.on('load', () => {
      ready = true;
      $('map').hidden = false;
      map.resize();
      document.querySelector('.zoom').hidden = false;
    });
    map.on('click', (e) => {
      if (e.originalEvent.target.closest('.pin') || ignoreMapTap()) return;
      dropPin(four.encode(e.lngLat.lat, e.lngLat.wrap().lng));
    });
    map.on('error', () => {
      if (!map.isStyleLoaded() && !map.getStyle()) mapFailed();
    });
    setTimeout(mapFailed, 14000);
    phone.onchange = () =>
      requestAnimationFrame(() => {
        map.resize();
        focusSpot(map.getZoom());
      });
  } catch {
    map = null;
    mapProvider = null;
    mapFailed();
  }
}
function mapkitTokenForHost() {
  if (!MAPKIT_TOKENS) return '';
  const host = (location.hostname || '').toLowerCase();
  const hosts = MAPKIT_TOKENS.hosts || {};
  if (host && hosts[host]) return hosts[host];
  if (host) {
    for (const [pattern, token] of Object.entries(hosts)) {
      if (
        pattern.startsWith('*.') &&
        host.endsWith(pattern.slice(1)) &&
        host.length > pattern.length - 1
      )
        return token;
    }
  }
  return MAPKIT_TOKENS.default || '';
}
function startAppleMap(token) {
  let settled = false;
  function fallback() {
    if (settled) return;
    settled = true;
    clearTimeout(loadTimer);
    try {
      appleMap?.destroy?.();
    } catch {}
    appleTapAC?.abort();
    appleTapAC = null;
    appleMap = applePin = applePinEl = appleMe = appleSpot = null;
    appleGrid = [];
    appleGridKey = '';
    appleArrival = [];
    appleLoaded = false;
    cancelAnimationFrame(appleRegionRaf);
    appleRegionRaf = 0;
    resetAppleZoom();
    map = null;
    mapProvider = null;
    startMapLibre();
  }
  const loadTimer = setTimeout(fallback, 7000);
  function bootApple() {
    if (settled || typeof mapkit === 'undefined') return fallback();
    try {
      mapkit.addEventListener('error', () => {
        if (!ready) fallback();
      });
      mapkit.init({
        authorizationCallback(done) {
          done(token);
        },
        language: 'en',
      });
      $('map').hidden = false;
      mapProvider = 'apple';
      $('map').dataset.apple = '';
      const center = selected || start;
      appleMap = new mapkit.Map('map', {
        region: appleRegionFor(center.lat, center.lng, initialZoom(center), offset()),
        isRotationEnabled: false,
        showsCompass: mapkit.FeatureVisibility.Hidden,
        showsZoomControl: false,
        showsMapTypeControl: false,
        showsScale: mapkit.FeatureVisibility.Hidden,
        colorScheme: mapkit.Map.ColorSchemes.Light,
        showsPointsOfInterest: true,
        mapType: satellite ? mapkit.Map.MapTypes.Hybrid : mapkit.Map.MapTypes.Standard,
      });
      const applyTargetZoom = () => {
        if (targetZoom === null || !appleMap) return;
        const off = offset();
        const [lat, lng] = targetZoomAnchor || appleAnchor(off);
        const animate = !motion.matches;
        appliedZoom = targetZoom;
        appleZooming = animate;
        clearTimeout(appleZoomTimer);
        appleZoomTimer = animate
          ? setTimeout(() => {
              appleZooming = false;
            }, 700)
          : null;
        appleMap.setRegionAnimated(appleRegionFor(lat, lng, targetZoom, off), animate);
        if (!animate) {
          resetAppleZoom();
          grid();
        }
      };
      const stepZoom = (delta) => {
        const max = satellite ? 18 : 20.5;
        const base = targetZoom !== null ? targetZoom : appleZoom();
        const next = Math.max(1.5, Math.min(max, base + delta));
        if (Math.abs(next - base) < 0.01) return;
        if (targetZoom === null) targetZoomAnchor = appleAnchor(offset());
        targetZoom = next;
        if (!appleZooming) applyTargetZoom();
      };
      map = {
        areTilesLoaded: () => appleLoaded,
        getZoom: () => appleZoom(),
        zoomIn() {
          stepZoom(1);
        },
        zoomOut() {
          stepZoom(-1);
        },
        resize() {},
      };
      const markReady = () => {
        if (settled) return;
        settled = true;
        clearTimeout(loadTimer);
        appleLoaded = true;
        labelFromApple();
        ready = true;
        $('map').hidden = false;
        $('sat').hidden = false;
        $('sat').disabled = false;
        document.querySelector('.zoom').hidden = false;
        renderPin();
        grid();
        updateFix();
      };
      const watchAppleRegion = () => {
        appleRegionRaf = 0;
        if (!appleMap) return;
        const z = appleZoom();
        applePinEl?.classList.toggle('tight', z >= 18);
        if (z < 17.8 && appleSpot) {
          appleMap.removeOverlay(appleSpot);
          appleSpot = null;
        }
        appleRegionRaf = requestAnimationFrame(watchAppleRegion);
      };
      appleMap.addEventListener('region-change-start', () => {
        // Clear stale viewport-clipped grid lines immediately so zooming out or panning
        // never leaves a shrinking grid square around the pin.
        clearAppleGrid();
        if (!appleRegionRaf) appleRegionRaf = requestAnimationFrame(watchAppleRegion);
      });
      appleMap.addEventListener('region-change-end', () => {
        if (appleRegionRaf) {
          cancelAnimationFrame(appleRegionRaf);
          appleRegionRaf = 0;
        }
        clearTimeout(appleZoomTimer);
        appleZoomTimer = null;
        appleZooming = false;
        markReady();
        if (
          targetZoom !== null &&
          targetZoom !== appliedZoom &&
          Math.abs(appleZoom() - targetZoom) > 0.08
        ) {
          applyTargetZoom();
          return;
        }
        resetAppleZoom();
        grid();
      });
      // MapKit JS renders its initial region without always firing region-change-end
      // immediately; mark ready once configuration succeeds and the canvas mounts.
      mapkit.addEventListener('configuration-change', (e) => {
        if (e.status === 'Initialized') markReady();
        else if (!ready) fallback();
      });
      // Listen directly to pointerup without drag instead of MapKit's single-tap,
      // which delays every click by ~300-350ms waiting for a possible double-click.
      appleTapAC?.abort();
      appleTapAC = new AbortController();
      const mapEl = $('map');
      let down = null,
        lastTap = null,
        zoomGuardTimer = null;
      const restoreZoom = () => {
        clearTimeout(zoomGuardTimer);
        zoomGuardTimer = null;
        if (appleMap) appleMap.isZoomEnabled = true;
      };
      mapEl.addEventListener('wheel', resetAppleZoom, {
        signal: appleTapAC.signal,
        passive: true,
      });
      mapEl.addEventListener(
        'pointerdown',
        (e) => {
          resetAppleZoom();
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          // A second finger may land on the pin, outside the usual map tap target.
          if (!e.isPrimary) {
            restoreZoom();
            if (down) down.multi = true;
            return;
          }
          if (e.target.closest?.('a, button, [role="button"]')) return;
          // MapKit JS triggers double-tap zoom on a rapid second mousedown even when
          // clicking a different tile. Temporarily suppress zoom for rapid taps on a
          // different spot while keeping drags and same-spot double-click zoom intact.
          const now = performance.now();
          if (
            !receiving &&
            lastTap &&
            now - lastTap.t < 500 &&
            Math.hypot(e.clientX - lastTap.cx, e.clientY - lastTap.cy) > 10
          ) {
            appleMap.isZoomEnabled = false;
            clearTimeout(zoomGuardTimer);
            zoomGuardTimer = setTimeout(restoreZoom, 60);
          }
          down = {
            id: e.pointerId,
            cx: e.clientX,
            cy: e.clientY,
            moved: false,
            multi: false,
          };
        },
        { signal: appleTapAC.signal, capture: true },
      );
      mapEl.addEventListener(
        'pointermove',
        (e) => {
          if (!down || e.pointerId !== down.id || down.moved) return;
          if (Math.hypot(e.clientX - down.cx, e.clientY - down.cy) > 6) down.moved = true;
        },
        { signal: appleTapAC.signal, passive: true },
      );
      const endPointer = (e) => {
        if (down && e.pointerId === down.id) down = null;
      };
      mapEl.addEventListener(
        'pointercancel',
        (e) => {
          endPointer(e);
          restoreZoom();
        },
        { signal: appleTapAC.signal, passive: true },
      );
      mapEl.addEventListener(
        'pointerup',
        (e) => {
          const cur = down;
          endPointer(e);
          if (!cur || cur.id !== e.pointerId || cur.moved || cur.multi) return;
          if (e.target.closest?.('a, button, [role="button"]')) return;
          lastTap = { cx: e.clientX, cy: e.clientY, t: performance.now() };
          if (ignoreMapTap()) return;
          const c = appleMap.convertPointOnPageToCoordinate(new DOMPoint(e.pageX, e.pageY));
          if (!c || !Number.isFinite(c.latitude) || !Number.isFinite(c.longitude)) return;
          dropPin(four.encode(c.latitude, c.longitude));
        },
        { signal: appleTapAC.signal },
      );
      phone.onchange = () => requestAnimationFrame(() => focusSpot(appleZoom()));
    } catch {
      fallback();
    }
  }
  if (typeof mapkit !== 'undefined') return bootApple();
  if (window.__mapkitBoot) return window.__mapkitBoot.then(bootApple, fallback);
  const script = document.createElement('script');
  script.src = 'https://cdn.apple-mapkit.com/mk/5.x.x/mapkit.js';
  script.crossOrigin = 'anonymous';
  script.async = true;
  script.onerror = fallback;
  script.onload = bootApple;
  document.head.append(script);
}
function startMap() {
  // A map viewport is not a selection. Never fall back to exporting the default pin.
  if (navigator.onLine === false) return mapFailed();
  const token = mapkitTokenForHost();
  if (token) return startAppleMap(token);
  startMapLibre();
}
$('zoomIn').onclick = () => map?.zoomIn();
$('zoomOut').onclick = () => map?.zoomOut();
$('sat').onclick = () => {
  if ($('sat').hidden || $('sat').disabled) return;
  resetAppleZoom();
  satellite = !satellite;
  $('sat').setAttribute('aria-pressed', satellite);
  $('sat').dataset.tip = satellite ? 'Map' : 'Satellite';
  document.documentElement.toggleAttribute('data-sat', satellite);
  appleMap.mapType = satellite ? mapkit.Map.MapTypes.Hybrid : mapkit.Map.MapTypes.Standard;
  renderPin();
  grid();
  updateFix();
};
function locate() {
  hide();
  const button = $('locate');
  if (!navigator.geolocation)
    return toast('Location is unavailable', 'error', {
      id: 'locate',
      value: 'Paste coordinates into search instead.',
    });
  const pendingVisit = visit;
  button.disabled = true;
  button.classList.add('busy');
  notify({ kind: 'loading', id: 'locate', anchor: button, title: 'Finding you…' });
  const done = () => {
    button.disabled = false;
    button.classList.remove('busy');
  };
  navigator.geolocation.getCurrentPosition(
    ({ coords: c }) => {
      done();
      if (pendingVisit !== visit) return dismiss('locate');
      if (receiving) return showDistance(c);
      pick(four.encode(c.latitude, c.longitude), 'Current location');
      notify({ kind: 'success', id: 'locate', anchor: button, title: 'Found you' });
    },
    () => {
      done();
      if (pendingVisit !== visit) return dismiss('locate');
      toast('Couldn’t find you', 'error', {
        id: 'locate',
        value: 'Allow location access, or paste coordinates into search.',
        action: { label: 'Try again', run: locate },
      });
    },
    { timeout: 13000, maximumAge: 0, enableHighAccuracy: true },
  );
}
$('locate').onclick = locate;
$('coords').onclick = () => copy(coords(selected), 'Coordinates copied', $('coords'));
$('words').onclick = () => copyAddress(false);
$('copyLink').onclick = () => copyAddress(true);
// Search and explicit pin imports
const q = $('q'),
  list = $('results');
let choices = [],
  cur = 0,
  call = null,
  searchSeq = 0,
  suggestTimer = null;
function clearResults() {
  clearTimeout(suggestTimer);
  suggestTimer = null;
  call?.abort();
  call = null;
  list.replaceChildren();
  choices = [];
  cur = 0;
}
function option(label, detail, go, ic = 'pin') {
  const b = document.createElement('button');
  b.type = 'button';
  b.innerHTML = icon(ic);
  const span = document.createElement('span');
  span.textContent = label;
  if (detail) {
    const sm = document.createElement('small');
    sm.textContent = detail;
    span.append(sm);
  }
  b.append(span);
  b.onclick = () => {
    clearResults();
    q.value = '';
    q.blur();
    go();
  };
  choices.push(b);
  list.append(b);
}
function notice(text) {
  const p = document.createElement('p');
  p.textContent = text;
  list.append(p);
}
// UI-only UK/US spelling helpers. The codecs remain strict (SPEC.md); these
// tables only suggest unambiguous orthographic twins after decoding fails.
const V2_SPELLING = {
  coloured: 'colored',
  colouring: 'coloring',
  colourful: 'colorful',
  harbor: 'harbour',
  harbours: 'harbors',
  neighbor: 'neighbour',
  parlours: 'parlors',
  armor: 'armour',
  armoured: 'armored',
  favorite: 'favourite',
  laborer: 'labourer',
  centres: 'centers',
  theater: 'theatre',
  theatres: 'theaters',
  grey: 'gray',
  catalogs: 'catalogues',
  cataloged: 'catalogued',
  cataloging: 'cataloguing',
  traveller: 'traveler',
  travelling: 'traveling',
  labelled: 'labeled',
  labelling: 'labeling',
  modelled: 'modeled',
  modelling: 'modeling',
  councilor: 'councillor',
  jeweller: 'jeweler',
  jewelled: 'jeweled',
  organises: 'organizes',
  organized: 'organised',
  organising: 'organizing',
  recognizes: 'recognises',
  recognizing: 'recognising',
  appetisers: 'appetizers',
  aluminum: 'aluminium',
  donut: 'doughnut',
  doughnuts: 'donuts',
  ploughs: 'plows',
  chequered: 'checkered',
  cosy: 'cozy',
  yoghurts: 'yogurts',
  omelettes: 'omelets',
  aeroplane: 'airplane',
  wooly: 'woolly',
};
const V2G_SPELLING = {
  colour: 'color',
  coloured: 'colored',
  colourful: 'colorful',
  flavour: 'flavor',
  harbour: 'harbor',
  neighbour: 'neighbor',
  parlour: 'parlor',
  vapour: 'vapor',
  armour: 'armor',
  armoured: 'armored',
  labour: 'labor',
  labourer: 'laborer',
  saviour: 'savior',
  rigour: 'rigor',
  centre: 'center',
  theatre: 'theater',
  fibre: 'fiber',
  litre: 'liter',
  metre: 'meter',
  sabre: 'saber',
  gray: 'grey',
  catalogue: 'catalog',
  traveller: 'traveler',
  modelling: 'modeling',
  panelling: 'paneling',
  dialling: 'dialing',
  jeweller: 'jeweler',
  jewellery: 'jewelry',
  artefact: 'artifact',
  chilli: 'chili',
  kerb: 'curb',
  doughnut: 'donut',
  mouldy: 'moldy',
  moustache: 'mustache',
  pyjamas: 'pajamas',
  pedlar: 'peddler',
  programme: 'program',
  sulphur: 'sulfur',
  chequers: 'checkers',
  yoghurt: 'yogurt',
  omelette: 'omelet',
  aeroplane: 'airplane',
  wooly: 'woolly',
  liquorice: 'licorice',
  mollusc: 'mollusk',
};
function spellingSuggestion(t) {
  if (t.includes('/') || t.includes('+')) return null;
  const words = t.toLowerCase().split(/[.\s]+/).filter(Boolean);
  if (words.length !== 4) return null;
  const hits = [];
  for (const [version, map] of [
    ['v2', V2_SPELLING],
    ['v2g', V2G_SPELLING],
  ]) {
    const changed = [];
    const mapped = words.map((w, i) => {
      const next =
        version === 'v2' && i === 2 && w === 'colors'
          ? 'colours'
          : version === 'v2' && i === 3 && w === 'colours'
            ? 'colors'
            : map[w];
      if (!next) return w;
      changed.push(i);
      return next;
    });
    if (!changed.length) continue;
    const spot = four.decode(mapped.join('.'));
    if (spot && spot.version === version) hits.push({ spot, words: mapped, changed: new Set(changed) });
  }
  return hits.length === 1 ? hits[0] : null;
}
function spellingOption(hit) {
  const head = document.createElement('div');
  head.className = 'suggestHead';
  head.textContent = 'Did you mean this spelling?';
  list.append(head);

  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'suggestRow active';

  const body = document.createElement('span');
  const phrase = document.createElement('span');
  phrase.className = 'suggestWords';
  hit.words.forEach((word, i) => {
    const unit = document.createElement('span');
    unit.className = 'wordUnit';
    if (hit.changed.has(i)) {
      const hl = document.createElement('span');
      hl.className = 'wordSwap';
      hl.textContent = word;
      unit.append(hl);
    } else {
      unit.append(word);
    }
    if (i < hit.words.length - 1) {
      const dot = document.createElement('span');
      dot.className = 'wordDot';
      dot.textContent = '.';
      unit.append(dot);
    }
    phrase.append(unit);
  });
  body.append(phrase);

  const sm = document.createElement('small');
  sm.textContent = (landmarkByCode.get(hit.spot.plus)?.name || coords(hit.spot)) + ' · ' + hit.spot.plus;
  body.append(sm);

  b.append(body);
  b.insertAdjacentHTML('beforeend', icon('arrow'));
  b.onclick = () => {
    clearResults();
    q.value = '';
    q.blur();
    checkWords(hit.spot, hit.spot.words);
  };
  choices.push(b);
  list.append(b);
}
function move() {
  $('guidance').textContent =
    'Paste the coordinates or a link to a specific map pin. You can also select the spot on the map.';
  $('moveInput').value = '';
  $('moveError').hidden = true;
  modal('move');
}
$('import').onclick = move;
$('filePin').onclick = () => {
  if (!selected) return;
  const data = portablePin(selected.lat, selected.lng, custom || place, $('note').value.trim());
  saveText(JSON.stringify(data, null, 2) + '\n', 'pin.geojson', 'application/geo+json');
};
$('byHand').onclick = () => {
  hide();
  toast('Tap the map to choose a spot.');
};
$('useGPS').onclick = () => $('locate').click();
$('byName').onclick = () => {
  hide();
  q.value = '';
  q.focus();
};
function parseCoords(t) {
  const m = t.match(/^(?:geo:)?\s*([+-]?\d+(?:\.\d+)?)\s*(?:,\s*|\s+)([+-]?\d+(?:\.\d+)?)$/i);
  return m ? four.encode(+m[1], +m[2]) : null;
}
// Read only explicit pin parameters. Never follow a redirect, use viewport
// centres (@lat,lon / ll / #map), or fetch a submitted URL.
function mapPin(t) {
  let u;
  try {
    u = new URL(t);
  } catch {
    return null;
  }
  if (!['https:', 'http:'].includes(u.protocol)) return null;
  const params = u.searchParams,
    host = u.hostname.replace(/^www\./, '');
  // Labels may precede the pin. Reject conflicting destinations, including
  // repeated parameters, instead of relying on query-string order.
  function uniquePin(values) {
    let pin = null;
    for (const value of values) {
      const text = value.trim();
      if (!/^[+-]?[0-9.]+\s*,\s*[+-]?[0-9.]+$/.test(text)) continue;
      const next = parseCoords(text);
      if (!next || (pin && next.plus !== pin.plus)) return null;
      pin = next;
    }
    return pin;
  }
  const candidates = (...keys) => uniquePin(keys.flatMap((key) => params.getAll(key)));
  if (host === 'maps.apple.com') return candidates('coordinate', 'q', 'daddr');
  if ((host === 'google.com' && /^\/maps(?:\/|$)/.test(u.pathname)) || host === 'maps.google.com') {
    if (params.has('query_place_id') || params.has('destination_place_id')) return null;
    return candidates('query', 'q', 'destination');
  }
  if (
    host === 'openstreetmap.org' &&
    params.getAll('mlat').length === 1 &&
    params.getAll('mlon').length === 1
  )
    return uniquePin([params.get('mlat') + ',' + params.get('mlon')]);
  return null;
}
function point(t) {
  return parseCoords(t) || four.fromPlus(t) || mapPin(t);
}
$('moveForm').onsubmit = (e) => {
  e.preventDefault();
  const t = $('moveInput').value.trim(),
    s = point(t);
  if (!s) {
    $('moveError').hidden = false;
    $('moveError').textContent = /^https?:/i.test(t)
      ? 'No explicit pin found. Copy the latitude and longitude from the map.'
      : 'Use latitude, longitude or a full code like 9C3XGW4F+5RX.';
    return;
  }
  pick(s, 'Imported spot');
  toast('Check the pin before sharing.');
};
const verifiedSlugRe =
  /^(?:v2g?\/)?([a-z]+(?:\.[a-z]+){3})\/([23456789CFGHJMPQRVWX]{8}\+[23456789CFGHJMPQRVWX]{3})$/i;
function parseVerifiedLink(t) {
  if (/^v[0-9]+g?\//i.test(t)) return four.checked(t);
  const m = t.match(
    /^([a-z]+(?:\.[a-z]+){3})\/([23456789CFGHJMPQRVWX]{8}\+[23456789CFGHJMPQRVWX]{3})$/i,
  );
  if (!m) return null;
  const p = four.decode(m[1]);
  return p && p.plus === m[2].toUpperCase() ? p : null;
}
function fromCode(t) {
  if (/^v[0-9]+g?\//i.test(t) || verifiedSlugRe.test(t)) return parseVerifiedLink(t);
  return four.decode(t) || point(t);
}
function decoded(t) {
  try {
    return decodeURIComponent(t);
  } catch {
    return t;
  }
}
function search(submitted = false) {
  clearResults();
  const raw = q.value.trim();
  if (!raw) return;
  const pin = mapPin(raw);
  let t = decoded(raw.includes('#') ? raw.slice(raw.indexOf('#') + 1) : raw).trim(),
    s = pin || fromCode(t);
  if (!pin && /^(?:https?:|\/)/i.test(raw) && !verifiedSlugRe.test(t)) {
    notice('No explicit pin found. Open the link and copy latitude and longitude.');
    return;
  }
  const words = t.toLowerCase().split(/[.\s]+/),
    looksLike = words.length === 4 && words.filter((w) => four.has(w)).length >= 3;
  if (s) {
    if (submitted) {
      q.blur();
      q.value = '';
      checkWords(s, t);
    } else option(s.words, coords(s) + ' · ' + s.plus, () => checkWords(s, t), 'grid');
    return;
  }
  const suggestion = spellingSuggestion(t);
  if (suggestion) {
    spellingOption(suggestion);
    return;
  }
  if (
    t.includes('/') ||
    raw.includes('#') ||
    t.includes('+') ||
    t.includes('...') ||
    /^(?:[\p{L}-]+\.)+[\p{L}-]+$/u.test(t) ||
    /^(geo:|[+-]?\d+[.,\s]+[-+.\d,\s]*$)/i.test(t) ||
    /^[a-z]+\.[a-z.]*$/i.test(t) ||
    looksLike
  ) {
    notice(
      looksLike || t.includes('.')
        ? 'No match. Check the spelling and order of all four words.'
        : 'Check the coordinates, code or link. No pin was moved.',
    );
    return;
  }
  if (!submitted) {
    if (raw.length < 2) return;
    const localHits = matchLandmarks(raw);
    if (localHits.length) renderLandmarkHits(localHits);
    if (navigator.onLine === false) return;
    const provider = mapProvider === 'apple' ? 'apple' : 'photon';
    const cached = getCachedSuggestions(provider, raw);
    if (cached) {
      if (provider === 'apple') renderAppleSuggestions(cached, raw);
      else renderPhotonSuggestions(cached, raw, { quiet: true });
      return;
    }
    suggestTimer = setTimeout(
      () => {
        suggestTimer = null;
        if (q.value.trim() !== raw) return;
        if (provider === 'apple' && typeof mapkit !== 'undefined') suggestApple(raw);
        else findPhoton(raw, { quiet: true });
      },
      provider === 'apple' ? 85 : 180,
    );
    return;
  }
  find(raw);
}
let appleSearcher = null;
const suggestionCache = new Map(),
  resolvedCache = new Map();
function cachePut(map, key, value, max = 80) {
  if (map.has(key)) map.delete(key);
  map.set(key, value);
  if (map.size > max) map.delete(map.keys().next().value);
}
function getAppleSearcher() {
  return (appleSearcher ||= new mapkit.Search({ language: 'en' }));
}
function searchRegionKey() {
  const c = appleMap?.region?.center;
  return c ? Math.round(c.latitude * 2) + ',' + Math.round(c.longitude * 2) : '0,0';
}
function suggestionKey(provider, text) {
  return provider + ':' + (provider === 'apple' ? searchRegionKey() : '') + ':' + text.toLowerCase();
}
function getCachedSuggestions(provider, text) {
  return suggestionCache.get(suggestionKey(provider, text)) || null;
}
function renderLandmarkHits(hits) {
  list.replaceChildren();
  choices = [];
  cur = 0;
  for (const h of hits) {
    option(h.name, h.city, () => {
      q.value = '';
      q.blur();
      pick(h.spot, h.label);
    });
  }
  if (choices.length) choices[0].classList.add('active');
}
function prefetchCompletion(item, label) {
  if (item.coordinate || resolvedCache.has(label) || typeof mapkit === 'undefined') return;
  resolvedCache.set(label, null);
  try {
    getAppleSearcher().search(
      item,
      (err, data) => {
        const hit = !err && (data?.places || []).find((p) => p.coordinate);
        if (hit) cachePut(resolvedCache, label, hit.coordinate);
        else resolvedCache.delete(label);
      },
      appleMap?.region ? { region: appleMap.region } : undefined,
    );
  } catch {
    resolvedCache.delete(label);
  }
}
function renderAppleSuggestions(results, text) {
  list.replaceChildren();
  choices = [];
  cur = 0;
  const seen = new Set();
  for (const item of results.slice(0, 6)) {
    const lines = (item.displayLines || []).filter(Boolean),
      name = lines[0] || text,
      detail = lines.slice(1).join(', '),
      label = [name, detail].filter(Boolean).join(', ');
    if (!name || seen.has(label)) continue;
    seen.add(label);
    option(name, detail, () => resolveCompletion(item, label));
    if (!item.coordinate) {
      const btn = choices[choices.length - 1];
      btn.addEventListener('pointerenter', () => prefetchCompletion(item, label), { once: true });
      btn.addEventListener('focus', () => prefetchCompletion(item, label), { once: true });
      if (choices.length === 1) prefetchCompletion(item, label);
    }
  }
  if (choices.length) choices[0].classList.add('active');
}
function suggestApple(text) {
  const seq = ++searchSeq;
  const req = (call = {
    abort() {
      searchSeq++;
    },
  });
  const key = suggestionKey('apple', text);
  try {
    getAppleSearcher().autocomplete(
      text,
      (err, data) => {
        if (seq !== searchSeq || q.value.trim() !== text) return;
        if (call === req) call = null;
        if (err || !data) return findPhoton(text, { quiet: true });
        const results = data.results || [];
        cachePut(suggestionCache, key, results);
        renderAppleSuggestions(results, text);
      },
      appleMap?.region ? { region: appleMap.region } : undefined,
    );
  } catch {
    if (call === req) call = null;
    findPhoton(text, { quiet: true });
  }
}
function resolveCompletion(item, label) {
  const coord = item.coordinate || resolvedCache.get(label);
  if (coord) {
    const s = four.encode(coord.latitude, coord.longitude);
    if (s) {
      q.value = '';
      q.blur();
      return pick(s, label);
    }
  }
  if (typeof mapkit === 'undefined') return findPhoton(label);
  clearResults();
  const seq = ++searchSeq;
  const req = (call = {
    abort() {
      searchSeq++;
    },
  });
  notice('Finding location…');
  try {
    getAppleSearcher().search(
      item,
      (err, data) => {
        if (seq !== searchSeq) return;
        if (call === req) call = null;
        const placeHit = (data?.places || []).find((p) => p.coordinate);
        if (err || !placeHit) return find(label);
        cachePut(resolvedCache, label, placeHit.coordinate);
        const s = four.encode(placeHit.coordinate.latitude, placeHit.coordinate.longitude);
        if (!s) return find(label);
        q.value = '';
        q.blur();
        pick(s, label);
      },
      appleMap?.region ? { region: appleMap.region } : undefined,
    );
  } catch {
    if (call === req) call = null;
    find(label);
  }
}
function renderPhotonSuggestions(items, text, { quiet = false } = {}) {
  list.replaceChildren();
  choices = [];
  cur = 0;
  const seen = new Set();
  for (const f of items) {
    const p = f.properties,
      [lng, lat] = f.geometry.coordinates,
      s = four.encode(lat, lng);
    if (!s) continue;
    const name =
      p.name ||
      [p.housenumber, p.street].filter(Boolean).join(' ') ||
      p.city ||
      p.country ||
      text;
    const detail = [
      ...new Set([p.city || p.county || p.state, p.country].filter((x) => x && x !== name)),
    ].join(', ');
    const label = [name, detail].filter(Boolean).join(', ');
    if (seen.has(label)) continue;
    seen.add(label);
    option(name, detail || s.plus, () => {
      q.value = '';
      q.blur();
      pick(s, label);
    });
  }
  if (!choices.length && !quiet) notice('No places found. Try adding the city or country.');
  else if (choices.length) choices[0].classList.add('active');
}
async function findPhoton(text, { quiet = false } = {}) {
  if (!quiet) q.value = text;
  clearResults();
  const key = suggestionKey('photon', text);
  const cached = suggestionCache.get(key);
  if (cached) return renderPhotonSuggestions(cached, text, { quiet });
  const req = (call = new AbortController());
  if (!quiet) notice('Searching places…');
  try {
    const r = await fetch(
      'https://photon.komoot.io/api/?lang=en&limit=6&q=' + encodeURIComponent(text),
      { signal: req.signal },
    );
    if (!r.ok) throw Error();
    const items = (await r.json()).features || [];
    if (req.signal.aborted || (quiet && q.value.trim() !== text)) return;
    cachePut(suggestionCache, key, items);
    renderPhotonSuggestions(items, text, { quiet });
  } catch {
    if (!req.signal.aborted && !quiet) {
      list.replaceChildren();
      notice('Place search is unavailable. Coordinates and four words still work.');
    }
  } finally {
    if (call === req) call = null;
  }
}
function find(text) {
  if (mapProvider !== 'apple' || typeof mapkit === 'undefined') return findPhoton(text);
  q.value = text;
  clearResults();
  const seq = ++searchSeq;
  const req = (call = {
    abort() {
      searchSeq++;
    },
  });
  notice('Searching places…');
  try {
    getAppleSearcher().search(
      text,
      (err, data) => {
        if (seq !== searchSeq) return;
        if (call === req) call = null;
        if (err || !data) return findPhoton(text);
        list.replaceChildren();
        const seen = new Set();
        for (const p of (data.places || []).slice(0, 6)) {
          if (!p.coordinate) continue;
          const s = four.encode(p.coordinate.latitude, p.coordinate.longitude);
          if (!s) continue;
          const name = p.name || p.formattedAddress || text;
          const detail =
            p.formattedAddress && p.formattedAddress !== name
              ? p.formattedAddress
              : [
                  ...new Set(
                    [p.locality, p.administrativeArea, p.country].filter((x) => x && x !== name),
                  ),
                ].join(', ');
          const label = [name, detail].filter(Boolean).join(', ');
          if (seen.has(label)) continue;
          seen.add(label);
          option(name, detail || s.plus, () => pick(s, label));
        }
        if (!choices.length) notice('No places found. Try adding the city or country.');
        else choices[0].classList.add('active');
      },
      appleMap?.region ? { region: appleMap.region } : undefined,
    );
  } catch {
    if (call === req) call = null;
    findPhoton(text);
  }
}
q.oninput = () => search();
q.onfocus = () => {
  if (!list.children.length) search();
};
q.onkeydown = (e) => {
  if (e.key === 'Escape') {
    clearResults();
    q.value = '';
    q.blur();
  }
  if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && choices.length) {
    e.preventDefault();
    cur = (cur + (e.key === 'ArrowUp' ? -1 : 1) + choices.length) % choices.length;
    choices.forEach((b, i) => b.classList.toggle('active', i === cur));
    choices[cur].scrollIntoView({ block: 'nearest' });
  }
};
$('search').onsubmit = (e) => {
  e.preventDefault();
  if (choices.length) choices[cur].click();
  else search(true);
};
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('#search,#map')) clearResults();
});
function checkWords(s, raw, first = false, fromHash = false) {
  // Compare against the decoder's normalized result: whitespace and alternate
  // separators must never turn bare words into a verified link.
  const words = raw
    .trim()
    .toLowerCase()
    .split(/[.\s]+/)
    .join('.');
  if (words !== s.words) return pick(s, '', !first);
  if (fromHash) clearSelection();
  else visit++;
  const paired = s.version === 'v2';
  $('guard').querySelector('h2').textContent = paired
    ? 'Check the location'
    : 'Check the word order';
  $('guard').querySelector('p').textContent = paired
    ? 'The order is valid, but similar-sounding words can lead somewhere else. Check the town or landmark on the map before travelling.'
    : 'Swapping two words is rejected, but other reorderings can lead to a different place. Compare this Plus Code with the original, or check the map before travelling.';
  $('confirmWords').textContent = s.words;
  $('guardCode').textContent = s.plus + ' · ' + coords(s);
  $('guardEdit').onclick = () => {
    hide();
    q.value = s.words;
    q.focus();
    q.select();
  };
  $('guardMap').onclick = () => pick(s);
  modal('guard');
}

function route(initial = false) {
  hide();
  if (!location.hash) {
    const saved = history.state?.spot;
    const spot = saved && verifiedSlugRe.test(saved) && fromCode(saved);
    return pick(spot || start, '', !initial);
  }
  const raw = decoded(location.hash.slice(1)).trim();
  const s = fromCode(raw);
  if (s && verifiedSlugRe.test(raw)) return pick(s, '', !initial, { shared: true });
  if (s) {
    checkWords(s, raw, initial, true);
    return;
  }
  clearSelection();
  move();
  $('guidance').textContent =
    'This link doesn’t match a WhatFour address. Use the GPS coordinates or Plus Code on the original card instead.';
}
$('move').onclose = () => {
  if ($('card').hidden) toast('Choose a spot to create a new address.');
  else fit();
};
addEventListener('hashchange', () => route());
// Printable cards
let entrance = null,
  change = 0;
function resetPhoto() {
  change++;
  entrance?.close();
  entrance = null;
  $('picture').value = '';
  $('photoBtn').querySelector('span').textContent = 'Add photo';
}
function renderCard() {
  if (!selected || $('card').hidden) return;
  ensureQR();
  const c = document.createElement('canvas');
  c.width = 1440;
  c.height = entrance ? 1264 : 824;
  const ctx = c.getContext('2d'),
    ink = '#1c1c1a',
    grey = '#64645f',
    blue = '#2456f5',
    t = entrance ? 440 : 0;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  if (entrance) {
    const ratio = Math.max(c.width / entrance.width, t / entrance.height),
      w = entrance.width * ratio,
      h = entrance.height * ratio;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, c.width, t);
    ctx.clip();
    ctx.drawImage(entrance, (c.width - w) / 2, (t - h) / 2, w, h);
    ctx.restore();
  }
  ctx.translate(0, t);
  const font = (s, sz, weight = 400, max = 1300, f = 'Inter') => {
    do {
      ctx.font = `${weight} ${sz--}px ${f},sans-serif`;
    } while (ctx.measureText(s).width > max && sz > 15);
    return sz + 1;
  };
  const label = (s, x, y, sz, w = 400, tint = ink, max = 1270, f) => {
    font(s, sz, w, max, f);
    ctx.fillStyle = tint;
    ctx.fillText(s, x, y);
  };
  // Draw just the destination, address and scan code on the saved card.
  const title = $('titleInput').value.trim(),
    note = $('note').value.trim();
  const pair = selected.words.split('.');
  const lines = [pair[0] + '.' + pair[1] + '.', pair[2] + '.' + pair[3]];
  const size = Math.min(...lines.map((line) => font(line, 113, 500, 878)));
  if (title) label(title, 76, 111, 52, 500, ink, 1250);
  const mid = 334 + (title ? 24 : -15) - (note ? 31 : 0);
  for (let i = 0; i < 2; i++) {
    let x = 72;
    const y = mid + (i - 0.5) * size * 1.12 + size * 0.34;
    for (const part of lines[i].split(/(\.)/).filter(Boolean)) {
      label(part, x, y, size, 500, part === '.' ? blue : ink);
      x += ctx.measureText(part).width;
    }
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage($('code'), 1000, mid - 198, 396, 396);
  if (note) label(note, 76, 576, 40, 400, grey, 1290);
  ctx.fillStyle = '#e9e9e8';
  ctx.fillRect(76, 642, 1288, 3);
  label(coords(selected), 76, 748, 42, 400, ink, 925, 'JetBrains');
  ctx.textAlign = 'right';
  label('whatfour', 1364, 748, 40, 600, grey);
  $('png').src = c.toDataURL('image/png');
}
$('note').oninput = renderCard;
$('photoBtn').onclick = () => {
  if (entrance) {
    resetPhoto();
    renderCard();
  } else $('picture').click();
};
$('picture').onchange = async () => {
  const file = $('picture').files[0];
  if (!file) return;
  const n = ++change;
  try {
    if (file.size > 25e6 || !['image/png', 'image/webp', 'image/jpeg'].includes(file.type))
      throw Error();
    const bitmap = await createImageBitmap(file);
    if (n !== change) {
      bitmap.close();
      return;
    }
    entrance?.close();
    entrance = bitmap;
    $('photoBtn').querySelector('span').textContent = 'Remove photo';
    renderCard();
  } catch {
    $('photoBtn').querySelector('span').textContent = 'Try a JPEG, PNG or WebP under 25 MB';
  }
};
addEventListener('beforeprint', () => {
  if ($('createCard').open) renderCard();
});
// Each action has one entry point. The QR and card both use the current GPS canvas.
$('more').onclick = () => {
  $('saveBtn').disabled = $('toWeb').disabled = !selected;
  $('newSpot').hidden = !receiving;
  modal('menu');
};
$('qr').onclick = () => {
  ensureQR();
  $('largeQR').src = $('code').toDataURL('image/png');
  $('copyQR').hidden = !navigator.clipboard?.write || !window.ClipboardItem;
  modal('qrView');
};
$('saveQR').onclick = () => download($('largeQR').src, 'qr-' + selected.words + '.png');
$('copyQR').onclick = async () => {
  try {
    const blob = new Promise((resolve, reject) =>
      $('code').toBlob((b) => (b ? resolve(b) : reject()), 'image/png'),
    );
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    feedback($('copyQR'), 'Copied');
  } catch {
    toast('Can’t copy images here', 'error', {
      value: 'This browser blocks copying images.',
      action: { label: 'Save QR', run: () => $('saveQR').click() },
    });
  }
};
function feedback(button, text) {
  clearTimeout(button.timer);
  const label = button.querySelector('span');
  label.textContent = text;
  button.timer = setTimeout(() => (label.textContent = 'Copy QR'), 1400);
}
function editing(open) {
  $('editFields').hidden = !open;
  $('editCard').setAttribute('aria-expanded', String(open));
  $('editCard').innerHTML = open ? icon('check') + 'Done' : icon('pencil') + 'Edit';
  if (open) {
    $('titleInput').focus();
    $('titleInput').select();
  }
}
$('saveBtn').onclick = () => {
  if (!selected || $('card').hidden) return toast('Choose a spot first.');
  $('titleInput').value = custom || (place === 'Selected spot' ? '' : place);
  editing(false);
  renderCard();
  modal('createCard');
  document.fonts.ready.then(renderCard);
};
$('editCard').onclick = () => editing($('editFields').hidden);
$('editFields').onkeydown = (e) => {
  if (e.key === 'Enter' && e.target.matches('input')) editing(false);
};
$('titleInput').oninput = () => {
  custom = $('titleInput').value.trim();
  renderCard();
};
$('download').onclick = () => download($('png').src, 'whatfour-' + selected.words + '.png');

// Keyboard shortcuts, shown in tooltips. Ignored while typing, with a modifier,
// or with a dialog open. The map keeps its own +/- while it has focus.
const shortcuts = {
  '/': () => q.focus(),
  c: () => selected && copyAddress(false),
  l: () => selected && copyAddress(true),
  s: () => $('shuffle').click(),
  f: () => !$('locate').disabled && locate(),
  d: () => selected && $('goBtn').click(),
  q: () => selected && $('qr').click(),
  '+': () => map?.zoomIn(),
  '=': () => map?.zoomIn(),
  '-': () => map?.zoomOut(),
};
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  if (e.target.matches?.('input, textarea, select, [contenteditable]')) return;
  if (document.querySelector('dialog[open]') || !$('shareMenu').hidden) return;
  const key = e.key.toLowerCase();
  if (/^[-+=]$/.test(key) && e.target.closest?.('#map') && !e.target.closest('.pin')) return;
  const run = shortcuts[key];
  if (!run) return;
  e.preventDefault();
  run();
});

$('aboutBtn').onclick = () => {
  $('filePin').hidden = !selected;
  const button = $('switchWords');
  if (!selected || $('card').hidden) {
    button.hidden = true;
    return modal('about');
  }
  const base = four.base.fromPlus(selected.plus),
    preferred = four.fromPlus(selected.plus);
  const alternative =
    preferred && preferred.words !== selected.words
      ? preferred
      : base && base.words !== selected.words
        ? base
        : null;
  button.hidden = !alternative;
  if (alternative) {
    button.textContent =
      version(alternative) === 'v2' ? 'Show fixed-order scene (v2)' : 'Show global words (v2g)';
    button.onclick = () => {
      pick(alternative, place, false, { keepCard: true });
    };
  }
  modal('about');
};
$('getGrammar').onclick = () =>
  saveText(ARCHIVE.files['data/grammar-v2.json'], 'grammar-v2.json', 'application/json');
$('getTiles').onclick = () => saveText(ARCHIVE.files['data/tiles-v2.gamma64'], 'tiles-v2.gamma64');
$('specBtn').onclick = () => {
  $('src').textContent = specification(ARCHIVE.files) + '\n' + WEB_NOTICES;
  modal('spec');
};
$('getArchive').onclick = () =>
  saveText(JSON.stringify(ARCHIVE, null, 2) + '\n', 'whatfour-v2.json', 'application/json');
$('getCore').onclick = () =>
  saveText($('codec').textContent + '\n' + $('paired').textContent, 'whatfour.js');
$('getWords').onclick = () =>
  saveText(ARCHIVE.files['data/english-global.txt'], 'english-global.txt');
$('offline').onclick = () =>
  saveText(converter(ARCHIVE.files, OFFLINE_SCRIPTS), 'whatfour-offline.html', 'text/html');
// Shared links use the same card; GPS shows distance instead of replacing the pin.
let receiving = false,
  me = null,
  lastFix = null,
  visit = 0;
function updateFix() {
  if (mapProvider === 'apple' && appleMap) {
    if (appleArrival.length) {
      appleMap.removeOverlays(appleArrival);
      appleArrival = [];
    }
    if (receiving && lastFix) {
      const { point, accuracy } = lastFix;
      if (accuracy < 2000) {
        const ring = [];
        for (let i = 0; i < 64; i++) {
          const a = (2 * Math.PI * i) / 64;
          ring.push(
            new mapkit.Coordinate(
              point[1] + (Math.sin(a) * accuracy) / 111320,
              point[0] + (Math.cos(a) * accuracy) / (111320 * Math.cos((point[1] * Math.PI) / 180)),
            ),
          );
        }
        appleArrival.push(
          new mapkit.PolygonOverlay(ring, {
            style: new mapkit.Style({
              fillColor: '#2f8f4e',
              fillOpacity: 0.12,
              strokeColor: null,
            }),
          }),
        );
      }
      if (lastFix.m < 500)
        appleArrival.push(
          new mapkit.PolylineOverlay(
            [
              new mapkit.Coordinate(point[1], point[0]),
              new mapkit.Coordinate(selected.lat, selected.lng),
            ],
            {
              style: new mapkit.Style({
                strokeColor: satellite ? '#ddd' : '#494942',
                strokeOpacity: 0.6,
                lineDash: [4, 7],
                lineWidth: 1.6,
              }),
            },
          ),
        );
      if (appleArrival.length) appleMap.addOverlays(appleArrival);
    }
    return;
  }
  if (!map?.getSource?.('arrival')) return;
  const features = [];
  if (receiving && lastFix) {
    const { point, accuracy } = lastFix;
    if (accuracy < 2000) {
      const ring = [];
      for (let i = 0; i <= 64; i++) {
        const a = (2 * Math.PI * i) / 64;
        ring.push([
          point[0] + (Math.cos(a) * accuracy) / (111320 * Math.cos((point[1] * Math.PI) / 180)),
          point[1] + (Math.sin(a) * accuracy) / 111320,
        ]);
      }
      ring[64] = ring[0];
      features.push({
        type: 'Feature',
        properties: {},
        geometry: { type: 'Polygon', coordinates: [ring] },
      });
    }
    if (lastFix.m < 500)
      features.push({
        type: 'Feature',
        properties: {},
        geometry: { type: 'LineString', coordinates: [point, [selected.lng, selected.lat]] },
      });
  }
  map.getSource('arrival').setData({ type: 'FeatureCollection', features });
}
function arrivalLayers() {
  map.addSource('arrival', { type: 'geojson', data: empty() });
  map.addLayer({
    id: 'accuracyArea',
    type: 'fill',
    source: 'arrival',
    filter: ['==', '$type', 'Polygon'],
    paint: { 'fill-color': '#2f8f4e', 'fill-opacity': 0.12 },
  });
  map.addLayer({
    id: 'toDoor',
    type: 'line',
    source: 'arrival',
    filter: ['==', '$type', 'LineString'],
    paint: {
      'line-color': '#494942',
      'line-opacity': 0.6,
      'line-dasharray': [1.3, 2.5],
      'line-width': 1.6,
    },
  });
  updateFix();
}
function clearArrival() {
  $('locate').removeAttribute('data-located');
  if (mapProvider === 'apple' && appleMap && appleMe) {
    appleMap.removeAnnotation(appleMe);
    appleMe = null;
  }
  me?.remove?.();
  me = lastFix = null;
  updateFix();
}
$('newSpot').onclick = () => pick(selected, place, false, { keepCard: true });
$('goBtn').onclick = () => {
  const ll = coords(selected).replace(' ', '');
  const routes = [
    ['Apple Maps', 'https://maps.apple.com/?daddr=' + ll],
    ['Google Maps', 'https://www.google.com/maps/dir/?api=1&destination=' + ll],
    ['Waze', 'https://waze.com/ul?ll=' + ll + '&navigate=yes'],
  ];
  let choice;
  try {
    choice = localStorage.getItem('whatfour.nav');
  } catch {}
  routes.sort(([a], [b]) => Number(b === choice) - Number(a === choice));
  $('routeList').replaceChildren();
  for (const [name, url] of routes) {
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.className = 'option button';
    a.innerHTML = name + (name === choice ? '<small>Last used</small>' : '') + icon('out');
    a.onclick = () => {
      try {
        localStorage.setItem('whatfour.nav', name);
      } catch {}
    };
    $('routeList').append(a);
  }
  modal('doorRoutes');
};
function showDistance(c) {
  if (!ready || !map)
    return toast('Map unavailable', 'error', { id: 'locate', value: 'You can still open Directions.' });
  if (Math.abs(c.latitude) > 85.0511)
    return toast('You’re outside map coverage', 'error', { id: 'locate' });
  const point = [c.longitude, c.latitude],
    target = [selected.lng, selected.lat];
  const m = metersBetween(point, target);
  const text = (m >= 1000 ? (m / 1000).toFixed(1) + ' km' : Math.round(m) + ' m') + ' away';
  notify({ kind: 'success', id: 'locate', anchor: $('locate'), title: text });
  $('locate').dataset.located = '';
  if (mapProvider === 'apple' && appleMap) {
    if (appleMe) appleMap.removeAnnotation(appleMe);
    const dot = document.createElement('div');
    dot.className = 'self';
    appleMe = new mapkit.Annotation(new mapkit.Coordinate(c.latitude, c.longitude), () => dot, {
      anchorOffset: new DOMPoint(0, -8),
    });
    appleMap.addAnnotation(appleMe);
  } else {
    me?.remove?.();
    const dot = document.createElement('div');
    dot.className = 'self';
    me = new maplibregl.Marker({ element: dot }).setLngLat(point).addTo(map);
  }
  lastFix = { point, m, accuracy: c.accuracy };
  updateFix();
  focusSpot(Math.max(map.getZoom(), m < 35 ? 19.6 : 16.6));
}
