"""Portable pin, Python 3, standard library only."""

from math import isfinite, floor


def _number(n, limit):
    if type(n) not in (float, int) or not -limit <= n <= limit or not isfinite(n):
        raise ValueError("Invalid coordinate")
    scaled = n * 1e7
    low = floor(scaled)
    return (low + int(scaled - low >= 0.5)) / 1e7


def portable_pin(latitude, longitude, name="", note=""):
    if not isinstance(name, str) or not isinstance(note, str):
        raise ValueError("Expected text")
    lat, lng = _number(latitude, 90), _number(longitude, 180)
    return {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [lng, lat]},
        "properties": {"name": name, "note": note, "geo": f"geo:{lat:.7f},{lng:.7f}"},
    }


def read_pin(feature):
    try:
        geom, props = feature["geometry"], feature["properties"]
        if (
            feature["type"] != "Feature"
            or geom["type"] != "Point"
            or not isinstance(geom["coordinates"], list)
        ):
            raise ValueError("Expected one 2D point")
        lng, lat = geom["coordinates"]
        pin = portable_pin(lat, lng, props.get("name", ""), props.get("note", ""))
        if props["geo"] != pin["properties"]["geo"]:
            raise ValueError("Inconsistent coordinates")
        return pin
    except (KeyError, AttributeError, TypeError) as exc:
        raise ValueError("Invalid pin") from exc
