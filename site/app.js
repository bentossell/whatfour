'use strict';
const $ = (id) => document.getElementById(id),
  lex = ARCHIVE.files['data/english-global.txt'].trim().split(/\s+/),
  four = MapfoldV2(
    MapfoldGlobal(lex),
    JSON.parse(ARCHIVE.files['data/grammar-v2.json']),
    ARCHIVE.files['data/tiles-v2.gamma64'],
  );
const dark = matchMedia('(prefers-color-scheme:dark)'),
  phone = matchMedia('(max-width:720px)'),
  motion = matchMedia('(prefers-reduced-motion:reduce)');
const icons = {
  pencil: 'm15 5 4 4M4 20l4.5-1L20 7.5a2.8 2.8 0 0 0-4-4L4.9 15Z',
  down: 'M6 9l6 6 6-6',
  mail: 'M3 5h18v14H3zM3 5l9 8 9-8',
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
  share: 'M12 15V2m-5 5 5-5 5 5M7 10H4v11h16V10h-3',
  download: 'M12 2v13m-5-5 5 5 5-5M4 15v6h16v-6',
  dir: 'M12 2 2 12l10 10 10-10zM8.5 14v-3H16m-2.5-2.5L16 11l-2.5 2.5',
  link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7L12 5m2 6a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7L12 19',
  out: 'M6 18 18 6M6 6h12v12',
  print: 'M6 9V3h12v6M6 18H3V9h18v9h-3M6 14h12v8H6zM17 12h1',
};
function icon(i) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24">${icons[i][0] === '<' ? icons[i] : '<path d="' + icons[i] + '"/>'}</svg>`;
}
document.querySelectorAll('[data-i]').forEach((el) => (el.outerHTML = icon(el.dataset.i)));
addEventListener('keydown', (e) => {
  if (e.key === 'Tab') document.documentElement.dataset.kbd = '';
});
addEventListener('pointerdown', () => delete document.documentElement.dataset.kbd);
let toastTimer;
function toast(msg) {
  clearTimeout(toastTimer);
  $('toast').hidden = false;
  $('toast').textContent = msg;
  toastTimer = setTimeout(() => ($('toast').hidden = true), 3200);
}
function hide() {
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
async function copy(text, msg) {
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
  hide();
  toast(msg);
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
  geo = (s) => 'geo:' + coords(s).replace(' ', ''),
  shareable = /^https?:$/.test(location.protocol);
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
  appleArrival = [],
  appleLoaded = false,
  appleTapAC = null,
  marker = null,
  satellite = false,
  ready = false;
function makePinNode() {
  const node = document.createElement('div');
  node.className = 'pin';
  node.innerHTML =
    '<svg viewBox="0 0 38 48" style="stroke:white;stroke-width:2.5;fill:#2456f5"><path d="M19 46C16 42 2 29 2 19a17 17 0 1 1 34 0c0 10-14 23-17 27Z"/><circle cx="19" cy="19" r="5.5" fill="white"/></svg>';
  return node;
}
function fit() {
  if ($('card').hidden) return;
  if (innerWidth < 390 || innerWidth > 1060) $('q').placeholder = 'Place, words or GPS';
  else $('q').placeholder = 'Search places, words or GPS';
  const w = $('words');
  w.style.fontSize = '';
  const initial = parseFloat(getComputedStyle(w).fontSize);
  const need = Math.max(...Array.from(w.children, (s) => s.scrollWidth));
  const max = w.parentElement.clientWidth - $('qr').offsetWidth - 6;
  if (need > max) w.style.fontSize = Math.floor((initial * max) / need) + 'px';
}
new ResizeObserver(() => {
  document.documentElement.style.setProperty('--height', $('card').offsetHeight + 'px');
  fit();
}).observe($('card'));
document.fonts.ready.then(fit);
function clearSelection() {
  visit++;
  selected = null;
  $('card').hidden = true;
  document.title = 'WhatFour · Share a location';
  if (mapProvider === 'apple' && appleMap) {
    if (applePin) {
      appleMap.removeAnnotation(applePin);
      applePin = null;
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
function pick(s, name = '', move = true, accuracy = null, { switchingAlias = false } = {}) {
  finder(false);
  if (!s) return;
  clearResults();
  hide();
  $('card').hidden = false;
  visit++;
  const keepDetails = switchingAlias && selected?.plus === s.plus;
  selected = s;
  if (!keepDetails) {
    custom = '';
    resetPhoto();
    $('note').value = '';
    $('accuracy').hidden = accuracy === null;
  }
  $('decimals').textContent = coords(s);
  place = name || (s.plus === start.plus ? 'Tower Bridge, London' : 'Selected spot');
  $('name').textContent = custom || place;
  const p = s.words.split('.');
  $('words').innerHTML =
    `<span>${p[0]}<b>.</b>${p[1]}<b>.</b></span><span>${p[2]}<b>.</b>${p[3]}</span>`;
  $('words').ariaLabel = 'Copy ' + s.words;
  $('coords').querySelector('span').textContent = coords(s);
  $('olc').querySelector('span').textContent = s.plus;
  qr($('code'), geo(s));
  if (accuracy !== null)
    $('accuracy').textContent =
      `GPS accuracy ±${Math.ceil(accuracy)} m. Check the pin before sharing.`;
  document.title = s.words + ' · WhatFour';
  try {
    history.replaceState(null, '', '#' + s.words + '/' + s.plus);
  } catch {}
  fit();
  renderPin();
  if (move && map) focusSpot(18.8);
}
// Map viewport, layers and geolocation
function offset() {
  if (receiving) return doorOffset();
  if ($('card').hidden) return [0, 0];
  if (innerHeight <= 490) return [Math.min(145, innerWidth * 0.25), 0];
  if (phone.matches) return [0, -Math.round(($('card').offsetHeight - 40) / 2)];
  if (innerWidth < 950) return [185, 0];
  return [0, 0];
}
function appleViewSize() {
  const el = $('map');
  return [Math.max(el.clientWidth || innerWidth, 200), Math.max(el.clientHeight || innerHeight, 200)];
}
function appleRegionFor(lat, lng, z, off = [0, 0]) {
  const [w, h] = appleViewSize(),
    clampedLat = Math.max(-85, Math.min(85, lat)),
    lngDelta = Math.min(180, (360 / 2 ** z) * (w / 512)),
    cosLat = Math.max(0.05, Math.cos((clampedLat * Math.PI) / 180)),
    latDelta = Math.min(150, lngDelta * cosLat * (h / w)),
    centerLat = Math.max(-85, Math.min(85, clampedLat + (off[1] / h) * latDelta)),
    centerLng = ((((lng - (off[0] / w) * lngDelta) + 180) % 360) + 360) % 360 - 180;
  return new mapkit.CoordinateRegion(
    new mapkit.Coordinate(centerLat, centerLng),
    new mapkit.CoordinateSpan(latDelta, lngDelta),
  );
}
function appleZoom() {
  if (!appleMap) return 15;
  const [w] = appleViewSize();
  return Math.log2((360 * (w / 512)) / Math.max(appleMap.region.span.longitudeDelta, 1e-7));
}
function focusSpot(z) {
  if (!map || $('card').hidden || !selected) return;
  if (mapProvider === 'apple' && appleMap) {
    const region = appleRegionFor(selected.lat, selected.lng, z, offset());
    appleMap.setRegionAnimated(region, !motion.matches);
    return;
  }
  map.easeTo({
    center: [selected.lng, Math.max(-85.0511, Math.min(85.0511, selected.lat))],
    zoom: z,
    offset: offset(),
    duration: motion.matches ? 0 : 450,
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
      toast('Outside map coverage. Use the coordinates on the card.');
      return;
    }
    const z = appleZoom(),
      coord = new mapkit.Coordinate(s.lat, s.lng);
    if (applePin) {
      applePin.coordinate = coord;
      applePinEl?.classList.toggle('tight', z >= 18);
    } else {
      applePinEl = makePinNode();
      applePinEl.classList.toggle('tight', z >= 18);
      const opts = { anchorOffset: new DOMPoint(0, 0) };
      if (mapkit.Annotation.CollisionMode) opts.collisionMode = mapkit.Annotation.CollisionMode.None;
      if (mapkit.Annotation.DisplayPriority)
        opts.displayPriority = mapkit.Annotation.DisplayPriority.Required;
      applePin = new mapkit.Annotation(coord, () => applePinEl, opts);
      appleMap.addAnnotation(applePin);
    }
    const pale = satellite || dark.matches;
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
    toast('Outside map coverage. Use the coordinates on the card.');
  } else marker.setLngLat([s.lng, s.lat]).addTo(map);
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
function grid() {
  if (mapProvider === 'apple' && appleMap) {
    const z = appleZoom();
    applePinEl?.classList.toggle('tight', z >= 18);
    if (appleGrid.length) {
      appleMap.removeOverlays(appleGrid);
      appleGrid = [];
    }
    // Refresh selected cell box visibility when crossing zoom 17.8
    if (selected && !$('card').hidden) {
      if (z >= 17.8 && !appleSpot && Math.abs(selected.lat) < 85.0511) renderPin();
      else if (z < 17.8 && appleSpot) {
        appleMap.removeOverlay(appleSpot);
        appleSpot = null;
      }
    }
    if (receiving || z < 17.8) return;
    const reg = appleMap.region,
      x = reg.center.longitude - reg.span.longitudeDelta / 2 - 0.0004,
      r = reg.center.longitude + reg.span.longitudeDelta / 2 + 0.0004,
      y = reg.center.latitude - reg.span.latitudeDelta / 2 - 0.0004,
      t = reg.center.latitude + reg.span.latitudeDelta / 2 + 0.0004,
      pale = satellite || dark.matches,
      opacity = z >= 20 ? 0.18 : z >= 18.7 ? 0.12 : ((z - 17.8) / 0.9) * 0.12,
      style = new mapkit.Style({
        strokeColor: pale ? '#fff' : '#1c1c1a',
        strokeOpacity: Math.max(0.02, opacity),
        lineWidth: 1,
      });
    const maxLines = 160;
    const cStart = Math.floor(x * 32000),
      cEnd = Math.floor(r * 32000),
      rStart = Math.floor(y * 40000),
      rEnd = Math.floor(t * 40000);
    if (cEnd - cStart + (rEnd - rStart) > maxLines) return;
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
  return 'https://tiles.openfreemap.org/styles/' + (dark.matches ? 'dark' : 'liberty');
}
function mapFailed() {
  if (ready) return;
  $('map').hidden = true;
  if (receiving) $('viewOptions').hidden = true;
  $('fallbackTitle').textContent = 'Map unavailable';
  $('fallbackText').textContent =
    'Four words, GPS, Plus Codes and cards still work. Reconnect and reload for map tiles.';
  $('sat').hidden = true;
  $('sat').disabled = true;
  document.querySelector('.zoom').hidden = true;
}
function layers() {
  const light = !dark.matches;
  // Liberty replaces flat footprints with extrusions at z14. Keep the flat
  // layer at door-level zoom so roofs never obscure the selected entrance.
  const buildings = map.getLayer('building');
  if (buildings?.type === 'fill') {
    map.setLayerZoomRange('building', buildings.minzoom ?? (light ? 13 : 12), 24);
    map.setPaintProperty('building', 'fill-color', light ? '#dedbd3' : '#35363b');
    map.setPaintProperty('building', 'fill-outline-color', light ? '#99958a' : '#797c84');
  }
  if (light)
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
        id.includes('one_way') ||
        id === 'poi_r20'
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
      'line-color': light ? '#1c1c1a' : '#fff',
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
    paint: { 'line-color': light ? '#2456f5' : '#fff', 'line-width': 2 },
  });
  arrivalLayers();
  colorLayers();
  renderPin();
  grid();
}
function colorLayers() {
  if (mapProvider === 'apple' && appleMap) {
    appleMap.mapType = satellite ? mapkit.Map.MapTypes.Hybrid : mapkit.Map.MapTypes.Standard;
    appleMap.colorScheme = dark.matches
      ? mapkit.Map.ColorSchemes.Dark
      : mapkit.Map.ColorSchemes.Light;
    renderPin();
    grid();
    updateFix();
    return;
  }
  if (!map?.getLayer?.('cells')) return;
  const pale = dark.matches;
  map.setPaintProperty('cells', 'line-color', pale ? '#fff' : '#1c1c1a');
  map.setPaintProperty('edge', 'line-color', pale ? '#fff' : '#2456f5');
}
function initialZoom(center) {
  return receiving
    ? pinZoom()
    : center.plus === start.plus
      ? phone.matches
        ? 15.25
        : 15.75
      : 18.7;
}
function startMapLibre() {
  const center = selected || start;
  if (navigator.onLine === false || typeof maplibregl === 'undefined') return mapFailed();
  try {
    mapProvider = 'maplibre';
    satellite = false;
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
    renderPin();
    map.on('style.load', layers);
    map.on('moveend', grid);
    map.on('load', () => {
      ready = true;
      if (receiving) updateViewOptions();
      $('map').hidden = false;
      map.resize();
      document.querySelector('.zoom').hidden = false;
    });
    map.on('click', (e) => {
      if (receiving) return;
      if ($('results').children.length) {
        clearResults();
        $('q').blur();
        return;
      }
      const s = four.encode(e.lngLat.lat, e.lngLat.wrap().lng);
      pick(s, '', false);
      if (map.getZoom() < 17.8) focusSpot(19);
    });
    map.on('error', () => {
      if (!map.isStyleLoaded() && !map.getStyle()) mapFailed();
    });
    setTimeout(mapFailed, 14000);
    dark.onchange = () => map.setStyle(mapStyle(), { diff: false });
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
      if (pattern.startsWith('*.') && host.endsWith(pattern.slice(1)) && host.length > pattern.length - 1)
        return token;
    }
  }
  return MAPKIT_TOKENS.default || '';
}
function startAppleMap(token) {
  const center = selected || start;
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
    appleArrival = [];
    appleLoaded = false;
    map = null;
    mapProvider = null;
    startMapLibre();
  }
  const loadTimer = setTimeout(fallback, 7000);
  const script = document.createElement('script');
  script.src = 'https://cdn.apple-mapkit.com/mk/5.x.x/mapkit.js';
  script.crossOrigin = 'anonymous';
  script.async = true;
  script.onerror = fallback;
  script.onload = () => {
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
      appleMap = new mapkit.Map('map', {
        region: appleRegionFor(center.lat, center.lng, initialZoom(center), offset()),
        isRotationEnabled: false,
        showsCompass: mapkit.FeatureVisibility.Hidden,
        showsZoomControl: false,
        showsMapTypeControl: false,
        showsScale: mapkit.FeatureVisibility.Hidden,
        colorScheme: dark.matches
          ? mapkit.Map.ColorSchemes.Dark
          : mapkit.Map.ColorSchemes.Light,
        mapType: satellite ? mapkit.Map.MapTypes.Hybrid : mapkit.Map.MapTypes.Standard,
      });
      map = {
        areTilesLoaded: () => appleLoaded,
        getZoom: () => appleZoom(),
        zoomIn() {
          const c = appleMap.center;
          appleMap.setRegionAnimated(
            appleRegionFor(c.latitude, c.longitude, Math.min(20.5, appleZoom() + 1)),
            !motion.matches,
          );
        },
        zoomOut() {
          const c = appleMap.center;
          appleMap.setRegionAnimated(
            appleRegionFor(c.latitude, c.longitude, Math.max(1.5, appleZoom() - 1)),
            !motion.matches,
          );
        },
        resize() {},
      };
      const markReady = () => {
        if (settled) return;
        settled = true;
        clearTimeout(loadTimer);
        appleLoaded = true;
        ready = true;
        if (receiving) updateViewOptions();
        $('map').hidden = false;
        $('sat').hidden = false;
        $('sat').disabled = false;
        document.querySelector('.zoom').hidden = false;
        renderPin();
        grid();
        updateFix();
      };
      appleMap.addEventListener('region-change-end', () => {
        markReady();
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
      const mapEl = $('map'),
        pointers = new Set();
      let down = null,
        lastTap = null,
        zoomGuardTimer = null;
      const restoreZoom = () => {
        clearTimeout(zoomGuardTimer);
        zoomGuardTimer = null;
        if (appleMap) appleMap.isZoomEnabled = true;
      };
      mapEl.addEventListener(
        'pointerdown',
        (e) => {
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          if (e.target.closest?.('a, button, [role="button"]')) return;
          pointers.add(e.pointerId);
          if (pointers.size > 1) {
            restoreZoom();
            if (down) down.multi = true;
            return;
          }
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
        pointers.delete(e.pointerId);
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
          if (!cur || cur.id !== e.pointerId || cur.moved || cur.multi || receiving) return;
          if (e.target.closest?.('a, button, [role="button"]')) return;
          lastTap = { cx: e.clientX, cy: e.clientY, t: performance.now() };
          if ($('results').children.length) {
            clearResults();
            $('q').blur();
            return;
          }
          const c = appleMap.convertPointOnPageToCoordinate(new DOMPoint(e.pageX, e.pageY));
          if (!c || !Number.isFinite(c.latitude) || !Number.isFinite(c.longitude)) return;
          const s = four.encode(c.latitude, c.longitude);
          if (!s) return;
          if (!selected || s.plus !== selected.plus || $('card').hidden) pick(s, '', false);
          if (appleZoom() < 17.8) focusSpot(19);
        },
        { signal: appleTapAC.signal },
      );
      dark.onchange = () => colorLayers();
      phone.onchange = () => requestAnimationFrame(() => focusSpot(appleZoom()));
    } catch {
      fallback();
    }
  };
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
  satellite = !satellite;
  $('sat').setAttribute('aria-pressed', satellite);
  colorLayers();
};
$('locate').onclick = () => {
  hide();
  if (!navigator.geolocation) return toast('Location is unavailable. Paste coordinates instead.');
  const pendingVisit = visit;
  $('locate').disabled = true;
  $('locate').classList.add('busy');
  const done = () => {
    $('locate').disabled = false;
    $('locate').classList.remove('busy');
  };
  navigator.geolocation.getCurrentPosition(
    ({ coords: c }) => {
      done();
      if (pendingVisit !== visit || receiving) return;
      pick(four.encode(c.latitude, c.longitude), 'Current location', true, c.accuracy);
    },
    () => {
      done();
      if (pendingVisit !== visit || receiving) return;
      toast('Couldn’t find you. Allow location access or paste coordinates.');
    },
    { timeout: 13000, maximumAge: 0, enableHighAccuracy: true },
  );
};
$('coords').onclick = () => copy(coords(selected), 'Coordinates copied');
$('olc').onclick = () => copy(selected.plus, 'Plus Code copied');
$('words').onclick = () => copy(selected.words, 'Four words copied');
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
function move() {
  $('guidance').textContent =
    'Paste the coordinates or a link to a specific map pin. You can also select the spot on the map.';
  $('moveInput').value = '';
  $('moveError').hidden = true;
  modal('move');
}
$('moveBtn').onclick = () => move();
$('byHand').onclick = () => {
  hide();
  toast('Tap your spot, check the pin, then choose Save card.');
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
  toast('Check the pin, then choose Save card.');
};
const verifiedSlugRe =
  /^(?:v2g?\/)?([a-z]+(?:\.[a-z]+){3})\/([23456789CFGHJMPQRVWX]{8}\+[23456789CFGHJMPQRVWX]{3})$/i;
function parseVerifiedLink(t) {
  if (/^v[0-9]+g?\//i.test(t)) return four.checked(t);
  const m = t.match(/^([a-z]+(?:\.[a-z]+){3})\/([23456789CFGHJMPQRVWX]{8}\+[23456789CFGHJMPQRVWX]{3})$/i);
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
    if (navigator.onLine === false || raw.length < 2) return;
    const provider = mapProvider === 'apple' ? 'apple' : 'photon';
    suggestTimer = setTimeout(
      () => {
        suggestTimer = null;
        if (q.value.trim() !== raw) return;
        if (provider === 'apple' && typeof mapkit !== 'undefined') suggestApple(raw);
        else findPhoton(raw, { quiet: true });
      },
      provider === 'apple' ? 160 : 250,
    );
    return;
  }
  find(raw);
}
function suggestApple(text) {
  const seq = ++searchSeq;
  const req = (call = {
    abort() {
      searchSeq++;
    },
  });
  try {
    const searcher = new mapkit.Search({
      region: appleMap?.region,
      language: 'en',
    });
    searcher.autocomplete(text, (err, data) => {
      if (seq !== searchSeq || q.value.trim() !== text) return;
      if (call === req) call = null;
      if (err || !data) return findPhoton(text, { quiet: true });
      list.replaceChildren();
      choices = [];
      cur = 0;
      const seen = new Set();
      for (const item of (data.results || []).slice(0, 6)) {
        const lines = (item.displayLines || []).filter(Boolean),
          name = lines[0] || text,
          detail = lines.slice(1).join(', '),
          label = [name, detail].filter(Boolean).join(', ');
        if (!name || seen.has(label)) continue;
        seen.add(label);
        option(name, detail, () => resolveCompletion(item, label));
      }
      if (choices.length) choices[0].classList.add('active');
    });
  } catch {
    if (call === req) call = null;
    findPhoton(text, { quiet: true });
  }
}
function resolveCompletion(item, label) {
  if (item.coordinate) {
    const s = four.encode(item.coordinate.latitude, item.coordinate.longitude);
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
    const searcher = new mapkit.Search({
      region: appleMap?.region,
      language: 'en',
    });
    searcher.search(item, (err, data) => {
      if (seq !== searchSeq) return;
      if (call === req) call = null;
      const placeHit = (data?.places || []).find((p) => p.coordinate);
      if (err || !placeHit) return find(label);
      const s = four.encode(placeHit.coordinate.latitude, placeHit.coordinate.longitude);
      if (!s) return find(label);
      q.value = '';
      q.blur();
      pick(s, label);
    });
  } catch {
    if (call === req) call = null;
    find(label);
  }
}
async function findPhoton(text, { quiet = false } = {}) {
  if (!quiet) q.value = text;
  clearResults();
  const req = (call = new AbortController());
  if (!quiet) notice('Searching places…');
  try {
    const r = await fetch(
      'https://photon.komoot.io/api/?lang=en&limit=6&q=' + encodeURIComponent(text),
      { signal: req.signal },
    );
    if (!r.ok) throw Error();
    const items = (await r.json()).features;
    if (req.signal.aborted || (quiet && q.value.trim() !== text)) return;
    list.replaceChildren();
    choices = [];
    cur = 0;
    let seen = new Set();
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
    const searcher = new mapkit.Search({
      region: appleMap?.region,
      language: 'en',
    });
    searcher.search(text, (err, data) => {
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
            : [...new Set([p.locality, p.administrativeArea, p.country].filter((x) => x && x !== name))].join(
                ', ',
              );
        const label = [name, detail].filter(Boolean).join(', ');
        if (seen.has(label)) continue;
        seen.add(label);
        option(name, detail || s.plus, () => pick(s, label));
      }
      if (!choices.length) notice('No places found. Try adding the city or country.');
      else choices[0].classList.add('active');
    });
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
  finder(false);
  hide();
  const raw = decoded(location.hash.slice(1)).trim();
  const s = location.hash ? fromCode(raw) : start;
  if (s && verifiedSlugRe.test(raw)) {
    pick(s, '', false);
    previewReceiver();
    return;
  }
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
// Sharing and printable cards
function navURLs(s) {
  const [lat, lng] = coords(s).split(', '),
    ll = lat + ',' + lng;
  return [
    ['Apple Maps', 'https://maps.apple.com/?ll=' + ll + '&q=' + ll],
    ['Google Maps', 'https://www.google.com/maps/search/?api=1&query=' + ll],
    [
      'OpenStreetMap',
      `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=19/${lat}/${lng}`,
    ],
  ];
}
$('goBtn').onclick = () => {
  $('maps').replaceChildren();
  for (const [name, url] of navURLs(selected)) {
    const a = document.createElement('a');
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.href = url;
    a.className = 'button option';
    a.innerHTML = icon('pin') + name + icon('out');
    $('maps').append(a);
  }
  modal('directions');
};
let entrance = null,
  change = 0;
function resetPhoto() {
  change++;
  entrance?.close();
  entrance = null;
  $('picture').value = '';
  $('photoBtn').querySelector('span').textContent = 'Add an entrance photo';
}
function fullLink(s) {
  return 'https://mapfold.org/' + '#' + s.words + '/' + s.plus;
}
function message() {
  return [
    custom || place,
    $('note').value.trim(),
    selected.words,
    shareable ? fullLink(selected) : '',
    navURLs(selected)[1][1],
    coords(selected),
  ]
    .filter((x) => x !== '')
    .join('\n');
}
function renderCard() {
  if (!selected || $('card').hidden) return;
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
  const title = custom || place,
    detail = $('note').value.trim();
  ctx.fillStyle = blue;
  ctx.save();
  ctx.translate(60, 58);
  ctx.scale(2.25, 2.25);
  ctx.strokeStyle = blue;
  ctx.lineWidth = 1.8;
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const line of $('brand').querySelectorAll('path'))
    ctx.stroke(new Path2D(line.getAttribute('d')));
  ctx.beginPath();
  ctx.arc(15.3, 10.3, 2.5, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();
  label('WhatFour', 130, 100, 40, 500);
  label(version(selected), 354, 99, 24, 400, grey);
  ctx.textAlign = 'right';
  label(title, 1376, 101, 40, 500, ink, 985);
  ctx.textAlign = 'left';
  const p = selected.words.split('.'),
    lines = [p[0] + '.' + p[1] + '.', p[2] + '.' + p[3]];
  const sz = Math.min(...lines.map((l) => font(l, 104, 500, 830)));
  lines.forEach((l, i) => {
    let x = 64;
    const y = (detail ? 338 : 377) + (i - 0.5) * sz * 1.14;
    for (const bit of l.split(/(\.)/).filter(Boolean)) {
      label(bit, x, y, sz, 500, bit === '.' ? blue : ink);
      x += ctx.measureText(bit).width;
    }
  });
  if (detail) label(detail, 65, 530, 36, 400, grey, 857);
  const qwidth = 396;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage($('code'), 1396 - qwidth, 332 - qwidth / 2, qwidth, qwidth);
  const qcenter = 1396 - qwidth / 2;
  ctx.textAlign = 'center';
  label('Scan for coordinates', qcenter, 595, 27, 400, grey);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#dededb';
  ctx.fillRect(64, 635, 1312, 2);
  label('GPS coordinates', 64, 704, 29, 400, grey);
  label('Plus Code', 957, 704, 29, 400, grey);
  label(coords(selected), 64, 769, 48, 400, ink, 816, 'JetBrains');
  label(selected.plus, 957, 769, 48, 400, ink, 417, 'JetBrains');
  $('png').src = c.toDataURL('image/png');
}
function showTab(id) {
  for (const b of $('sendtabs').children) {
    const yes = b.dataset.view === id;
    $(b.dataset.view).hidden = !yes;
    b.setAttribute('aria-pressed', yes);
  }
  if (id === 'cardtab') {
    renderCard();
    document.fonts.ready.then(renderCard);
  }
  if (id === 'qrtab') $('largeQR').src = $('code').toDataURL('image/png');
  if (id === 'linktab') $('draft').textContent = message();
  $('send').scrollTop = 0;
}
for (const b of $('sendtabs').children) b.onclick = () => showTab(b.dataset.view);
function send(view) {
  if (!selected || $('card').hidden) return toast('Choose a spot first.');
  $('native').hidden = !navigator.share;
  $('titleInput').value = custom || place;
  showTab(view);
  modal('send');
}
$('shareBtn').onclick = () => send('linktab');
$('saveBtn').onclick = $('editTitle').onclick = () => send('cardtab');
$('qr').onclick = () => send('qrtab');
$('brand').onclick = () => $('aboutBtn').click();
$('import').onclick = () => move();
$('native').onclick = async () => {
  try {
    await navigator.share({ title: custom || place, text: message() });
    hide();
  } catch (e) {
    if (e.name !== 'AbortError') $('copyAll').focus();
  }
};
$('copyLink').onclick = () => copy(fullLink(selected), 'Link copied');
$('copyAll').onclick = () => copy(message(), 'Message copied');
$('copyGeo').onclick = () => copy(geo(selected), 'Coordinates copied');
$('filePin').onclick = () => {
  const data = portablePin(selected.lat, selected.lng, custom || place, $('note').value.trim());
  saveText(JSON.stringify(data, null, 2) + '\n', 'pin.geojson', 'application/geo+json');
};
$('email').onclick = () => {
  location.href =
    'mailto:?subject=' +
    encodeURIComponent(custom || place) +
    '&body=' +
    encodeURIComponent(message());
};
$('meta').onclick = () => {
  const el = $('technical');
  el.hidden = !el.hidden;
  $('meta').setAttribute('aria-expanded', !el.hidden);
  $('detailsBtn').firstChild.textContent = el.hidden ? 'Details ' : 'Hide ';
  if (phone.matches) requestAnimationFrame(() => focusSpot(map?.getZoom()));
};
$('titleInput').oninput = () => {
  custom = $('titleInput').value.trim();
  $('name').textContent = custom || place;
  renderCard();
};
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
    $('photoBtn').querySelector('span').textContent = 'Remove entrance photo';
    renderCard();
  } catch {
    $('photoBtn').querySelector('span').textContent = 'Try a JPEG, PNG or WebP under 25 MB';
  }
};
$('saveQR').onclick = () => download($('largeQR').src, 'pin-' + selected.words + '.png');
$('download').onclick = () => download($('png').src, 'whatfour-' + selected.words + '.png');
$('print').onclick = () => window.print();
addEventListener('beforeprint', () => {
  if ($('send').open) renderCard();
});
$('printCard').onclick = () => send('cardtab');
$('aboutBtn').onclick = () => {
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
      pick(alternative, place, false, null, { switchingAlias: true });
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
// Fixed destination for recipients
let receiving = false,
  me = null,
  lastFix = null,
  visit = 0;
const receiverMode = () => $('entrance').getAttribute('aria-pressed') === 'true';
function doorOffset() {
  if (innerHeight <= 520 && innerWidth >= 590) return [Math.round($('dock').offsetWidth / 2), 0];
  return [0, -Math.round(($('dock').offsetHeight - 58) / 2)];
}
function fitDoor() {
  if (!receiving) return;
  const w = $('doorWords');
  w.style.fontSize = '';
  const width = Math.max(...Array.from(w.children, (c) => c.offsetWidth));
  if (width > w.clientWidth)
    w.style.fontSize =
      Math.floor((parseFloat(getComputedStyle(w).fontSize) * w.clientWidth) / width) + 'px';
  document.documentElement.style.setProperty('--sheet', $('doorSheet').offsetHeight + 'px');
}
new ResizeObserver(fitDoor).observe($('doorSheet'));
document.fonts.ready.then(fitDoor);
const pinZoom = () => (receiverMode() ? 19.6 : 16.6);
function setZoom(close) {
  $('street').setAttribute('aria-pressed', !close);
  $('entrance').setAttribute('aria-pressed', close);
  if (map && receiving) focusSpot(pinZoom());
}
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
                strokeColor: satellite || dark.matches ? '#ddd' : '#494942',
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
      'line-color': dark.matches ? '#ddd' : '#494942',
      'line-opacity': 0.6,
      'line-dasharray': [1.3, 2.5],
      'line-width': 1.6,
    },
  });
  updateFix();
}
function finder(recenter = true) {
  if (!receiving) return;
  receiving = false;
  visit++;
  document.body.classList.remove('receiving');
  $('receiver').hidden = true;
  if (mapProvider === 'apple' && appleMap && appleMe) {
    appleMap.removeAnnotation(appleMe);
    appleMe = null;
  }
  me?.remove?.();
  me = lastFix = null;
  updateFix();
  fit();
  grid();
  if (recenter && map) focusSpot(18.8);
}
function updateViewOptions() {
  $('viewOptions').hidden =
    !ready || Math.abs(selected.lat) > 85.0511 || navigator.onLine === false;
}
function previewReceiver() {
  if (!selected || $('card').hidden) return toast('Choose a spot first.');
  const s = selected;
  clearResults();
  hide();
  receiving = true;
  visit++;
  document.body.classList.add('receiving');
  $('receiver').hidden = false;
  $('doorTitle').textContent = custom || place || 'Shared spot';
  $('doorNote').textContent = $('note').value.trim();
  $('doorNote').hidden = !$('doorNote').textContent;
  $('doorWords').innerHTML = $('words').innerHTML;
  $('doorWords').ariaLabel = 'Copy ' + s.words;
  $('doorGPS').querySelector('span').textContent = coords(s);
  $('doorPlus').querySelector('span').textContent = s.plus;
  $('doorQR').src = $('code').toDataURL('image/png');
  $('proximity').hidden = true;
  $('distance').disabled = false;
  $('distance').removeAttribute('data-located');
  updateViewOptions();
  fitDoor();
  grid();
  setZoom(false);
}
$('street').onclick = () => setZoom(false);
$('entrance').onclick = () => setZoom(true);
$('newSpot').onclick = () => finder();
$('receiveBtn').onclick = previewReceiver;
$('doorCopy').onclick = $('doorGPS').onclick = () => copy(coords(selected), 'Coordinates copied');
$('doorWords').onclick = () => copy(selected.words, 'Four words copied');
$('doorPlus').onclick = () => copy(selected.plus, 'Plus Code copied');
$('showQR').onclick = () => modal('routeQR');
$('downloadGPS').onclick = () => download($('doorQR').src, 'pin-' + selected.words + '.png');
$('doorGo').onclick = () => {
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
$('distance').onclick = () => {
  const id = visit,
    btn = $('distance');
  if (!navigator.geolocation || !map)
    return toast('Location unavailable. You can still open Directions.');
  btn.disabled = true;
  navigator.geolocation.getCurrentPosition(
    ({ coords: c }) => {
      if (id !== visit || !receiving) return;
      btn.disabled = false;
      if (Math.abs(c.latitude) > 85.0511) return toast('Your position is outside map coverage.');
      const point = [c.longitude, c.latitude],
        target = [selected.lng, selected.lat];
      const m = metersBetween(point, target);
      const text = (m >= 1000 ? (m / 1000).toFixed(1) + ' km' : Math.round(m) + ' m') + ' away';
      $('proximity').textContent = text;
      $('proximity').hidden = false;
      $('proximity').title = 'GPS accuracy ±' + Math.ceil(c.accuracy) + ' m';
      toast(text + ' · GPS ±' + Math.ceil(c.accuracy) + ' m');
      btn.dataset.located = '';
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
      if (m < 35) setZoom(true);
      else setZoom(false);
    },
    () => {
      if (id === visit) {
        btn.disabled = false;
        toast('Location unavailable. You can still open Directions.');
      }
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
  );
};
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && receiving && !document.querySelector('dialog[open]')) finder();
});
addEventListener('resize', () => {
  if (receiving && map) {
    fitDoor();
    map.resize();
    focusSpot(pinZoom());
  }
});

route(true);
startMap();
