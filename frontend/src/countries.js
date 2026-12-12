import { countries as countryData } from "countries-list";
import isoCountries from "i18n-iso-countries";

// Continents: display name, colour on the map/calendar, and where to zoom the map.
export const CONTINENTS = {
  EU: { name: "Europe", color: "#3b82f6", center: [15, 52], zoom: 4 },
  AS: { name: "Asia", color: "#ef4444", center: [90, 35], zoom: 2 },
  AF: { name: "Africa", color: "#f59e0b", center: [20, 2], zoom: 2.2 },
  NA: { name: "North America", color: "#10b981", center: [-100, 45], zoom: 2.2 },
  SA: { name: "South America", color: "#8b5cf6", center: [-60, -18], zoom: 2.4 },
  OC: { name: "Oceania", color: "#ec4899", center: [140, -25], zoom: 3 },
  AN: { name: "Antarctica", color: "#64748b", center: [0, -80], zoom: 2 },
};

// Commonly used total for "% of the world visited" (UN members + 2 observer states).
export const WORLD_COUNTRY_COUNT = 195;

export const COUNTRIES = Object.entries(countryData)
  .map(([code, c]) => ({
    code,
    name: c.name,
    continent: Array.isArray(c.continent) ? c.continent[0] : c.continent,
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

const byCode = Object.fromEntries(COUNTRIES.map((c) => [c.code, c]));

export function getCountry(code) {
  return byCode[code] || { code, name: code, continent: "EU" };
}

export function continentColor(countryCode) {
  return CONTINENTS[getCountry(countryCode).continent]?.color || "#64748b";
}

// Map shapes (world-atlas) use numeric ISO codes; a few disputed areas have none.
const NAME_FALLBACK = { Kosovo: "XK", "N. Cyprus": "CY", Somaliland: "SO" };

export function featureToCode(feature) {
  if (feature.id) {
    const code = isoCountries.numericToAlpha2(feature.id);
    if (code) return code;
  }
  return NAME_FALLBACK[feature.properties?.name];
}
