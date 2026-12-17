"""WhatFour English v2 reader, Python standard library. The tile index is immutable."""

from array import array
from base64 import b64decode
from bisect import bisect_right
from functools import lru_cache
from hashlib import sha256
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "data"
H, W = 334, 267


def read(name, expected):
    data = (ROOT / name).read_bytes()
    if sha256(data).hexdigest() != expected:
        raise ValueError("Incorrect WhatFour table: " + name)
    return data


grammar = json.loads(
    read("grammar-v2.json", "b4bab65f4015a5f51bbde33b9a306632825bc6b1510eec278564616138b3df6b")
)
D, A, V, O = grammar["roles"]
roles = tuple(map(set, grammar["roles"]))
d0, a0, d1, v0, v1, o1 = [
    set(grammar[key])
    for key in ("detailsV0", "actorsV0", "detailsV1", "verbsV0", "verbsV1", "objectsV1")
]


def mask(detail, actor):
    return int(detail in d0 and actor in a0) + 2 * int(detail in d1)


class Pairs:
    def __init__(self, left, right, group, allowed):
        self.n = 0
        self.row = {}
        # Partners depend on the grammatical category and legacy flags, not
        # the spelling. Preserve the original order while sharing equal rows.
        groups = {}
        for x in left:
            key = group(x)
            if key not in groups:
                groups[key] = tuple(y for y in right if allowed(x, y))
            choices = groups[key]
            self.row[x] = self.n, choices
            self.n += len(choices)

    def index(self, u, v):
        start, choices = self.row[u]
        return start + choices.index(v)


def panel(k):
    def allowed(v, o):
        return grammar["action"][v] in grammar["pairs"][grammar["target"][o]] and not (
            k & 1 and v in v0 or k & 2 and v in v1 and o in o1
        )

    p = Pairs(D, A, lambda d: (d in d0, d in d1), lambda d, a: mask(d, a) == k)
    q = Pairs(V, O, lambda v: (grammar["action"][v], v in v0, v in v1), allowed)
    return -(q.n // W) * W, k, (p.n // H) * H, p, q


def integers():
    data = read(
        "tiles-v2.gamma64", "e3337e4ae5fe2117c1342879a6dc0e319fc466364dcdae6a1926828af28ac9ec"
    )
    raw = b64decode(data.strip(), validate=True)
    # Expand only a small window at a time. Gamma codes straddling a
    # window boundary are decoded after the next window is appended.
    bits = ""
    pos = 0
    for start in range(0, len(raw), 8192):
        chunk = raw[start : start + 8192]
        bits = bits[pos:] + bin(int.from_bytes(b"\x01" + chunk, "big"))[3:]
        pos = 0
        last = start + len(chunk) == len(raw)
        limit = len(bits) - (4 if last else 32)
        while pos < limit:
            head = bits.index("1", pos)
            pos = 2 * head - pos + 1
            yield int(bits[head:pos], 2)
    if len(bits) - pos != 4 or bits[pos:] != "0000":
        raise ValueError("Invalid tile padding")


@lru_cache(maxsize=1)
def index():
    widths, blocks = [], {}
    for neg, k, h, p, q in sorted(map(panel, range(4))):
        blocks[k] = len(widths) * H, h, -neg, p, q
        widths.extend([-neg] * (h // H))
    return blocks, widths


@lru_cache(maxsize=1)
def runs():
    # End positions are exclusive global counts. A row and run can each be
    # looked up with one binary search, without expanding 6.6 million tiles.
    rows, ends, columns = [], array("I"), array("H")
    values = integers()
    total = 0
    for _ in range(21600):
        x = 0
        for _ in range(next(values) - 1):
            x += next(values) - 1
            length = next(values)
            x += length
            total += length
            ends.append(total)
            columns.append(x)
        rows.append(total)
    if next(values, None) is not None or total != 6600000 or len(ends) != 2633731:
        raise ValueError("Invalid tile index")
    return rows, ends, columns


def decode(tokens):
    d, a, v, o = tokens
    blocks, widths = index()
    start, height, width, subject, predicate = blocks[mask(d, a)]
    i, t = subject.index(d, a), predicate.index(v, o)
    if i >= height or t >= width:
        raise ValueError("Unused pair")
    s = start + i
    for j, k in enumerate((811, 1019, 397, 2137, 967)):
        if j % 2 == 0:
            t = (t - k * s) % widths[s // H]
        else:
            s = (s - k * t) % sum(h for _, h, w, _, _ in blocks.values() if t < w)
    lane, dr = divmod(s, H)
    place, dc = divmod(t, W)
    # Count all previous deals, capping each block at its capacity.
    # Wider lanes come first; every lane before this one is still active.
    rank = lane + sum((h // H) * min(place, w // W) for _, h, w, _, _ in blocks.values())
    rows, ends, columns = runs()
    if rank >= rows[-1]:
        raise ValueError("Unassigned address")
    y = bisect_right(rows, rank)
    run = bisect_right(ends, rank)
    x = columns[run] - (ends[run] - rank)
    r, c = (1000 * y - 49) // 3 + dr, (800 * x + 41) // 3 + dc
    if not (
        0 <= r < min(7200000, (1000 * y + 951) // 3)
        and 0 <= c < min(11520000, (800 * x + 841) // 3)
    ):
        raise ValueError("Tile padding")
    return r, c
