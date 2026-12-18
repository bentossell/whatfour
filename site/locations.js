const metaButtons = [$('gpsCopy'), $('plusCopy')];
let pendingLabel = null,
  labelTimer;
function fitDetails() {
  const row = $('details');
  if (!row.clientWidth) return;
  row.style.removeProperty('--data-size');
  const size = parseFloat(getComputedStyle(row).getPropertyValue('--data-size'));
  let scale = 1;
  for (const b of metaButtons) {
    const css = getComputedStyle(b);
    const space =
      b.clientWidth -
      b.firstElementChild.offsetWidth -
      parseFloat(css.gap) -
      2 * parseFloat(css.paddingLeft);
    scale = Math.min(scale, (space - 1) / Math.max(1, b.lastElementChild.scrollWidth));
  }
  if (scale < 1) row.style.setProperty('--data-size', Math.floor(size * scale * 10) / 10 + 'px');
}
new ResizeObserver(fitDetails).observe($('details'));
document.fonts.ready.then(fitDetails);
metaButtons.forEach(
  (button, i) =>
    (button.onclick = () => {
      const s = selected;
      if (!s || panel.classList.contains('dragging')) return;
      copy(i ? s.plus : coords(s), () => {
        if (selected !== s) return;
        clearConfirm();
        button.classList.add('done');
        $('addressStatus').textContent = (i ? 'Plus Code' : 'Coordinates') + ' copied';
        confirmTimer = setTimeout(() => {
          clearConfirm();
          $('addressStatus').textContent = '';
        }, 1300);
      });
    }),
);
function showPlace(label) {
  const [first, area] = label.split(', ');
  if ($('placeLine').title === label) return;
  $('placeName').textContent = first;
  $('placeArea').textContent = area || '';
  $('placeLine').title = label;
}
const foldText = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
const landmarks = destinations.map(([name, city, lat, lng, zoom]) => {
  const label = name + ', ' + city;
  return {
    name,
    city,
    label,
    key: foldText(label),
    spot: four.encode(lat, lng),
    zoom,
  };
});
const landmarkByCode = new Map(landmarks.map((l) => [l.spot.plus, l]));
function matchLandmarks(raw) {
  const qNorm = foldText(raw);
  if (qNorm.length < 2) return [];
  const prefix = [],
    rest = [];
  for (const l of landmarks) {
    if (l.key.startsWith(qNorm)) prefix.push(l);
    else if (l.key.includes(qNorm)) rest.push(l);
  }
  return prefix.concat(rest).slice(0, 4);
}
const appleLabelCache = new Map(),
  appleLabelInflight = new Map();
let appleGeocoder = null;
const appleLabelKey = (s) => s.lat.toFixed(3) + ',' + s.lng.toFixed(3);
function updateDetails(s, name) {
  clearTimeout(labelTimer);
  pendingLabel = null;
  metaButtons.forEach((b, i) => {
    const v = i ? s.plus : coords(s);
    b.querySelector('.value').textContent = v;
    b.setAttribute('aria-label', b.title + ': ' + v);
  });
  fitDetails();
  const landmark = landmarkByCode.get(s.plus);
  if (landmark) return showPlace(landmark.label);
  if (s.plus === start.plus) return showPlace('Tower Bridge, London');
  if (name && name !== 'Selected spot') return showPlace(name);
  if (mapProvider === 'apple') {
    const cached = appleLabelCache.get(appleLabelKey(s));
    if (cached) return showPlace(cached);
  }
  showPlace('Dropped pin');
  pendingLabel = s;
  if (ready && mapProvider === 'apple') labelFromApple();
  if (ready && mapProvider === 'maplibre' && map.areTilesLoaded()) labelFromTiles();
}
// Draw without replacement. Avoid an immediate repeat across rounds, too.
let deck = [];
function nextPlace(current) {
  if (!deck.length) deck = landmarks.slice();
  let i = Math.floor(Math.random() * deck.length);
  if (deck[i].spot.plus === current && deck.length > 1) i = (i + 1) % deck.length;
  return deck.splice(i, 1)[0];
}
$('shuffle').onclick = () => {
  const target = nextPlace(selected?.plus);
  q.value = '';
  q.blur();
  pick(target.spot, target.label, false);
  // Cut straight to the destination zoom so MapKit only fetches one tile zoom level.
  if (map) focusSpot(target.zoom, false);
  if (!motion.matches)
    $('shuffle').firstElementChild.animate(
      [
        { transform: 'translateX(-2px) scale(.88)', opacity: 0.5 },
        { transform: 'translateX(1px) scale(1.04)' },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 245, easing: 'ease-out' },
    );
};

// The label is context, never a source of coordinates or an export title. Only
// committed pins are looked up; an old response must not relabel a later pin.
function labelFromApple() {
  const s = pendingLabel;
  if (!s) return;
  const key = appleLabelKey(s);
  const cached = appleLabelCache.get(key);
  if (cached) {
    showPlace(cached);
    pendingLabel = null;
    return;
  }
  const apply = (label) => {
    if (label && selected === s && pendingLabel === s) {
      showPlace(label);
      pendingLabel = null;
    }
  };
  const inflight = appleLabelInflight.get(key);
  if (inflight) {
    inflight.then(apply);
    return;
  }
  labelTimer = setTimeout(() => {
    if (s !== selected || s !== pendingLabel || !navigator.onLine) return;
    const req = new Promise((resolve) => {
      try {
        const point = new mapkit.Coordinate(+s.lat.toFixed(3), +s.lng.toFixed(3));
        const geocoder = (appleGeocoder ||= new mapkit.Geocoder({ language: 'en' }));
        geocoder.reverseLookup(point, (err, data) => {
          const hit = !err && data?.results?.[0];
          if (!hit) return resolve('');
          // Do not infer a building or house number from a rounded coordinate.
          const local = hit.thoroughfare || hit.subLocality || hit.locality;
          const area = [hit.locality, hit.administrativeArea, hit.country].find(
            (v) => v && v !== local,
          );
          const label = [local, area].filter(Boolean).join(', ');
          if (label) {
            if (appleLabelCache.size >= 400)
              appleLabelCache.delete(appleLabelCache.keys().next().value);
            appleLabelCache.set(key, label);
          }
          resolve(label);
        });
      } catch {
        resolve('');
      }
    });
    appleLabelInflight.set(key, req);
    req.then((label) => {
      appleLabelInflight.delete(key);
      apply(label);
    });
  }, 180);
}

// OpenFreeMap: use names already present in the visible vector tiles. No
// separate location request, including when the map is running without Apple.
function labelFromTiles() {
  const s = pendingLabel;
  if (!s || selected !== s || !map.getSource('openmaptiles')) return;
  const pos = map.project([s.lng, s.lat]);
  if (pos.x < 0 || pos.y < 0 || pos.x > innerWidth || pos.y > innerHeight) return;
  const scale = Math.cos((s.lat * Math.PI) / 180) * 111320;
  const xy = ([lng, lat]) => [(lng - s.lng) * scale, (lat - s.lat) * 111320];
  let nearest = 90,
    label = '',
    town = '',
    townDistance = 4000;
  // A road label can be drawn a long way from the closest point on the road.
  function offerLine(name, points) {
    if (!points.length) return;
    let [x, y] = xy(points[0]);
    for (let i = 1; i < points.length; i++) {
      const [a, b] = xy(points[i]),
        dx = a - x,
        dy = b - y;
      const t = Math.min(1, Math.max(0, -(x * dx + y * dy) / (dx * dx + dy * dy || 1)));
      const distance = Math.hypot(x + t * dx, y + t * dy);
      if (distance < nearest) {
        label = name;
        nearest = distance;
      }
      x = a;
      y = b;
    }
  }
  for (const sourceLayer of ['transportation_name', 'water_name', 'place']) {
    for (const f of map.querySourceFeatures('openmaptiles', { sourceLayer })) {
      const name = f.properties['name:en'] || f.properties.name;
      if (!name || f.properties.class === 'ferry') continue;
      const g = f.geometry;
      if (g.type === 'LineString') offerLine(name, g.coordinates);
      else if (g.type === 'MultiLineString')
        for (const line of g.coordinates) offerLine(name, line);
      else if (g.type === 'Point') {
        const d = Math.hypot(...xy(g.coordinates));
        if (sourceLayer === 'place') {
          if (d < townDistance) {
            townDistance = d;
            town = name;
          }
        } else if (d < nearest) {
          nearest = d;
          label = name;
        }
      }
    }
  }
  if (label || town) {
    showPlace([...new Set([label, town].filter(Boolean))].join(', '));
    pendingLabel = null;
  }
}
