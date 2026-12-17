# WhatFour · English address specification

One cell can have two addresses: a paired English scene (`v2`) where covered, and a paired global four-word address (`v2g`) everywhere on Earth. Encode with `v2` where available, otherwise `v2g`. Decode a supplied address exactly as given. Versions, grid boundaries and ordered tables in `data/` are fixed. Software releases are numbered separately.

The [reference implementation](index.cjs) and [test vectors](tests/vectors.json) define existing behaviour. If this text disagrees, preserve the historical pin and report the discrepancy. See [governance](GOVERNANCE.md) and [component licences](RIGHTS.md).

## Grid

Use WGS84 latitude,longitude, in that order. Round inputs to integer nanodegrees (ties to +∞). Add 90° and 180° respectively. Divide by 25,000 and 31,250 respectively and round down. At the north pole clamp row to 7,199,999. +180° wraps to −180°. The grid has M = 7,200,000 rows and N = 11,520,000 columns (82,944,000,000,000 cells). Neither format forms a single scalar integer for a cell; both operate on 2-tuples `(s, t)`. Decode to the cell centre. Save the centre to at least seven decimal places. These are cell identifiers, not survey points.

A Plus Code for this cell has five interleaved pairs (row div 5, column div 4, most significant first, in base 20) and a final character (row mod 5) × 4 + (column mod 4). Alphabet 23456789CFGHJMPQRVWX; insert + after the first 8 symbols. Short codes without the geographic prefix are not accepted.

## Interchange and error handling

Write lowercase ASCII words separated by single full stops. A manual input may ignore outer whitespace, case and runs of periods or whitespace as separators. Never guess a correction. Reject malformed and unassigned words. Only the two frozen English profiles (`v2` and `v2g`) are defined. Treat all human text as untrusted. A share fragment is `#v2/words/code` or `#v2g/words/code` with the full precision-11 Plus Code, including its literal plus sign. It is independent of the hostname. Emit lowercase versions and words and an uppercase code. Readers accept ASCII case variations. `index.cjs` and `whatfour.py` accept the fragment with or without the initial `#`. Do not interpret plus as a space. Decode the words, require exact version agreement, recompute the full code, and reject mismatches and unknown versions. Do not silently replace the supplied version with a preferred alias. A consistent link is not proof of sender identity, entrance or GPS accuracy. A bare phrase is unverified: show the resolved place and request confirmation before navigation. A misheard word in any format, or a multi-word reordering in `v2g`, can lead elsewhere.

A card should print the centre as latitude, longitude, with at least seven decimal places, and show the full Plus Code. Its QR payload is the UTF-8 text `geo:latitude,longitude` (RFC 5870), signed decimal degrees, no web link, label or tracking token. A GeoJSON Point uses the reverse order `[longitude,latitude]` (RFC 7946). An independently supplied GPS-only point need not be snapped to the word grid. Keep explanatory notes and entrance photos separate from the identifier. A map service, camera or routing app may not support every format. Never rely on a mnemonic for emergencies.

## v2g · paired global addresses

Every cell `(row, col)` in `[0, 7200000) × [0, 11520000)` has a unique `v2g` address drawn from the frozen 3,600-word list `data/english-global.txt` (lowercase ASCII, one word per line, LF including the final line, SHA-256 `49f8cfc50e9912c27e8ef43ed609cd1e14f0b63002877bd46cc118ae141ad6f9`). No scalar integer for the cell is formed.

Split `row` by 100 and `col` by 89:

```
rq, rr = divmod(row, 100)
cq, cr = divmod(col, 89)
s = cq * 100 + rr     // 0 <= s < S = 12,943,900
t = rq * 89 + cr      // 0 <= t < T = 6,408,000
```

Apply five reversible 2D nonlinear shears on `(s, t)` using the unsigned 32-bit mixing function `mix(u, r)` (where `XOR` is bitwise exclusive-or, `>>` is unsigned right shift, `u32` is reduction modulo 2^32, and `mod` gives a nonnegative remainder):

```
x = u32(u XOR u32(r * 0x9e3779b1))
x = u32((x XOR (x >> 16)) * 0x7feb352d)
x = u32((x XOR (x >> 15)) * 0x846ca68b)
mix(u, r) = u32(x XOR (x >> 16))

t = (t + mix(s, 1)) mod T
s = (s + mix(t, 2)) mod S
t = (t + mix(s, 3)) mod T
s = (s + mix(t, 4)) mod S
t = (t + mix(s, 5)) mod T
```

This is public reversible dispersal, not encryption. Map `s` to an ordered pair of distinct word indices `(a, b)` in `[0, 3600)`: `a = s div 3599`, `br = s mod 3599`, `b = br + 1` if `br >= a` else `br`. Map `t` to an unordered distinct pair `u < v` in `[0, 3598)` by colexicographic rank `t = v*(v-1)/2 + u`. Skip `lo = min(a, b)` and `hi = max(a, b)` (increment if `>= lo`, then increment if `>= hi`) to obtain `c < d` in `[0, 3600) \ {a, b}`. Count inversions in `(a, b, c, d)`; if odd, swap `c` and `d` so `(a, b, c, d)` always has even permutation parity. Join the four words with dots.

To decode, validate four distinct known words and require even permutation parity (any single swap of two words flips parity and is rejected). Recover `s = a*3599 + (b - 1 if b > a else b)` and reject `s >= S`. Unskip `min(c, d)` and `max(c, d)` past `{lo, hi}` to recover `u < v`, compute `t = v*(v-1)/2 + u`, and reject `t >= T`. Subtract the five shears in reverse (`r = 5` down to `1`) with nonnegative residues. Recover `cq, rr = divmod(s, 100)` and `rq, cr = divmod(t, 89)`, then `row = rq*100 + rr`, `col = cq*89 + cr`. Reject `row >= 7200000` or `col >= 11520000`.

Single-letter insertion, deletion, substitution and adjacent letter transposition in a word cannot produce another dictionary entry. Swapping any two words changes parity and is rejected. Replacing a whole word, reordering more than two words, homophones or multiple errors may still yield a valid but incorrect location. Check the place yourself.

Source material: ENABLE1 public-domain word list; candidate ranking informed by Brysbaert, Warriner & Kuperman (2014), Concreteness ratings for 40 thousand generally known English word lemmas, doi:10.3758/s13428-013-0403-5; word frequency from Peter Norvig’s Natural Language Corpus Data (Google Web 1T); pronunciation screening with CMUdict; additional manual exclusions. Plus Code interoperability tested with Google's open-location-code package.

Reference vector: 51.505476, -0.075405 → `playpen.paperboy.valet.hedgehog` → `9C3XGW4F+5RX`.

## v2 · paired English scenes

This profile adds a fixed-order scene for 586,666,818,285 cells, retaining the same precision. The frozen UTF-8 tables including final LF have SHA-256:

```
grammar-v2.json   b4bab65f4015a5f51bbde33b9a306632825bc6b1510eec278564616138b3df6b
tiles-v2.gamma64  e3337e4ae5fe2117c1342879a6dc0e319fc466364dcdae6a1926828af28ac9ec
```

Use WGS84 row and column as defined in Grid above. Reject nonfinite or out-of-bounds input. No scalar for the whole cell. A missing tile means no `v2` scene; use the global `v2g` address instead. A supplied address or versioned link must be decoded as given, never replaced with the preferred alias.

`grammar-v2.json` contains ordered, disjoint detail, singular character, predicate and target lists `(D, A, V, O)`. A caption is `D.A.V.O` with a verb in singular present, past or participle form, or a spatial relation. These are short cartoon captions, not necessarily complete sentences. All `D × A` pairs are allowed, including compound nouns and personified objects. No guarantee of physical possibility, taste, familiarity or memorability. The action label for `V` must occur in `pairs[target[O]]`. There is no language model or search at runtime.

Form a subject mask `k`: add 1 if `D` and `A` both occur in `detailsV0` / `actorsV0`, and 2 if `D` occurs in `detailsV1`. For each `k` form the ordered array of `D, A` pairs with that mask (outer loop `D`). Form the permitted `V, O` array (outer loop `V`), excluding `verbsV0` when `k & 1`, and excluding pairs where `V` is in `verbsV1` and `O` is in `objectsV1` when `k & 2`. These pane restriction sets are explicit in the JSON. Truncate each subject count down to a multiple of `H = 334`, each predicate count down to a multiple of `W = 267`. Stack the resulting rectangles in decreasing width, ties by ascending `k`. The `(mask, inclusive start, exclusive end, width)` values are `(0, 0, 575148, 696069)`, `(2, 575148, 778220, 664830)`, `(1, 778220, 876082, 636795)`, `(3, 876082, 932528, 613833)`. Because `D, A, V, O` are disjoint and `O` has zero overlap with `english-global.txt`, every non-identity permutation of a `v2` scene is invalid across both `v2` and `v2g`.

`tiles-v2.gamma64`: one standard Base64 string, followed by LF. Decode to 3,151,006 bytes. Read 25,208,044 bits most significant bit first, followed by four zero padding bits. A positive Elias gamma integer is a sequence of `k` zero bits, a one, then `k` bits representing the low bits of the number (`value = 2^k + low bits`). Read 21,600 rows south to north. For each read `gamma(run count + 1)`, then that many pairs `gamma(gap + 1)`, `gamma(length)`. There are 2,633,731 runs in total. Start `x = 0` on each row; advance by gap, include `length` consecutive `x` values, then continue at the first unused `x`. Exactly 6,600,000 tiles; no trailing data except the specified padding. Tile `(y, x)` begins at `R(y) = floor((1000y − 49)/3)`, `C(x) = floor((800x + 41)/3)`, stops **before** `R(y+1)`, `C(x+1)`. Inverse `y = floor((3r + 51)/1000)`, `x = floor((3c − 39)/800)`. Outside allocation is not covered. Do not change the edges to fit a different raster.

Partition the stack into horizontal lanes of height `H`. Each lane has `width / W` slots. Walk the tiles in file order, assigning each to the next non-full lane cyclically, starting at lane 0; append within that lane. For lane `i`, zero-based slot `j` in it, let `s = iH + r − R(y)`, `t = jW + c − C(x)`. No rank for an entire four-word location. Let `w(s)` be that lane's width; `h(t)` the sum of the heights of rectangles wider than `t`. Because widths decrease, every vertical and horizontal slice is a prefix starting at zero. Apply these shifts in order, using the updated other field each time:

```
t = (t+967s) mod w(s); s = (s+2137t) mod h(t); t = (t+397s) mod w(s)
s = (s+1019t) mod h(t); t = (t+811s) mod w(s)
```

Read subject `s` minus its rectangle start, predicate `t`. To decode, validate the four roles, mask, indexes, restrictions and truncation; recover `s, t`; subtract in reverse with nonnegative residues. Each shift leaves its modulus unchanged for its own inverse. Recover `i, j` and the remainders by divmod `H, W` respectively. Reject missing slots, padding in the final row/column of a tile and world overflows. Return centre `((r+0.5)/40000 − 90, (c+0.5)/32000 − 180)`. Tower Bridge test input `51.505476, −0.075405` gives pre-shift `(190616, 608466)`. The full reference link is `https://whatfour.org/#salty.blackbird.flings.chocolates/9C3XGW4F+5RX` (legacy `#v2/` and `#v2g/` prefixed links remain accepted).

The `v2` index adapts Schiavina, M.; Freire, S.; Carioli, A.; MacManus, K. (catalogue citation 2026), GHS-POP R2023A, GHS population grid multitemporal (1975–2030), European Commission, Joint Research Centre (JRC), https://doi.org/10.2905/2ff68a52-5b5b-4a22-8f40-c41da8332cfe (CC BY 4.0, https://creativecommons.org/licenses/by/4.0/). Changes: select the 6.6 million most populated eligible 2025 30-arcsecond pixels, snap boundaries to the precision-11 grid and encode runs. The two outer raster columns are excluded from selection, not measurement. This covers 91.17% by modelled population at pixel centres and 91.14% with uniform distribution within each pixel in angular coordinates. Not a measure of land area, buildings or user success. Never regenerate assignments from updated population data.

The 3,981 selected English words use 1,095 details, 852 characters, 732 predicates and 1,302 targets. Vocabulary development used English word lists, inflection and the selection sources above. Pronunciation screening used CMUdict, open-dict-data/ipa-dict en_UK and eSpeak NG voice models. No phonetic dictionary or speech engine is required or included. Screening cannot rule out mishearings. Compare a spoken address with a known place or independent coordinates. No compulsory check digit, guessing, or emergency use.

## Attribution

Population source © European Union, 1995–2026. GHS-POP R2023A, European Commission Joint Research Centre. Methodology: Pesaresi, M. et al. (2024), Advances on the Global Human Settlement Layer by joint assessment of Earth Observation and population survey data, International Journal of Digital Earth 17(1). https://doi.org/10.1080/17538947.2024.2390454. See NOTICE and RIGHTS.md for component terms and credits.
