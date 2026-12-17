"""WhatFour v2 and v2g reader. No third-party dependencies.

Preserve the printed version. A word sequence without an independent pin
is not verified. Do not use for emergency dispatch. No network calls.
"""

from hashlib import sha256
import json
from pathlib import Path
import re
from src import paired

BASE = Path(__file__).resolve().parent


def _read(name, digest):
    raw = (BASE / name).read_bytes()
    if sha256(raw).hexdigest() != digest:
        raise ValueError("Not the frozen WhatFour dictionary: " + name)
    return raw.decode("utf8")


WORDS = _read(
    "data/english-global.txt", "49f8cfc50e9912c27e8ef43ed609cd1e14f0b63002877bd46cc118ae141ad6f9"
).splitlines()
IDS = {word: i for i, word in enumerate(WORDS)}
MASK = (1 << 32) - 1
ALPHABET = "23456789CFGHJMPQRVWX"
WIDTH = 11520000
HEIGHT = 7200000
GLOBAL_S = 12943900
GLOBAL_T = 6408000


def _mix(u, r):
    x = (u ^ ((r * 0x9E3779B1) & MASK)) & MASK
    x = ((x ^ (x >> 16)) * 0x7FEB352D) & MASK
    x = ((x ^ (x >> 15)) * 0x846CA68B) & MASK
    return (x ^ (x >> 16)) & MASK


def _global(words):
    a, b, c, d = (IDS[w] for w in words)
    if ((a > b) + (a > c) + (a > d) + (b > c) + (b > d) + (c > d)) & 1:
        raise ValueError("Bad v2g word order")
    s = a * 3599 + (b - 1 if b > a else b)
    if s >= GLOBAL_S:
        raise ValueError("Unassigned address")
    lo, hi = (a, b) if a < b else (b, a)
    c0, d0 = (c, d) if c < d else (d, c)
    u = c0 - (c0 > lo) - (c0 > hi)
    v = d0 - (d0 > lo) - (d0 > hi)
    t = v * (v - 1) // 2 + u
    if t >= GLOBAL_T:
        raise ValueError("Unassigned address")
    t = (t - _mix(s, 5)) % GLOBAL_T
    s = (s - _mix(t, 4)) % GLOBAL_S
    t = (t - _mix(s, 3)) % GLOBAL_T
    s = (s - _mix(t, 2)) % GLOBAL_S
    t = (t - _mix(s, 1)) % GLOBAL_T
    cq, rr = divmod(s, 100)
    rq, cr = divmod(t, 89)
    row, col = rq * 100 + rr, cq * 89 + cr
    if row >= HEIGHT or col >= WIDTH:
        raise ValueError("Unassigned address")
    return row, col


def _plus(row, col):
    row, i = divmod(row, 5)
    col, j = divmod(col, 4)
    pairs = "".join(
        ALPHABET[row // 20**d % 20] + ALPHABET[col // 20**d % 20] for d in reversed(range(5))
    )
    return pairs[:8] + "+" + pairs[8:] + ALPHABET[4 * i + j]


def decode(text, *, expected_plus=None, expected_version=None):
    """Decode an exact phrase. With an independent code, require agreement."""
    text = text.strip()
    if not re.fullmatch(r"[A-Za-z]+(?:[.\s]+[A-Za-z]+){3}", text):
        raise ValueError("Expected four words")
    words = re.split(r"[.\s]+", text.lower())
    if len(set(words)) != 4:
        raise ValueError("Repeated word")
    if all(w in ids for w, ids in zip(words, paired.roles)):
        row, col = paired.decode(words)
        version = "v2"
    elif all(w in IDS for w in words):
        row, col = _global(words)
        version = "v2g"
    else:
        raise ValueError("Unknown word or invalid order")
    code = _plus(row, col)
    if expected_version is not None and version != expected_version:
        raise ValueError("Version mismatch")
    if expected_plus is not None and code != expected_plus.upper():
        raise ValueError("Check word order or Plus Code: locations disagree")
    return dict(
        version=version,
        words=".".join(words),
        plus=code,
        lat=(row + 0.5) / 40000 - 90,
        lng=(col + 0.5) / 32000 - 180,
        checked=expected_plus is not None,
    )


def read_fragment(fragment):
    """The version/words/code after #. Never consult external URLs."""
    if not isinstance(fragment, str):
        raise ValueError("Expected a text fragment")
    match = re.fullmatch(
        r"#?(v2g?)/([a-z]+(?:\.[a-z]+){3})/([23456789cfghjmpqrvwx]{8}\+[23456789cfghjmpqrvwx]{3})",
        fragment,
        re.ASCII | re.IGNORECASE,
    )
    if not match:
        raise ValueError("Expected #version/words/PlusCode")
    version, text, plus = match.groups()
    return decode(text, expected_version=version.lower(), expected_plus=plus)


def resolve(text):
    """CLI input: phrase, fragment or URL. Never send a network request."""
    from urllib.parse import unquote, urlsplit

    if text.lower().startswith(("http://", "https://")):
        url = urlsplit(text)
        if not url.hostname or not url.fragment:
            raise ValueError("Expected a link with a verified address after #")
        return read_fragment("#" + unquote(url.fragment))
    return read_fragment(text) if "/" in text or text.startswith("#") else decode(text)


if __name__ == "__main__":
    import sys

    try:
        for raw in sys.argv[1:]:
            print(json.dumps(resolve(raw)))
    except ValueError as error:
        sys.exit(str(error))
