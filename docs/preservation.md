# Preserve a release without WhatFour

A saved card contains a raw `geo:` point. To recover words as well, keep the source archive, standalone `offline.html`, licence texts, notices, checksum manifest and signature from a [numbered release](https://github.com/bentossell/whatfour/releases). Do not rely on `main` or a redirect. Never overwrite a numbered release; fixes get a new software tag. Address versions and software releases are separate.

## Verify and restore

1. Verify the release public key fingerprint against another trusted copy, not only the files beside the signature. The release-specific key is in `release-signers` in the source and in the website's downloadable preservation JSON. This is a project release key, not a personal identity certificate. Each new key must be announced with its fingerprint. A signature alone does not establish project identity if all your copies came from one untrusted host.
2. Put the downloaded files together and run `ssh-keygen -Y verify -f release-signers -I whatfour-release -n whatfour -s SHA256SUMS.sig < SHA256SUMS` with OpenSSH 8.2+; then `shasum -a 256 -c SHA256SUMS` (Linux: `sha256sum -c SHA256SUMS`). Keep the manifest and the trusted key with the archive.
3. Disconnect from the network. Open `offline.html` in a recent browser. Enter `salty.blackbird.flings.chocolates`, `bubbly.beavers.push.buttercups` and `silver.river.paper.boat` separately. Each must show `9C3XGW4F+5RX`. Check that a mismatching link is rejected.
4. Extract the verified source to a fresh folder. With Node 20+ run `node tests/conformance.cjs` and `node build.cjs --offline`. Compare `dist/offline.html` with the downloaded converter byte for byte. With Python 3.9+ run `python3 -B tests/crosscheck.py` and `(cd pins && python3 -B test.py)`. No npm install, Python packages, GIS data or remote server required. The Python reader can also run without Node.
5. If only the website remains, use About → Specification, code & word lists to save the preservation JSON. It contains the resolver, tests and data, not the entire website. A trusted copy of `node scripts/restore.cjs downloaded.json new-directory` alongside the matching trusted `archive-files.json` will verify the hashes and write to a new directory. For manual recovery, write each allowlisted `files` entry verbatim as UTF-8 without a BOM, preserving subdirectories. Check each SHA-256 against `sha256`. Never execute untrusted files. This JSON is not a substitute for a signed full release.

## Custodian checklist

Keep at least two geographically and administratively separate copies under independent control. Annually restore in a clean environment with the domain blocked, publish the release identifier, hashes, date and outcome, and hand off copies to a successor before leaving. Report discrepancies publicly without sharing personal pins. Copies on two hosts with a common operator are mirrors, not independent custody. Volunteers can open an issue to record a commitment and a recovery test. No volunteer is named without consent.

## Release public key fingerprints

- Software 1.0.0: `SHA256:sn6bx9izDu+DvHAWHzF/Ej7RNrwqNEGEK23xeLR1W5A` (Ed25519, one-release key). This authenticates the bytes relative to that key, not a personal identity.
