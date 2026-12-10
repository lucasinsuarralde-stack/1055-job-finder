// Punto de entrada del Worker de Cloudflare.
// - /api/jobs  → busca ofertas en todas las fuentes (ver src/search.js)
// - todo lo demás → la página web que está en la carpeta public/

import { searchJobs } from "./search.js";
import { parseLocation } from "./lib/location.js";

const MODALITIES = ["remote", "hybrid", "onsite"];
const TYPES = ["full-time", "part-time", "contract", "temporary", "internship"];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/jobs") {
      return handleSearch(request, url, env);
    }

    return env.ASSETS.fetch(request);
  }
};

async function handleSearch(request, url, env) {
  const params = url.searchParams;
  const query = (params.get("q") || "").trim().slice(0, 100);
  const where = (params.get("where") || "").trim().slice(0, 100);
  const modality = MODALITIES.includes(params.get("modality")) ? params.get("modality") : "";
  const type = TYPES.includes(params.get("type")) ? params.get("type") : "";
  const since = Number(params.get("since") || 0);

  if (!query && !where) {
    return Response.json({ error: "Escribí un puesto o una ubicación para buscar." }, { status: 400 });
  }

  const location = parseLocation(where, request.cf?.country);

  try {
    const result = await searchJobs({
      query,
      location,
      filters: { modality, type, since: Number.isFinite(since) && since > 0 ? since : 0 },
      client: {
        ip: request.headers.get("CF-Connecting-IP") || "",
        userAgent: request.headers.get("User-Agent") || "",
        referer: request.headers.get("Referer") || ""
      }
    }, env);

    return Response.json({
      ...result,
      searched: {
        query,
        country: location.country ? location.country.name : null,
        city: location.city,
        remoteOnly: location.remoteOnly
      }
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Error inesperado en la búsqueda", error);
    return Response.json({ error: "Hubo un error inesperado al buscar. Probá de nuevo en un rato." }, { status: 500 });
  }
}
