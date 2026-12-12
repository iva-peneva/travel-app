import { useMemo, useState } from "react";
import { ComposableMap, Geographies, Geography, Marker, ZoomableGroup } from "react-simple-maps";
import worldData from "world-atlas/countries-50m.json";
import { CONTINENTS, continentColor, featureToCode, getCountry } from "../countries.js";
import VisitList from "./VisitList.jsx";

const WORLD_VIEW = { center: [0, 10], zoom: 1 };

export default function MapView({ visits, onAdd, onEdit }) {
  const [position, setPosition] = useState(WORLD_VIEW);
  const [hovered, setHovered] = useState(null);
  const [selectedCountry, setSelectedCountry] = useState(null);

  const visitedCodes = useMemo(() => new Set(visits.map((v) => v.country_code)), [visits]);
  const pins = visits.filter((v) => v.latitude != null && v.longitude != null);

  function handleCountryClick(code) {
    if (!code) return;
    setSelectedCountry(code);
    if (!visitedCodes.has(code)) onAdd({ country_code: code });
  }

  return (
    <div className="map-layout">
      <div className="map-panel">
        <div className="map-toolbar">
          <button
            className={position === WORLD_VIEW ? "active" : ""}
            onClick={() => setPosition(WORLD_VIEW)}
          >
            World
          </button>
          {Object.entries(CONTINENTS)
            .filter(([code]) => code !== "AN")
            .map(([code, c]) => (
              <button key={code} onClick={() => setPosition({ center: c.center, zoom: c.zoom })}>
                {c.name}
              </button>
            ))}
        </div>

        <div className="map-hover">
          {hovered ? (
            <>
              <strong>{hovered.name}</strong>
              {hovered.visited ? " · visited" : " · click to add a visit"}
            </>
          ) : (
            <span className="muted">
              Click a country to add a visit. Scroll to zoom, drag to move.
            </span>
          )}
        </div>

        <ComposableMap
          projection="geoEqualEarth"
          projectionConfig={{ scale: 150 }}
          width={800}
          height={420}
          className="map"
        >
          <ZoomableGroup
            center={position.center}
            zoom={position.zoom}
            minZoom={1}
            maxZoom={12}
            onMoveEnd={(p) => setPosition({ center: p.coordinates, zoom: p.zoom })}
          >
            <Geographies geography={worldData}>
              {({ geographies }) =>
                geographies.map((geo) => {
                  const code = featureToCode(geo);
                  const visited = code && visitedCodes.has(code);
                  const fill = visited ? continentColor(code) : "var(--land)";
                  const selected = code && code === selectedCountry;
                  return (
                    <Geography
                      key={geo.rsmKey}
                      geography={geo}
                      onClick={() => handleCountryClick(code)}
                      onMouseEnter={() =>
                        setHovered({
                          name: code ? getCountry(code).name : geo.properties.name,
                          visited,
                        })
                      }
                      onMouseLeave={() => setHovered(null)}
                      style={{
                        default: {
                          fill,
                          stroke: selected ? "var(--text)" : "var(--border-map)",
                          strokeWidth: selected ? 1 : 0.4,
                          outline: "none",
                        },
                        hover: {
                          fill: visited ? fill : "var(--land-hover)",
                          stroke: "var(--text)",
                          strokeWidth: 0.6,
                          outline: "none",
                          cursor: code ? "pointer" : "default",
                        },
                        pressed: { fill, outline: "none" },
                      }}
                    />
                  );
                })
              }
            </Geographies>

            {pins.map((v) => (
              <Marker key={v.id} coordinates={[v.longitude, v.latitude]} onClick={() => onEdit(v)}>
                <circle
                  r={4 / position.zoom}
                  fill="var(--pin)"
                  stroke="#fff"
                  strokeWidth={1 / position.zoom}
                  style={{ cursor: "pointer" }}
                >
                  <title>{`${v.city}, ${getCountry(v.country_code).name}`}</title>
                </circle>
              </Marker>
            ))}
          </ZoomableGroup>
        </ComposableMap>
      </div>

      <VisitList
        visits={visits}
        filterCountry={selectedCountry}
        onClearFilter={() => setSelectedCountry(null)}
        onAdd={onAdd}
        onEdit={onEdit}
      />
    </div>
  );
}
