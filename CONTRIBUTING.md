# Contributing

Please use synthetic data or public landmarks. A photograph, exact address, QR, link fragment or test log can expose someone's home. Never include credentials, private addresses or private messages.

Use a small pull request for compatible changes and include regression tests. For a new format or an incompatible proposal, use the checklist in [GOVERNANCE.md](GOVERNANCE.md). Describe any third-party materials and the terms that permit redistribution. By submitting a contribution for inclusion, you confirm you have authority to contribute it under the terms for that material in RIGHTS.md, including CC0 where applicable. Do not change an existing mapping.

`node tests/conformance.cjs`, `python3 -B tests/crosscheck.py`, `(cd pins && python3 -B test.py)` and `node build.cjs --offline` run without installing packages. For web changes also run `npm ci --ignore-scripts`, `npm run build`, `npm run test:offline` and `npm run test:browser` (requires Chrome; only the last suite needs online maps). Keep old address meanings intact even if the vocabulary could be improved.

To self-host, set `WHATFOUR_ORIGIN` to your origin (e.g. `https://example.org`, no trailing slash) when running `npm run build` and serve `dist/`. Never change the address tables to match a different host.
