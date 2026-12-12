// All calls go to /api on the same host. nginx (or the Ingress) forwards them to the backend.

async function request(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    let message = `${res.status} ${res.statusText}`;
    try {
      const body = await res.json();
      if (typeof body.detail === "string") message = body.detail;
      else if (Array.isArray(body.detail))
        message = body.detail.map((d) => d.msg.replace(/^Value error, /, "")).join("; ");
    } catch {
      /* response was not JSON */
    }
    throw new Error(message);
  }
  return res.status === 204 ? null : res.json();
}

export const api = {
  info: () => request("/info"),
  listVisits: () => request("/visits"),
  createVisit: (visit) => request("/visits", { method: "POST", body: JSON.stringify(visit) }),
  updateVisit: (id, visit) =>
    request(`/visits/${id}`, { method: "PUT", body: JSON.stringify(visit) }),
  deleteVisit: (id) => request(`/visits/${id}`, { method: "DELETE" }),
  searchCities: (country, q) =>
    request(`/cities?${new URLSearchParams({ country, q, limit: "8" })}`),
};
