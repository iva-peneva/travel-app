"""City search using the GeoNames dataset bundled in the `geonamescache` package.

Contains cities with 15,000+ inhabitants. No internet access or API key needed.
"""
import unicodedata
from collections import defaultdict
from functools import lru_cache

import geonamescache


def _fold(text: str) -> str:
    """Lowercase and strip accents, so 'sao' matches 'São Paulo'."""
    normalized = unicodedata.normalize("NFKD", text)
    return "".join(c for c in normalized if not unicodedata.combining(c)).lower()


@lru_cache(maxsize=1)
def _index() -> dict[str, list[dict]]:
    by_country: dict[str, list[dict]] = defaultdict(list)
    for c in geonamescache.GeonamesCache().get_cities().values():
        by_country[c["countrycode"]].append(
            {
                "name": c["name"],
                "country_code": c["countrycode"],
                "latitude": float(c["latitude"]),
                "longitude": float(c["longitude"]),
                "population": int(c.get("population") or 0),
                "_folded": _fold(c["name"]),
            }
        )
    for cities in by_country.values():
        cities.sort(key=lambda c: c["population"], reverse=True)
    return dict(by_country)


def warm_up() -> None:
    _index()


def search(country_code: str, query: str = "", limit: int = 10) -> list[dict]:
    cities = _index().get(country_code.upper(), [])
    q = _fold(query.strip())
    if q:
        starts = [c for c in cities if c["_folded"].startswith(q)]
        contains = [c for c in cities if q in c["_folded"] and not c["_folded"].startswith(q)]
        cities = starts + contains
    return [
        {k: v for k, v in c.items() if not k.startswith("_")} for c in cities[:limit]
    ]
