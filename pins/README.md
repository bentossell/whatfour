# Portable pin

A location can outlive the app that made it. This small profile combines two existing standards. A receiver needs neither WhatFour nor an account, language, hostname, word list, population index or proprietary decoder. No new global namespace or registration is required.

1. Use a single WGS84 point. On paper show explicit **latitude, longitude**, in that order. A point identifies a place, not a guarantee of GPS accuracy or a route. Keep entrances off hazardous terrain; verify the pin before giving directions.
2. Use `geo:latitude,longitude` as the QR's UTF-8 payload, without whitespace, name, URL or tracking parameters. Both values are signed decimal degrees (negative for west/south), seven fractional places; round after multiplying by 10⁷ to nearest integer, ties toward positive infinity, with positive zero. Latitude ∈ [−90,90], longitude ∈ [−180,180]. Bare coordinates stay legible even if a camera doesn't understand geo URIs. See [RFC 5870](https://www.rfc-editor.org/rfc/rfc5870).
3. For files use a single [GeoJSON](https://www.rfc-editor.org/rfc/rfc7946) Feature, `application/geo+json`. A 2D Point carries the same rounded numbers in the **opposite** order, `[longitude, latitude]`. The `properties.geo` string must agree with the point at the profile precision. Optional `name` and `note` are untrusted Unicode text. A reader ignores unknown properties, never executes text, and rejects a mismatched QR string. Do not use names or hints for automated routing.
4. An optional Plus Code or versioned mnemonic may be printed, never required. Don't encode the mnemonic as the only backup. Don't include a photo or its metadata in the machine-readable payload. Share an entrance photo separately or render it on the printable card with the owner's permission. Everyone with the file can locate the place, even without network access.

```json
{"type":"Feature","geometry":{"type":"Point","coordinates":[-0.0753906,51.5054875]},"properties":{"name":"Tower Bridge","note":"","geo":"geo:51.5054875,-0.0753906"}}
```

```js
const {portablePin,readPin} = require('./pin.js');
const pin = portablePin(51.5054875, -0.0753906, 'Tower Bridge');
console.log(readPin(pin).properties.geo);
```

```python
from pin import portable_pin, read_pin
print(read_pin(portable_pin(51.5054875, -0.0753906))['properties']['geo'])
```

Both implementations run locally. The code is Apache-2.0; the original profile and example fixture are CC0-1.0. No endorsement by standards bodies.
