import { useEffect, useState } from "react";
import { CONTINENTS, COUNTRIES } from "../countries.js";
import { today } from "../dates.js";
import CityInput from "./CityInput.jsx";

const byContinent = Object.keys(CONTINENTS).map((code) => ({
  code,
  name: CONTINENTS[code].name,
  countries: COUNTRIES.filter((c) => c.continent === code),
}));

export default function VisitModal({ visit, onSave, onDelete, onClose }) {
  const [form, setForm] = useState(() => {
    const start = visit.start_date || today();
    return {
      country_code: visit.country_code || "",
      city: visit.city || "",
      latitude: visit.latitude ?? null,
      longitude: visit.longitude ?? null,
      start_date: start,
      end_date: visit.end_date || start,
      notes: visit.notes || "",
    };
  });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const update = (patch) => setForm((f) => ({ ...f, ...patch }));

  async function submit(e) {
    e.preventDefault();
    if (!form.country_code) return setError("Please choose a country.");
    if (form.end_date < form.start_date) return setError("End date can't be before start date.");
    setBusy(true);
    setError(null);
    try {
      await onSave(form);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm("Delete this visit?")) return;
    setBusy(true);
    try {
      await onDelete();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal" onSubmit={submit} role="dialog" aria-modal="true">
        <h2>{visit.id ? "Edit visit" : "Add a visit"}</h2>

        <label>
          Country
          <select
            value={form.country_code}
            onChange={(e) =>
              update({ country_code: e.target.value, city: "", latitude: null, longitude: null })
            }
            required
          >
            <option value="">Choose a country…</option>
            {byContinent.map((group) => (
              <optgroup key={group.code} label={group.name}>
                {group.countries.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        <label>
          City
          <CityInput countryCode={form.country_code} value={form} onChange={update} />
        </label>

        <div className="row">
          <label>
            From
            <input
              type="date"
              value={form.start_date}
              required
              onChange={(e) => {
                const start = e.target.value;
                update({ start_date: start, end_date: form.end_date < start ? start : form.end_date });
              }}
            />
          </label>
          <label>
            To
            <input
              type="date"
              value={form.end_date}
              min={form.start_date}
              required
              onChange={(e) => update({ end_date: e.target.value })}
            />
          </label>
        </div>

        <label>
          Notes
          <textarea
            rows={3}
            value={form.notes}
            maxLength={2000}
            onChange={(e) => update({ notes: e.target.value })}
          />
        </label>

        {error && <p className="form-error">{error}</p>}

        <div className="modal-actions">
          {onDelete && (
            <button type="button" className="danger" onClick={remove} disabled={busy}>
              Delete
            </button>
          )}
          <span className="spacer" />
          <button type="button" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="primary" disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}
