import { useEffect, useState } from "react";
import { api } from "../api.js";

/**
 * Text box with city suggestions for the chosen country.
 * Picking a suggestion also gives us coordinates for the map pin.
 * Typing a city that is not in the list is allowed (it just won't get a pin).
 */
export default function CityInput({ countryCode, value, onChange }) {
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!countryCode || !open) return undefined;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const results = await api.searchCities(countryCode, value.city || "");
        if (!cancelled) setSuggestions(results);
      } catch {
        if (!cancelled) setSuggestions([]);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [countryCode, value.city, open]);

  function pick(city) {
    onChange({ city: city.name, latitude: city.latitude, longitude: city.longitude });
    setOpen(false);
  }

  return (
    <div className="autocomplete">
      <input
        type="text"
        value={value.city || ""}
        placeholder={countryCode ? "Start typing a city (optional)" : "Choose a country first"}
        disabled={!countryCode}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onChange={(e) => {
          setOpen(true);
          onChange({ city: e.target.value, latitude: null, longitude: null });
        }}
      />
      {open && suggestions.length > 0 && (
        <ul className="suggestions">
          {suggestions.map((c) => (
            <li key={`${c.name}-${c.latitude}`}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(c)}>
                {c.name}
                <span className="muted"> · {c.population.toLocaleString()}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
