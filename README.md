# WhatFour

Share any spot on Earth in four words. Each card also carries GPS coordinates and a QR code that works without the site.

[Map](https://whatfour.org) · [Offline converter](https://whatfour.org/offline) · [Specification](SPEC.md) · [Preservation](docs/preservation.md)

```js
const whatfour = require('./index.cjs');
const pin = whatfour.encode(51.505476, -0.075405);
console.log(pin.words);                   // salty.blackbird.flings.chocolates
console.log(whatfour.decode(pin.words).plus); // 9C3XGW4F+5RX
```

With Node 20+, `node build.cjs --offline` tests the address formats and builds `dist/offline.html` without installing anything. For the full site, run `npm ci --ignore-scripts && npm run build`.

WhatFour is free and non-commercial. Commercial implementations are welcome. [Licences](RIGHTS.md): Apache-2.0 for code, CC0 for original specification and vocabulary contributions, CC BY 4.0 for geographic indexes.
