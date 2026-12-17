# WhatFour · English address specification

One cell can have several addresses. Encode with v2 where available, otherwise v1, then v0. Decode a supplied address exactly as given. Versions, grid boundaries and ordered tables in `data/` are fixed. Software releases are numbered separately.

The [reference implementation](index.cjs) and [test vectors](tests/vectors.json) define existing behaviour. If this text disagrees, preserve the historical pin and report the discrepancy. See [governance](GOVERNANCE.md) and [component licences](RIGHTS.md).

## Grid

Use WGS84 latitude,longitude, in that order. Round inputs to integer nanodegrees (ties to +∞). Add 90° and 180° respectively. Divide by 25,000 and 31,250 respectively and round down. At the north pole clamp row to 7,199,999. +180° wraps to −180°. Each row has 11,520,000 columns. Index = row × 11,520,000 + column. Total = 82,944,000,000,000 cells. Decode to the cell centre. Save the centre to at least seven decimal places. These are cell identifiers, not survey points.

A Plus Code for this cell has five interleaved pairs (row div 5, column div 4, most significant first, in base 20) and a final character (row mod 5) × 4 + (column mod 4). Alphabet 23456789CFGHJMPQRVWX; insert + after the first 8 symbols. Short codes without the geographic prefix are not accepted.

## Shuffle for v0 and v1

Use integers. For v0 let size=82944000000000, B=9200000, seed=0. For v1 let size=58824800000, B=ceil(sqrt(size)), seed=10. All indices start at zero. XOR is bitwise exclusive-or, >> is unsigned right shift, u32 is reduction modulo 4294967296, mod always gives a nonnegative remainder. The round function for round j is:

```
x = u32(x XOR u32((8*seed+j)*0x9e3779b1))
x = u32((x XOR (x >> 16))*0x7feb352d)
x = u32((x XOR (x >> 15))*0x846ca68b)
F(x,j) returns u32(x XOR (x >> 16)) mod B
```

Start with (a,b)=divmod(n,B). Encode by simultaneous assignment (a,b)=(b,(a+F(b,j)) mod B) for j=1 through 8. Decode by (a,b)=((b−F(a,j)) mod B,a) for j=8 down to 1. Recombine n=a*B+b. Repeat a full eight rounds in the same direction while n>=size. Apply at least once. This is public reversible dispersal, not encryption. Reject unused ranks before inverse dispersal.

## Interchange and error handling

Write lowercase ASCII words separated by single full stops. A manual input may ignore outer whitespace, case and runs of periods or whitespace as separators. Never guess a correction. Reject malformed and unassigned words. Only the three frozen English profiles are defined. Treat all human text as untrusted. A share fragment is #v0/words/code, #v1/words/code or #v2/words/code with the full precision-11 Plus Code, including its literal plus sign. It is independent of the hostname. Emit lowercase versions and words and an uppercase code. Readers accept ASCII case variations. `index.cjs` and `whatfour.py` accept the fragment with or without the initial `#`. Do not interpret plus as a space. Decode the words, require exact version agreement, recompute the full code, and reject mismatches and unknown versions. Do not silently replace the supplied version with a preferred alias. A consistent link is not proof of sender identity, entrance or GPS accuracy. A bare phrase is unverified: show the resolved place and request confirmation before navigation. Another valid order in v0/v1 or a misheard word in any format can lead elsewhere.

A card should print the centre as latitude, longitude, with at least seven decimal places, and show the full Plus Code. Its QR payload is the UTF-8 text geo:latitude,longitude (RFC 5870), signed decimal degrees, no web link, label or tracking token. A GeoJSON Point uses the reverse order [longitude,latitude] (RFC 7946). An independently supplied GPS-only point need not be snapped to the word grid. Keep explanatory notes and entrance photos separate from the identifier. A map service, camera or routing app may not support every format. Never rely on a mnemonic for emergencies.

## v0 · global addresses

Permute the index by 8 alternating reversible steps on two base-9,200,000 digits. Repeat the entire permutation until in range. See `src/core.js` for the normative mix constants and signed-32-bit operations. This is for dispersal, not secrecy. Divide by 12; quotient is the colexicographic rank of the four-element subset of dictionary IDs, numbered from zero. For IDs `a<b<c<d`, rank is a + C(b,2) + C(c,3) + C(d,4). Use the remainder to select one of the twelve even permutations in lexicographic order (0123, 0231, 0312, 1032, 1203, 1320, 2013, 2130, 2301, 3021, 3102, 3210). Join the four selected words with dots. Reverse these steps to decode. Reject duplicate IDs, unknown words, odd permutations, out-of-range ranks, malformed strings and unsupported versions.

The ordered file english-v0.txt is normative: lowercase ASCII, one word per line, LF including the final line. SHA-256: 49f8cfc50e9912c27e8ef43ed609cd1e14f0b63002877bd46cc118ae141ad6f9. The order was chosen so the reference Tower Bridge cell reads silver.river.paper.boat. There are no special cases. Other addresses are four unrelated words, not generated sentences.

Single-letter insertion, deletion, substitution and adjacent letter transposition in a word cannot produce another dictionary entry. Swapping any two words changes parity. Replacing a whole word, reordering more than two words, homophones or multiple errors may still yield a valid but incorrect location. Check the place yourself.

Backup: print the full Plus Code, decimal coordinates, and a QR containing the centre as a geo:latitude,longitude URI (RFC 5870). No QR redirect or network dependency. Some camera apps show plain text for geo: URIs. A map is optional and requires network access. A WhatFour URL includes v0, the phrase, and an independent full Plus Code, which must agree.

Source material: ENABLE1 public-domain word list; candidate ranking informed by Brysbaert, Warriner & Kuperman (2014), Concreteness ratings for 40 thousand generally known English word lemmas, doi:10.3758/s13428-013-0403-5; word frequency from Peter Norvig’s Natural Language Corpus Data (Google Web 1T); pronunciation screening with CMUdict; additional manual exclusions. Plus Code interoperability tested with Google's open-location-code package.

Reference vector: 51.505476, -0.075405 → silver.river.paper.boat → 9C3XGW4F+5RX. Use this vector and those in `tests/vectors.json` when implementing a reader.

## v1 · optional scene aliases

These aliases never replace a v0 assignment. A v1-aware encoder displays a scene where one exists and v0 elsewhere. Decoders accept both. Keep the typed version when opening an address; reject a typed version, phrase or check code that disagrees. Hash: #v1/bubbly.beavers.push.buttercups/9C3XGW4F+5RX. The original #v0/silver.river.paper.boat/9C3XGW4F+5RX remains valid. Both identify the same Tower Bridge cell. Seed 10 was chosen after previewing examples, including Tower Bridge. No special landmark handling.

The canonical UTF-8 scenes-v1.json (one trailing LF, SHA-256 f530db93082db29bf42a510c9111c27465e88cb00d320ae79e17fc30c8490642) freezes the assignment including the geography. Never recompute it from current population. `tiles` contains space-separated base-36 differences from the previous tile key, starting at 0. Prefix-sum to recover the 73,531 sorted keys. For a cell in the v0 grid, key = floor(row/1000) × 14400 + floor(col/800). If present at zero-based rank i, n = 800000 × i + 800 × (row mod 1000) + (col mod 800). Otherwise no alias exists. 58,824,800,000 cells have aliases.

Shuffle n as specified in `src/scenes.js`: same reversible eight steps as v0 with radix ceil(sqrt(58824800000)), round numbers 81..88 in place of 1..8 and cycle-walk to [0,58824800000). Read least significant mixed-radix digits in order: layout (2), actor (352), action or relation (240), modifier (340), object (1024). `lists` holds those four space-separated lists in that order. Layout 0: actor.action.modifier.object. Layout 1: modifier.actor.action.object. Reverse to decode, rejecting unused ranks. Lowercase ASCII, with dots or whitespace between words. An alias and its original have exactly the same centre, Plus Code and geo: QR.

The lists are disjoint and each rejects single-letter insertions, deletions, substitutions and adjacent transpositions within a word. The actor and object cannot be v0 words, so a single typo cannot switch versions. A single pair swap cannot change between the two layouts. Whole-word substitutions and more complex reorderings, including moving the modifier across two words, can be valid for a different location. Don't reconstruct the order from the story: check the pin, version and Plus Code. No fuzzy decoding or emergency use.

Population index credit: adapted from Schiavina, M.; Freire, S.; Carioli, A.; MacManus, K. (catalogue citation 2026). GHS-POP R2023A, GHS population grid multitemporal (1975–2030), European Commission, Joint Research Centre (JRC), https://doi.org/10.2905/2ff68a52-5b5b-4a22-8f40-c41da8332cfe (CC BY 4.0, https://creativecommons.org/licenses/by/4.0/). Changes: aggregated positive 2025 30-arcsecond pixel centres to 0.025° tiles. Ranked by max(tile count, 1.18 × 3-by-3 mean including the tile), retained 73,531 tiles and delta-encoded their keys. Their unsmoothed counts sum to about 39.2% of the modelled population. This is not a percentage of land, addresses or users. Scene words are selected English vocabulary; candidate sorting also used WordNet lexical categories and English inflections. No WordNet definitions included. No affiliation or endorsement.

## v2 · paired English scenes

This version adds a fixed-order scene for 586,666,818,285 cells, retaining the same precision. It does not change or retire any v0 or v1 assignment. The frozen UTF-8 tables including final LF have SHA-256:

grammar-v2.json  b4bab65f4015a5f51bbde33b9a306632825bc6b1510eec278564616138b3df6b
tiles-v2.gamma64  e3337e4ae5fe2117c1342879a6dc0e319fc466364dcdae6a1926828af28ac9ec


Use WGS84 row and column as in WhatFour v0 (degrees, round nanodegrees to nearest, ties toward +∞, offset by 90/180 degrees then floor-divide by 25000/31250; clamp the north pole to 7199999 and wrap +180 to column 0). Reject nonfinite or out-of-bounds input. No scalar for the whole cell. A missing tile means no v2 alias. Use the v1 scene where assigned or the global v0 address otherwise. A supplied address or versioned link must be decoded as given, never replaced with the preferred alias.

`grammar-v2.json` contains ordered, disjoint detail, singular character, predicate and target lists (D,A,V,O). A caption is D.A.V.O with a verb in singular present, past or participle form, or a spatial relation. These are short cartoon captions, not necessarily complete sentences. All D×A pairs are allowed, including compound nouns and personified objects. No guarantee of physical possibility, taste, familiarity or memorability. The action label for V must occur in `pairs[target[O]]`. There is no language model or search at runtime.

Form a subject mask k: add 1 if D and A both occur in v0, and 2 if D occurs among the v1 modifiers. For each k form the ordered array of D,A pairs with that mask (outer loop D). Form the permitted V,O array (outer loop V), excluding v0 actions when k&1, and excluding pairs where V is a v1 action and O a v1 object when k&2. The legacy flags are explicit in the JSON. Truncate each subject count down to a multiple of H=334, each predicate count down to a multiple of W=267. Stack the resulting rectangles in decreasing width, ties by ascending k. The (mask, inclusive start, exclusive end, width) values are (0,0,575148,696069), (2,575148,778220,664830), (1,778220,876082,636795), (3,876082,932528,613833). The extra legacy restrictions avoid three remaining compatible positions after a one-token change in canonical order. The stronger and simpler **order** property follows from D,A,V,O disjointness, A absent from all v1 lists and O absent from v0. Thus every nonidentity permutation is invalid even across legacy readers. This does not fix old word orders.

`tiles-v2.gamma64`: one standard Base64 string, followed by LF. Decode to 3151006 bytes. Read 25208044 bits most significant bit first, followed by four zero padding bits. A positive Elias gamma integer is a sequence of k zero bits, a one, then k bits representing the low bits of the number (value = 2^k + low bits). Read 21600 rows south to north. For each read gamma(run count + 1), then that many pairs gamma(gap + 1), gamma(length). There are 2633731 runs in total. Start x=0 on each row; advance by gap, include length consecutive x values, then continue at the first unused x. Exactly 6600000 tiles; no trailing data except the specified padding. Tile (y,x) begins at R(y)=floor((1000y−49)/3), C(x)=floor((800x+41)/3), stops **before** R(y+1), C(x+1). Inverse y=floor((3r+51)/1000), x=floor((3c−39)/800). Outside allocation is not covered. Do not change the edges to fit a different raster.

Partition the stack into horizontal lanes of height H. Each lane has width/W slots. Walk the tiles in file order, assigning each to the next non-full lane cyclically, starting at lane 0; append within that lane. For lane i, zero-based slot j in it, let s=iH+r−R(y), t=jW+c−C(x). No rank for an entire four-word location. Let w(s) be that lane's width; h(t) the sum of the heights of rectangles wider than t. Because widths decrease, every vertical and horizontal slice is a prefix starting at zero. Apply these shifts in order, using the updated other field each time:

```
t = (t+967s) mod w(s); s = (s+2137t) mod h(t); t = (t+397s) mod w(s)
s = (s+1019t) mod h(t); t = (t+811s) mod w(s)
```

Read subject s minus its rectangle start, predicate t. To decode, validate the four roles, mask, indexes, restrictions and truncation; recover s,t; subtract in reverse with nonnegative residues. Each shift leaves its modulus unchanged for its own inverse. Recover i,j and the remainders by divmod H,W respectively. Reject missing slots, padding in the final row/column of a tile and world overflows. Return centre ((r+0.5)/40000−90, (c+0.5)/32000−180). Tower Bridge test input 51.505476,−0.075405 gives pre-shift (190616,608466). The full reference link is https://whatfour.org/#v2/salty.blackbird.flings.chocolates/9C3XGW4F+5RX.

The v2 index adapts the same Schiavina, Freire, Carioli & MacManus GHS-POP R2023A dataset credited above (European Commission JRC, https://doi.org/10.2905/2ff68a52-5b5b-4a22-8f40-c41da8332cfe, CC BY 4.0, https://creativecommons.org/licenses/by/4.0/). Changes: select the 6.6 million most populated eligible 2025 30-arcsecond pixels, snap boundaries to the precision-11 grid and encode runs. The two outer raster columns are excluded from selection, not measurement. This covers 91.17% by modelled population at pixel centres and 91.14% with uniform distribution within each pixel in angular coordinates. Not a measure of land area, buildings or user success. Never regenerate assignments from updated population data.

The 3981 selected English words use 1095 details, 852 characters, 732 predicates and 1302 targets. Vocabulary development used English word lists, inflection and the selection sources above. Pronunciation screening used CMUdict, open-dict-data/ipa-dict en_UK and eSpeak NG voice models. No phonetic dictionary or speech engine is required or included. Screening cannot rule out mishearings. Compare a spoken address with a known place or independent coordinates. No compulsory check digit, guessing, or emergency use.

## Attribution

Population source © European Union, 1995–2026. GHS-POP R2023A, European Commission Joint Research Centre. Methodology: Pesaresi, M. et al. (2024), Advances on the Global Human Settlement Layer by joint assessment of Earth Observation and population survey data, International Journal of Digital Earth 17(1). https://doi.org/10.1080/17538947.2024.2390454. See NOTICE and RIGHTS.md for component terms and credits.
