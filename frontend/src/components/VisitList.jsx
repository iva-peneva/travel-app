import { continentColor, getCountry } from "../countries.js";
import { formatRange } from "../dates.js";

export default function VisitList({ visits, filterCountry, onClearFilter, onAdd, onEdit }) {
  const shown = filterCountry ? visits.filter((v) => v.country_code === filterCountry) : visits;

  return (
    <aside className="visit-list">
      <div className="visit-list-head">
        <h2>{filterCountry ? getCountry(filterCountry).name : "All visits"}</h2>
        {filterCountry && (
          <div className="row">
            <button onClick={() => onAdd({ country_code: filterCountry })}>+ Add here</button>
            <button onClick={onClearFilter}>Show all</button>
          </div>
        )}
      </div>

      {shown.length === 0 ? (
        <p className="muted">No visits yet.</p>
      ) : (
        <ul>
          {shown.map((v) => (
            <li key={v.id}>
              <button className="visit-item" onClick={() => onEdit(v)}>
                <span className="dot" style={{ background: continentColor(v.country_code) }} />
                <span className="visit-text">
                  <strong>{v.city ? `${v.city}, ` : ""}{getCountry(v.country_code).name}</strong>
                  <span className="muted">{formatRange(v.start_date, v.end_date)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
