import { useCallback, useEffect, useState } from "react";
import { api } from "./api.js";
import MapView from "./components/MapView.jsx";
import CalendarView from "./components/CalendarView.jsx";
import VisitModal from "./components/VisitModal.jsx";
import Stats from "./components/Stats.jsx";

export default function App() {
  const [view, setView] = useState("map");
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [info, setInfo] = useState(null);
  // null = closed; otherwise the visit being edited, or defaults for a new one
  const [editing, setEditing] = useState(null);

  const loadVisits = useCallback(async () => {
    try {
      setVisits(await api.listVisits());
      setError(null);
    } catch (e) {
      setError(`Could not load visits: ${e.message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVisits();
    api.info().then(setInfo).catch(() => setInfo(null));
  }, [loadVisits]);

  async function saveVisit(data) {
    if (editing?.id) await api.updateVisit(editing.id, data);
    else await api.createVisit(data);
    setEditing(null);
    await loadVisits();
  }

  async function deleteVisit() {
    await api.deleteVisit(editing.id);
    setEditing(null);
    await loadVisits();
  }

  return (
    <div className="app">
      <header className="header">
        <h1>Travel Tracker</h1>
        <nav className="tabs" role="tablist">
          <button
            role="tab"
            aria-selected={view === "map"}
            className={view === "map" ? "active" : ""}
            onClick={() => setView("map")}
          >
            Map
          </button>
          <button
            role="tab"
            aria-selected={view === "calendar"}
            className={view === "calendar" ? "active" : ""}
            onClick={() => setView("calendar")}
          >
            Calendar
          </button>
        </nav>
        <button className="primary" onClick={() => setEditing({})}>
          + Add visit
        </button>
      </header>

      {error && (
        <div className="banner error">
          {error} <button onClick={loadVisits}>Retry</button>
        </div>
      )}

      <Stats visits={visits} />

      <main className="main">
        {loading ? (
          <p className="muted">Loading…</p>
        ) : view === "map" ? (
          <MapView visits={visits} onAdd={setEditing} onEdit={setEditing} />
        ) : (
          <CalendarView visits={visits} onAdd={setEditing} onEdit={setEditing} />
        )}
      </main>

      <footer className="footer muted">
        {info ? `Version ${info.version} · served by ${info.hostname}` : "Backend info unavailable"}
      </footer>

      {editing && (
        <VisitModal
          visit={editing}
          onSave={saveVisit}
          onDelete={editing.id ? deleteVisit : null}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
