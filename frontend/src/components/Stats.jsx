import { CONTINENTS, WORLD_COUNTRY_COUNT, getCountry } from "../countries.js";

export default function Stats({ visits }) {
  const countryCodes = new Set(visits.map((v) => v.country_code));
  const cities = new Set(visits.filter((v) => v.city).map((v) => `${v.country_code}|${v.city}`));

  const perContinent = {};
  for (const code of countryCodes) {
    const cont = getCountry(code).continent;
    perContinent[cont] = (perContinent[cont] || 0) + 1;
  }
  const percent = Math.round((countryCodes.size / WORLD_COUNTRY_COUNT) * 100);

  return (
    <section className="stats">
      <div className="stat">
        <strong>{countryCodes.size}</strong> countries
      </div>
      <div className="stat">
        <strong>{cities.size}</strong> cities
      </div>
      <div className="stat">
        <strong>{Object.keys(perContinent).length}</strong> continents
      </div>
      <div className="stat">
        <strong>{percent}%</strong> of the world
      </div>
      <div className="chips">
        {Object.entries(CONTINENTS)
          .filter(([code]) => perContinent[code])
          .map(([code, c]) => (
            <span key={code} className="chip" style={{ "--chip": c.color }}>
              {c.name}: {perContinent[code]}
            </span>
          ))}
      </div>
    </section>
  );
}
