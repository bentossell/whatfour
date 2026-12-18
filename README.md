# WhatFour

Four words for any spot on Earth. Open specification, offline codecs, no accounts, no API keys.

[whatfour.org](https://whatfour.org) · [Offline converter](https://whatfour.org/offline) · [Specification](SPEC.md) · [Preservation](docs/preservation.md)

![WhatFour cycling through landmark locations on the map](docs/demo.gif)

WhatFour maps each cell in the precision-11 [Plus Code](https://github.com/google/open-location-code) grid (about 2.8 m tall and up to 3.5 m wide) to four English words. Populated areas covering roughly 91% of the world's population get a fixed-order scene (`v2`), and every cell on Earth has a global address (`v2g`).

Conversion runs locally from frozen word lists in `data/`. There is no central lookup API or account system. Each location card also includes GPS coordinates and a `geo:` QR code so a saved card still works even if WhatFour disappears.

WhatFour.org is free and non-commercial. Anyone can build compatible tools, commercial or non-commercial, from the specification without asking permission or calling our servers.

## Use the codec

Zero runtime dependencies in Node.js (20+) or Python (3.9+).

```js
const whatfour = require('./index.cjs');

const pin = whatfour.encode(51.505476, -0.075405);
console.log(pin.words);                        // salty.blackbird.flings.chocolates
console.log(whatfour.decode(pin.words).plus);  // 9C3XGW4F+5RX
```

```sh
python3 whatfour.py salty.blackbird.flings.chocolates
```

## Build and self-host

Build the standalone offline converter and run the codec tests without installing npm packages:

```sh
node build.cjs --offline
```

Build the full web app into `dist/`:

```sh
npm ci --ignore-scripts
npm run build
```

The site works out of the box with OpenFreeMap and Photon. Set `MAPKIT_TOKEN` at build time if you want Apple MapKit JS maps, satellite imagery, and search (or `MAPKIT_TOKENS` for multiple domains). To host on your own domain, set `WHATFOUR_ORIGIN` (or `WHATFOUR_PERMALINK_ORIGIN` for shared links only) before building.

## Tests

```sh
npm test                                    # JS codec conformance
python3 -B tests/crosscheck.py              # JS and Python cross-check
(cd pins && python3 -B test.py)             # Pin format checks
npm run test:offline                        # Preservation restore, safety, Plus Code checks
npm run test:browser                        # Full Playwright checks (requires Chrome)
```

## Safety and licences

Check the pin on the map before travelling. A misheard word can point somewhere else, so share the full link or card when you can, and do not use WhatFour for emergencies.

- Code, tests, and UI: [Apache-2.0](LICENSE)
- Original specification and vocabulary contributions: [CC0 1.0](licenses/CC0-1.0.txt)
- Population tile index (`data/tiles-v2.gamma64`): [CC BY 4.0](licenses/CC-BY-4.0.txt)

See [RIGHTS.md](RIGHTS.md) for third-party notices and [GOVERNANCE.md](GOVERNANCE.md) for how format changes work.
